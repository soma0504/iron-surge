// The frame, from shadow maps to the finished picture. Everything is drawn once into an HDR
// target together with its normal, roughness and motion; the passes after that read those.
//   shadows > scene > occlusion + contact shadow > reflections > light shafts > temporal
//   resolve (also scales up) > depth of field > motion blur > exposure > bloom > film
import {T} from './parts.js'
import {G,shadowGLSL,noiseGLSL,cubeGLSL,publish,settle} from './gfx.js'
import {pass,pour as run} from './surfaces.js'
// What each quality step pays for. `scale` is the share of the output resolution that is drawn.
export const TIERS=[
 {scale:.52,cascades:2,shadow:768,ao:0,contact:0,ssr:0,shaft:0,blur:0,bloom:4,sharp:.35},
 {scale:.58,cascades:3,shadow:1024,ao:1,contact:6,ssr:0,shaft:0,blur:5,bloom:5,sharp:.4},
 {scale:.67,cascades:3,shadow:1024,ao:2,contact:8,ssr:12,shaft:8,blur:6,bloom:5,sharp:.42},
 {scale:.77,cascades:3,shadow:1536,ao:2,contact:10,ssr:18,shaft:12,blur:8,bloom:6,sharp:.4},
 {scale:1,cascades:3,shadow:2048,ao:3,contact:14,ssr:28,shaft:20,blur:10,bloom:6,sharp:.3},
 // The high setting of a phone: every effect of step 3, with maps and passes a phone can fill in time.
 {scale:.9,cascades:3,shadow:1024,ao:2,contact:9,ssr:16,shaft:10,blur:7,bloom:5,sharp:.65,proof:1,wide:false}
]
// How much of a place on the screen is free: the four nearest depths of the small picture, weighed.
const OPEN=`
  float open_(vec2 u){vec2 r=uS.xy/uS.zw,p=(u+uJit*.5)*r-.5,i=floor(p),f=p-i;float s=0.;for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1),w=mix(1.-f,f,o);s+=w.x*w.y*step(vZ-.003,lin(texelFetch(tD,ivec2(clamp(i+o,vec2(0.),r-1.)),0).r));}return s;}
`
const head=`precision highp float;precision highp int;precision highp sampler2D;in vec2 vUv;
uniform vec4 uP;uniform vec4 uCam;uniform vec2 uRes;uniform float gFrame;
// The inner picture fills only a share of its targets, so that its size can change from one frame to
// the next at no cost. S() finds a place in them; k is half a texel of the target that is read.
uniform vec4 uS;vec2 S(vec2 u,float k){return min(u*uS.xy,uS.xy-k*uS.zw);}
// The middle of a pixel of a smaller pass lies on the seam of four texels. C() names the middle of one of
// them, so that a depth is always taken together with the place it was measured at; N() reads there.
vec2 C(vec2 u){vec2 r=uS.xy/uS.zw;return (min(floor(u*r+.25),r-1.)+.5)/r;}
vec2 N(vec2 u){return C(u)*uS.xy;}
float lin(float d){return uCam.x*uCam.y/(uCam.y-d*(uCam.y-uCam.x));}
vec3 at(vec2 u,float z){return vec3((u.x*2.-1.+uP.z)*z/uP.x,(u.y*2.-1.+uP.w)*z/uP.y,-z);}
vec2 to(vec3 p){return vec2((p.x*uP.x/-p.z-uP.z),(p.y*uP.y/-p.z-uP.w))*.5+.5;}
vec3 unoct(vec2 e){e=e*2.-1.;vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
${noiseGLSL}`
const half=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,...o})
const SPAN=[34,130,620]
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
export class Pipeline{
 constructor(renderer){
  this.r=renderer;this.tier=2;this.frame=0;this.cut=true;this.time=0
  this.prevVP=new T.Matrix4();this.vp=new T.Matrix4();this.inv=new T.Matrix4();this.jitter=new T.Vector2()
  this.focus=0;this.blurScale=1
  const C=this.common={uS:{value:new T.Vector4(1,1,0,0)},uP:{value:new T.Vector4()},uCam:{value:new T.Vector4()},uRes:{value:new T.Vector2()},gFrame:G.gFrame}
  const make=(code,u={},defines={})=>{const m=pass(head+code,{...C,...u});m.defines=defines;m.depthTest=m.depthWrite=true;return m}
  this.make=make
  // Exposure has to exist before the first lamp is drawn.
  this.expo=[0,1].map(()=>half(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));for(const e of this.expo){renderer.setRenderTarget(e);renderer.setClearColor(0x333333,1);renderer.clear()}renderer.setRenderTarget(null)
  G.gExpo.value=this.expo[0].texture
  // Light without an alpha fits into half the memory, where the card can draw into such a target.
  {const t=half(4,4,{format:T.RGBFormat,type:T.UnsignedInt101111Type}),gl=renderer.getContext();let ok=false;try{renderer.setRenderTarget(t);ok=gl.checkFramebufferStatus(36160)===36053}catch(e){}renderer.setRenderTarget(null);t.dispose();this.slim=ok?{format:T.RGBFormat,type:T.UnsignedInt101111Type}:{}}
  this.white=half(1,1);renderer.setRenderTarget(this.white);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.setRenderTarget(null)
  // ---- shadows
  this.caster=new T.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){}',colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.6,polygonOffsetUnits:2})
  // What casts a shadow is kept in two small scenes of its own, so the big one is not searched again for
  // every box of light: standing things and loose ones here, machines (rig.js) there.
  this.dark=new T.Scene();this.dark.matrixWorldAutoUpdate=false;this.dark.overrideMaterial=this.caster
  this.crew=new T.Scene();this.crew.matrixWorldAutoUpdate=false;this.loose=[];this.tmpA=new T.Vector3();this.tmpB=new T.Vector3();this.tmpC=new T.Vector3();this.tmpD=new T.Vector3()
  this.lamps=[0,1,2].map(()=>{const c=new T.OrthographicCamera(-1,1,1,-1,1,2);c.layers.set(3);c.matrixAutoUpdate=false;c.userData={at:new T.Vector3(1e9,0,0),age:99};return c})
  // ---- occlusion and contact shadow, at half size
  this.ao=make(`uniform sampler2D tD;uniform sampler2D tN;uniform vec3 uL;uniform vec4 uR;out vec4 O;
  float z(vec2 u){return lin(textureLod(tD,N(u),0.).r);}
  void main(){float d=textureLod(tD,N(vUv),0.).r;float Z=lin(d);if(d>=.99999){O=vec4(1.,1.,Z,1.);return;}
   vec3 p=at(C(vUv),Z),n=unoct(textureLod(tN,N(vUv),0.).xy),V=normalize(-p);float jit=gIgn(gl_FragCoord.xy+5.588238*gFrame),jt2=fract(jit*7.13+gFrame*.618);
   float occ=1.;
   #if SLICES>0
   float R=clamp(Z*.11,.28,7.),px=min(R*uP.y*.5/Z,.16);float sum=0.;
   for(int s=0;s<SLICES;s++){float phi=(float(s)+jit)*3.14159265/float(SLICES);vec2 dir=vec2(cos(phi),sin(phi));
    vec3 D=vec3(dir,0.),oD=D-dot(D,V)*V,ax=cross(oD,V);float al=length(ax);ax/=max(al,1e-4);vec3 pn=n-ax*dot(n,ax);float pl=length(pn);float sg=sign(dot(oD,pn)),cn=clamp(dot(pn,V)/max(pl,1e-4),-1.,1.),N_=sg*acos(cn);
    for(int k=0;k<2;k++){float side=k==0?-1.:1.,hc=cos(N_+side*1.5707963);
     for(int i=0;i<4;i++){float t=(float(i)+jt2)/4.;t=t*t+.012;vec2 u=C(vUv+side*dir*t*px*vec2(uP.x/uP.y,1.));float zz=lin(textureLod(tD,u*uS.xy,0.).r);vec3 q=at(u,zz)-p;float l=length(q);if(l<Z*2e-4)continue;float w=clamp(1.-l*l/(R*R),0.,1.);float c=dot(q/max(l,1e-4),V);hc=max(hc,mix(-1.,c,w));}
     float h=side*acos(clamp(hc,-1.,1.));h=N_+clamp(h-N_,-1.5707963,1.5707963);sum+=pl*(cn+2.*h*sin(N_)-cos(2.*h-N_))*.25;}
   }
   occ=clamp(sum/float(SLICES),0.,1.);occ=mix(1.,occ,smoothstep(700.,250.,Z));
   #endif
   float con=1.;
   #if CONTACT>0
   float nl=dot(n,uL);
   if(nl>0.&&Z<420.){float len=clamp(Z*.035,.12,3.2),thick=clamp(Z*.018,.06,2.2);vec3 a=p+n*Z*.0016;
    for(int i=0;i<CONTACT;i++){float t=(float(i)+jit)/float(CONTACT);t*=t;vec3 q=a+uL*len*t;vec2 u=to(q);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float gap=-q.z-z(u);if(gap>.0012*Z&&gap<thick){con=1.-(1.-t*.7)*smoothstep(420.,260.,Z);break;}}}
   #endif
   O=vec4(occ,con,Z,1.);}`,{tD:{value:null},tN:{value:null},uL:{value:new T.Vector3()},uR:{value:new T.Vector4()}},{SLICES:2,CONTACT:8})
  this.aoSoft=make(`uniform sampler2D tA;uniform vec2 uE;uniform sampler2D tS;uniform vec2 uF;uniform mat4 uCW;uniform vec3 uEye;uniform vec3 gSun;uniform vec4 gScat;uniform float uShaft;out vec4 O;
  // Haze that lies in shadow gives back no sunlight: this is what draws the shafts.
  float dark(float far){if(uShaft<.5)return 0.;float Z=min(far,420.),s=0.,w=0.;for(int i=0;i<4;i++){vec4 q=textureLod(tS,S(vUv+(vec2(i&1,i>>1)*2.-1.)*uF,2.),0.);float k=1./(.02+abs(q.g-Z)/Z);s+=q.r*k;w+=k;}
   vec3 d=normalize((uCW*vec4(at(vUv,1.),1.)).xyz-uEye);float g=gScat.y;return (1.-g*g)/pow(1.+g*g-2.*g*dot(d,gSun),1.5)*.0796*gScat.x*s/w;}
  void main(){vec4 c=textureLod(tA,S(vUv,1.),0.);vec2 s=c.xy*2.;float w=2.;
   for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec4 q=textureLod(tA,S(vUv+vec2(i,j)*uE,1.),0.);float k=exp(-abs(q.z-c.z)/(c.z*.02+.02)*3.);s+=q.xy*k;w+=k;}O=vec4(s/w,c.z,dark(c.z));}`,{tA:{value:null},uE:{value:new T.Vector2()},tS:{value:null},uF:{value:new T.Vector2()},uCW:{value:new T.Matrix4()},uEye:{value:new T.Vector3()},gSun:G.gSun,gScat:G.gScat,uShaft:{value:0}})
  // ---- half-size copy of the picture, with mips for blurred reflections
  this.copy=make(`uniform sampler2D tC;out vec4 O;void main(){vec3 c=min(textureLod(tC,S(vUv,1.),0.).rgb,vec3(60.));O=vec4(c,1.);}`,{tC:{value:null}})
  // ---- screen-space reflections
  this.ssr=make(`uniform sampler2D tD;uniform sampler2D tN;uniform sampler2D tC;out vec4 O;
  float z(vec2 u){return lin(textureLod(tD,N(u),0.).r);}
  void main(){O=vec4(0.);float d=textureLod(tD,N(vUv),0.).r;if(d>=.99999)return;vec4 g=textureLod(tN,N(vUv),0.);if(g.z>.58)return;float Z=lin(d);if(Z>900.)return;
   vec3 p=at(C(vUv),Z),n=unoct(g.xy),V=normalize(p);float a=g.z*g.z,r1=gIgn(gl_FragCoord.xy+5.588238*gFrame),r2=fract(r1*9.7+gFrame*.618);
   float ct=sqrt((1.-r2*.7)/(1.+(a*a-1.)*r2*.7)),st=sqrt(max(0.,1.-ct*ct));vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);vec3 h=normalize(t*cos(6.2831853*r1)*st+b*sin(6.2831853*r1)*st+n*ct);
   vec3 R=reflect(V,h);if(dot(R,n)<0.)R=reflect(V,n);
   float far=min(Z*2.2+40.,520.);if(R.z>0.)far=min(far,(Z-uCam.x*1.5)/R.z);vec3 e=p+R*far;p+=n*Z*.0025;
   vec2 u0=C(vUv),u1=to(e);vec2 dl=u1-u0;float cut=1.;vec2 lim=mix((vec2(0.)-u0),(vec2(1.)-u0),step(vec2(0.),dl))/dl;cut=min(1.,min(lim.x,lim.y));
   float i0=1./Z,i1=1./-e.z,prev=0.,hit=-1.;
   for(int i=0;i<STEPS;i++){float s=(float(i)+.35+r1*.9)/float(STEPS);s=s*mix(s,1.,.35)*cut;vec2 u=u0+dl*s;float rz=1./mix(i0,i1,s),sz=z(u),gap=rz-sz;
    if(gap>0.&&gap<max(.35,rz*.05+abs(rz-1./mix(i0,i1,prev))*1.3)){float lo=prev,hi=s;for(int k=0;k<5;k++){float m=(lo+hi)*.5;if(1./mix(i0,i1,m)>z(u0+dl*m))hi=m;else lo=m;}hit=hi;break;}prev=s;}
   if(hit<0.)return;vec2 u=u0+dl*hit;float sd=textureLod(tD,N(u),0.).r;if(sd>=.99999)return;vec3 hn=unoct(textureLod(tN,N(u),0.).xy);
   vec2 q=smoothstep(vec2(0.),vec2(.1),u)*smoothstep(vec2(0.),vec2(.1),1.-u);float k=q.x*q.y*(1.-smoothstep(.7,1.,hit))*smoothstep(-.02,.08,-dot(hn,R)+.06);
   float mip=min(5.,g.z*9.);O=vec4(textureLod(tC,S(u,exp2(mip)),mip).rgb,k);}`,{tD:{value:null},tN:{value:null},tC:{value:null}},{STEPS:12})
  this.ssrSoft=make(`uniform sampler2D tA;uniform sampler2D tN;uniform vec2 uE;out vec4 O;void main(){vec4 s=vec4(0.);float w=0.,rough=textureLod(tN,N(vUv),0.).z,sp=1.+rough*3.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec4 q=textureLod(tA,S(vUv+vec2(i,j)*uE*sp,1.),0.);float k=(i==0&&j==0)?2.:1.;s+=vec4(q.rgb*q.a,q.a)*k/(1.+max(q.r,max(q.g,q.b))*.1);w+=k/(1.+max(q.r,max(q.g,q.b))*.1);}O=s.a>0.?vec4(s.rgb/s.a,s.a/w):vec4(0.);}`,{tA:{value:null},tN:{value:null},uE:{value:new T.Vector2()}})
  // ---- light shafts: how much of the sunlit haze along each ray lies in shadow
  this.shaft=make(`${shadowGLSL}uniform sampler2D tD;uniform mat4 uCW;uniform vec4 gFog;uniform vec3 uEye;out vec4 O;
  void main(){float d=textureLod(tD,N(vUv),0.).r;float Z=min(lin(d),420.);vec3 v=(uCW*vec4(at(vUv,Z),1.)).xyz-uEye;float L=length(v);v/=L;L=min(L,420.);float j=gIgn(gl_FragCoord.xy+5.588238*gFrame),s=0.,T=1.,last=0.;
   for(int i=0;i<STEPS;i++){float t=(float(i)+j)/float(STEPS);t=t*t*L;float h=(t-last);last=t;vec3 p=uEye+v*t;float de=gFog.x*exp(-gFog.y*(p.y-gFog.z))*h*smoothstep(0.,80.,t)*1.35;T*=exp(-de);float vis=1.;vec3 c=(gSM[1]*vec4(p,1.)).xyz;float leaf=1.;if(!gIn(c)){c=(gSM[2]*vec4(p,1.)).xyz;leaf=2.;}if(gIn(c))vis=gTap(c.xy,c.z,leaf);s+=T*de*(1.-vis);}
   O=vec4(s,min(lin(d),420.),0.,1.);}`,{tD:{value:null},uCW:{value:new T.Matrix4()},uEye:{value:new T.Vector3()},gFog:G.gFog,gShadow:G.gShadow,gSM:G.gSM,gTexel:G.gTexel},{STEPS:8})
  // ---- temporal resolve. The fourth number of the result is the depth, below zero where nothing moves.
  this.taa=make(`uniform sampler2D tC;uniform sampler2D tV;uniform sampler2D tN;uniform sampler2D tD;uniform sampler2D tH;uniform sampler2D tA;uniform vec2 uIn;uniform vec2 uJit;uniform float uReset;uniform vec3 gSunC;uniform float uShaft;uniform sampler2D tX;out vec4 O;
  vec3 yc(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}vec3 rgb(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
  float ex;vec3 squash(vec3 c){c*=ex;return c/(1.+max(c.r,max(c.g,c.b)));}vec3 back(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)))/ex;}
  vec3 past(vec2 u){vec2 s=u*uRes,c=floor(s-.5)+.5,f=s-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)/uRes,b=(c+2.)/uRes,m=(c+o)/uRes;
   vec4 r=vec4(textureLod(tH,vec2(m.x,a.y),0.).rgb,1.)*(w.x*w0.y)+vec4(textureLod(tH,vec2(a.x,m.y),0.).rgb,1.)*(w0.x*w.y)+vec4(textureLod(tH,m,0.).rgb,1.)*(w.x*w.y)+vec4(textureLod(tH,vec2(b.x,m.y),0.).rgb,1.)*(w3.x*w.y)+vec4(textureLod(tH,vec2(m.x,b.y),0.).rgb,1.)*(w.x*w3.y);return max(r.rgb/r.a,vec3(0.));}
  vec3 look(vec3 c){return yc(squash(max(c,vec3(0.))));}
  void main(){ex=max(1e-4,textureLod(tX,vec2(.5),0.).r);vec3 off=uShaft>.5?gSunC*textureLod(tA,S(vUv,1.),0.).a:vec3(0.);vec2 in_=vUv*uIn+uJit*uIn*.5,c0=floor(in_)+.5;ivec2 far=ivec2(uIn)-1;vec3 m1=vec3(0.),m2=vec3(0.),sum=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float ws=0.,best=2.,near=0.;ivec2 bu=ivec2(c0);
   #if WIDE==0
   // Five colours in a cross and five depths in an X. The bell curve that weighs the colours falls apart into
   // a share for each side; the common part of it cancels out.
   vec2 f=in_-c0,gx=exp2(6.6076*f)*.10127,gy=.010255/gx;bu=clamp(bu,ivec2(1),far-1);ivec2 b0=bu;
   vec3 s0=look(texelFetch(tC,b0,0).rgb-off),s1=look(texelFetchOffset(tC,b0,0,ivec2(1,0)).rgb-off),s2=look(texelFetchOffset(tC,b0,0,ivec2(-1,0)).rgb-off),s3=look(texelFetchOffset(tC,b0,0,ivec2(0,1)).rgb-off),s4=look(texelFetchOffset(tC,b0,0,ivec2(0,-1)).rgb-off);
   sum=s0+s1*gx.x+s2*gy.x+s3*gx.y+s4*gy.y;ws=1.+gx.x+gx.y+gy.x+gy.y;near=exp(-dot(f,f)*2.29);
   m1=s0+s1+s2+s3+s4;m2=s0*s0+s1*s1+s2*s2+s3*s3+s4*s4;lo=min(s0,min(min(s1,s2),min(s3,s4)));hi=max(s0,max(max(s1,s2),max(s3,s4)));
   best=texelFetch(tD,b0,0).r;float d1=texelFetchOffset(tD,b0,0,ivec2(-1,-1)).r,d2=texelFetchOffset(tD,b0,0,ivec2(1,-1)).r,d3=texelFetchOffset(tD,b0,0,ivec2(-1,1)).r,d4=texelFetchOffset(tD,b0,0,ivec2(1,1)).r;
   if(d1<best){best=d1;bu=b0-1;}if(d2<best){best=d2;bu=b0+ivec2(1,-1);}if(d3<best){best=d3;bu=b0+ivec2(-1,1);}if(d4<best){best=d4;bu=b0+1;}
   #else
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=c0+vec2(i,j);ivec2 at_=clamp(ivec2(q),ivec2(0),far);bool even=((i+j)&1)==0;
    if(even){float d=texelFetch(tD,at_,0).r;if(d<best){best=d;bu=at_;}}
    vec3 s=yc(squash(max(texelFetch(tC,at_,0).rgb-off,vec3(0.))));vec2 e=q-in_;float w=exp(-dot(e,e)*2.29);sum+=s*w;ws+=w;near=max(near,w);m1+=s;m2+=s*s;lo=min(lo,s);hi=max(hi,s);}
   #endif
   const float n_=WIDE==0?5.:9.;vec3 cur=sum/ws;m1/=n_;m2/=n_;vec3 sd=sqrt(max(vec3(0.),m2-m1*m1));vec2 vel=texelFetch(tV,bu,0).xy;vec2 hu=vUv-vel;
   // Pictures that change by themselves, such as the instruments, must not trail their old figures.
   vec4 kind=textureLod(tN,S(vUv,.5),0.);float live=step(1.98,kind.z+kind.w);
   vec3 res=cur;float px=length(vel*uRes);
   if(uReset<.5&&all(greaterThan(hu,vec2(0.)))&&all(lessThan(hu,vec2(1.)))){vec3 h=yc(squash(px<.02?textureLod(tH,vUv,0.).rgb:past(hu)));float g=mix(1.35,.85,clamp(px*.08,0.,1.))*mix(1.,.55,live);vec3 a=max(lo,m1-sd*g),b=min(hi,m1+sd*g),ce=(a+b)*.5,ext=(b-a)*.5+1e-4,dv=(h-ce)/ext;float mx=max(abs(dv.x),max(abs(dv.y),abs(dv.z)));vec3 hc=mx>1.?ce+(h-ce)/mx:h;
    float k=mix(.055,.13,clamp(px*.05,0.,1.))*mix(.45,1.35,near);k=clamp(k+clamp(mx-1.,0.,1.)*.05+live*clamp(mx-1.,0.,1.)*.45,.03,.6);res=mix(hc,cur,k);}
   O=vec4(back(clamp(rgb(res),0.,.9995)),px>1.5?lin(best):-lin(best));}`,{tC:{value:null},tV:{value:null},tN:{value:null},tD:{value:null},tH:{value:null},tA:{value:null},tX:{value:null},uIn:{value:new T.Vector2()},uJit:{value:this.jitter},uReset:{value:1},gSunC:G.gSunC,uShaft:{value:0}})
  // ---- depth of field, for close-ups and set pieces
  this.dof=make(`uniform sampler2D tC;uniform sampler2D tD;uniform vec4 uF;out vec4 O;float coc(vec2 u){float z=lin(textureLod(tD,S(u,.5),0.).r);return clamp((z-uF.x)/z*uF.y,-uF.z,uF.z);}
  void main(){float c=coc(vUv);c=sign(c)*max(0.,abs(c)-.0009);vec4 c0=textureLod(tC,vUv,0.);vec3 s=c0.rgb;float w=1.;float j=gIgn(gl_FragCoord.xy+5.588238*gFrame)*6.2831853;float R=uF.z;vec2 k=vec2(uRes.y/uRes.x,1.);
   for(int i=0;i<22;i++){float r=sqrt((float(i)+.5)/22.)*R,a=float(i)*2.39996+j;vec2 u=vUv+vec2(cos(a),sin(a))*r*k;float q=coc(u);float reach=q>c?min(abs(q),max(abs(c),1e-5)*1.6):abs(q);float g=smoothstep(r-.0012,r+.0004,reach);s+=min(textureLod(tC,u,0.).rgb,vec3(80.))*g;w+=g;}O=vec4(s/w,c0.a);}`,{tC:{value:null},tD:{value:null},uF:{value:new T.Vector4()}})
  // ---- motion blur: longest motion per tile, then a gather along it
  this.tile=make(`uniform sampler2D tV;uniform vec2 uE;uniform vec3 uM;out vec4 O;void main(){vec2 b=vec2(0.);float m=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 v=textureLod(tV,S(vUv+(vec2(i,j)-1.5)*uE,STEP),0.).xy*uM.z;float l=dot(v,v);if(l>m){m=l;b=v;}}float l=sqrt(m);if(l>uM.x)b*=uM.x/l;O=vec4(b,0.,1.);}`,{tV:{value:null},uE:{value:new T.Vector2()},uM:{value:new T.Vector3(.03,0,1)}},{STEP:'.5'})
  this.tile2=make(this.tile.fragmentShader.slice(head.length),this.tile.uniforms,{STEP:'2.'});this.tile2.uniforms=this.tile.uniforms
  this.wide=make(`uniform sampler2D tV;uniform vec2 uE;out vec4 O;void main(){vec2 t=vec2(0.);for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){vec2 v=textureLod(tV,S(vUv+vec2(i,k)*uE,8.),0.).xy;if(dot(v,v)>dot(t,t))t=v;}O=vec4(t,0.,1.);}`,{tV:this.tile.uniforms.tV,uE:this.tile.uniforms.uE})
  // ---- bloom
  this.down=make(`uniform sampler2D tC;uniform vec2 uE;uniform sampler2D tX;out vec4 O;vec3 s(vec2 o){return textureLod(tC,vUv+o*uE,0.).rgb;}
  vec3 k(vec3 a,vec3 b,vec3 c,vec3 d){return (a+b+c+d)*.25;}
  void main(){
   #if FIRST
   float ex=textureLod(tX,vec2(.5),0.).r;vec3 t=vec3(0.);float ws=0.;for(int i=0;i<4;i++){vec3 q=s(vec2(i&1,i>>1)*2.-1.);float k=1./(1.+ex*luma(q));t+=q*k;ws+=k;}O=vec4(min(t/ws,vec3(400.)),1.);return;
   #endif
   vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),l=s(vec2(1,1)),m=s(vec2(-1,-1)),n=s(vec2(1,-1));
   O=vec4(min(k(j,l,m,n)*.5+(k(a,b,d,e)+k(b,c,e,f)+k(d,e,g,h)+k(e,f,h,i))*.125,vec3(400.)),1.);}`,{tC:{value:null},uE:{value:new T.Vector2()},tX:{value:null}},{FIRST:0})
  this.down1=make(this.down.fragmentShader.slice(head.length),{},{FIRST:1});this.down1.uniforms=this.down.uniforms
  this.upm=make(`uniform sampler2D tC;uniform sampler2D tB;uniform vec2 uE;uniform float uK;out vec4 O;vec3 s(vec2 o){return textureLod(tC,vUv+o*uE,0.).rgb;}
  void main(){vec3 c=s(vec2(-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5));O=vec4(mix(textureLod(tB,vUv,0.).rgb,c*.25,uK),1.);}`,{tC:{value:null},tB:{value:null},uE:{value:new T.Vector2()},uK:{value:.6}})
  // ---- the eye adapts
  this.meter=make(`uniform sampler2D tC;uniform sampler2D tO;uniform vec4 uA;out vec4 O;void main(){float s=0.,w=0.;for(int i=0;i<12;i++)for(int j=0;j<8;j++){vec2 u=(vec2(i,j)+.5)/vec2(12.,8.);float k=.35+exp(-dot((u-.5)*vec2(1.5,2.),(u-.5)*vec2(1.5,2.))*3.);s+=log2(max(1e-3,luma(textureLod(tC,u,0.).rgb)))*k;w+=k;}
   float want=clamp(uA.x/exp2(s/w),uA.y,uA.z),old=textureLod(tO,vec2(.5),0.).r;O=vec4(exp2(mix(log2(max(old,1e-4)),log2(want),uA.w)),0.,0.,1.);}`,{tC:{value:null},tO:{value:null},uA:{value:new T.Vector4(.16,.05,2,1)}})
  // ---- film: lens, tone curve, grading, grain
  this.flare=make(`uniform sampler2D tB;uniform sampler2D tX;out vec4 O;void main(){float ex=textureLod(tX,vec2(.5),0.).r;vec2 q=vUv-.5;vec3 f=vec3(0.);for(int i=0;i<3;i++){vec2 g=.5-q*(.55+float(i)*.45);float m=smoothstep(.62,.1,length(g-.5));f+=max(textureLod(tB,g,0.).rgb-2.4/ex,vec3(0.))*m*vec3(1.-.25*float(i),.8,.55+.22*float(i));}O=vec4(f,1.);}`,{tB:{value:null},tX:{value:null}})
  // The way from light to the colours of the screen: bloom, a held-back sky, tint, tone curve, grading, grain.
  const develop=`uniform sampler2D tB;uniform sampler2D tX;uniform sampler2D tL;uniform sampler2D tF;uniform vec4 uLook;uniform vec3 uTint;uniform vec3 uLift;uniform vec4 uLens;uniform vec4 uFlare;out vec4 O;
  // Tone curve and grading are looked up in a table of 32 x 32 x 32 colours that is worked out once for
  // every look (this.table), with the dark ones close together.
  uniform sampler2D tG;
  vec3 tone(vec3 c){c=max(c,1e-5);c*=inversesqrt(c*(c+.6));float b=c.b*31.,i=min(floor(b),30.);vec2 u=vec2((i*32.+.5+c.r*31.)/1024.,(c.g*31.+.5)/32.);return mix(textureLod(tG,u,0.).rgb,textureLod(tG,u+vec2(.03125,0.),0.).rgb,b-i);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 develop(vec3 c,vec2 u,float ex){
   float r2=dot(u-.5,u-.5);c=mix(c,textureLod(tB,u,0.).rgb*ex,uLens.x);
   // Dodge and burn: wide bright areas are held back and wide dark ones opened up a little, so
   // that the sky keeps its clouds while a machine in the shade keeps its colour.
   float wide=luma(textureLod(tL,u,0.).rgb)*ex;c*=pow(clamp(wide/.2,.12,12.),-uLook.w);
   if(uFlare.z>0.)c+=textureLod(tF,u,0.).rgb*uFlare.z*ex;
   c*=uTint*mix(1.,1.-smoothstep(.12,.72,r2*uLens.z)*.75,step(.001,uLens.z));
   c=tone(c);
   #ifdef STEADY
   c+=(gIgn(gl_FragCoord.xy+5.588238*gFrame)-.5)/255.;
   #else
   float g=hash(gl_FragCoord.xy+fract(gFrame*.137)*91.7)-.5;c+=g*(uLens.w*(1.-dot(c,vec3(.18,.354,.066)))+1./255.);
   #endif
   return c;}`
  this.table=new T.WebGLRenderTarget(1024,32,{depthBuffer:false,generateMipmaps:false});this.tabled=''
  this.grade=make(`uniform vec4 uLook;uniform vec3 uLift;out vec4 O;
  // ACES filmic curve, fitted by Stephen Hill: long shoulder, highlights lose their colour gently.
  vec3 aces(vec3 c){c=vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.07600,.90834,.01566)),dot(c,vec3(.02840,.13383,.83777)));vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;c=a/b;
   return clamp(vec3(dot(c,vec3(1.60475,-.53108,-.07367)),dot(c,vec3(-.10208,1.10813,-.00605)),dot(c,vec3(-.00327,-.07276,1.07602))),0.,1.);}
  void main(){vec2 p=floor(gl_FragCoord.xy);vec3 x=vec3(mod(p.x,32.),p.y,floor(p.x/32.))/31.;x=min(x*x,.9995);vec3 c=aces(x*.6/(1.-x)*1.65);c=pow(max(c,0.),vec3(1./2.2));
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uLook.x);c=clamp((c-.5)*uLook.y+.5+uLift*(1.-l),0.,1.);O=vec4(mix(c,c*c*(3.-2.*c),uLook.z),1.);}`,{uLook:{value:new T.Vector4()},uLift:{value:new T.Vector3()}})
  this.film=make(`
  #if PROOF==1
  #define STEADY
  #endif
  ${develop}
  uniform sampler2D tC;uniform sampler2D tV;uniform sampler2D tT;uniform sampler2D tD;uniform vec3 uM;uniform float uSharp;
  vec3 raw(vec2 u){return textureLod(tC,u,0.).rgb;}
  #if TAPS>0
  // Gather along the longest motion nearby. Each tap only counts as far as it really smears over this place.
  vec3 smear(vec3 c,float z,vec2 t,float L){float j=gIgn(gl_FragCoord.xy+3.7*gFrame),ol=min(length(textureLod(tV,S(vUv,.5),0.).xy)*uM.z,uM.x)*uRes.x,k_=1./(.04*z+.05);vec3 s=c;float w=1.;
   for(int i=0;i<TAPS;i++){float k=(float(i)+j)/float(TAPS)-.5,d=abs(k)*L;vec4 q=textureLod(tC,vUv+t*k,0.);float e=(abs(q.a)-z)*k_;
    float g=min(1.,clamp(1.-e,0.,1.)*(q.a>0.?1.:clamp(1.-d*.5,0.,1.))+clamp(1.+e,0.,1.)*clamp(1.+(ol*.5-d)*.5,0.,1.));s+=q.rgb*g;w+=g;}
   return s/w;}
  #endif
  void main(){vec2 e=1./uRes,q=vUv-.5;float r2=dot(q,q);vec3 c;float ex=textureLod(tX,vec2(.5),0.).r;
   vec2 ca=q*r2*uLens.y;vec4 here=textureLod(tC,vUv,0.);c=here.rgb;if(uLens.y>0.&&r2>.07){c.r=raw(vUv+ca).r;c.b=raw(vUv-ca).b;}
   vec2 t=vec2(0.);float L=0.;
   #if TAPS>0
   if(uM.z>0.){t=textureLod(tT,S(vUv,8.),0.).xy;L=length(t*uRes);}
   #endif
   #if PROOF==0
   if(L<4.){float crisp=uSharp*(1.-clamp((L-1.2)/2.8,0.,1.));
   vec3 n=raw(vUv+vec2(0,-e.y)),s=raw(vUv+vec2(0,e.y)),w=raw(vUv+vec2(-e.x,0)),x=raw(vUv+vec2(e.x,0));float k=1./(1.+luma(c)*ex);
   float lc=luma(c)*ex/(1.+luma(c)*ex),la=luma(n)*ex/(1.+luma(n)*ex),lb=luma(s)*ex/(1.+luma(s)*ex),ld=luma(w)*ex/(1.+luma(w)*ex),le=luma(x)*ex/(1.+luma(x)*ex);float mn=min(lc,min(min(la,lb),min(ld,le))),mx=max(lc,max(max(la,lb),max(ld,le)));
   float amp=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.)),wt=-amp*crisp*.2,ls=(lc+(la+lb+ld+le)*wt)/(1.+4.*wt);ls=clamp(ls,mn,mx);c*=mix(1.,(ls/(1.-min(ls,.998)))/max(1e-5,lc/(1.-min(lc,.998))),step(1e-5,lc));}
   #endif
   #if TAPS>0
   if(L>=1.2)c=smear(c,abs(here.a),t,L);
   #endif
   c=develop(c*ex,vUv,ex);O=vec4(c,PROOF==1?dot(c,vec3(.3,.59,.11)):1.);}`,{tG:{value:this.table.texture},tC:{value:null},tB:{value:null},tX:{value:null},tL:{value:null},uLook:{value:new T.Vector4(1.04,1.06,.12,0)},uTint:{value:new T.Vector3(1,1,1)},uLift:{value:new T.Vector3()},uLens:{value:new T.Vector4(.05,.0,1.15,.012)},uSharp:{value:.4},uFlare:{value:new T.Vector4()},tF:{value:null},tV:{value:null},tT:{value:null},tD:{value:null},uM:{value:new T.Vector3(.035,0,0)}},{TAPS:6,PROOF:0})
  // Where the picture is gathered smaller than the screen, it is developed at its own size and then
  // enlarged in one cheap step that sharpens the edges and adds the grain.
  this.print=make(`uniform sampler2D tP;uniform vec2 uE;uniform float uSharp;uniform vec4 uLens;out vec4 O;
  float s(vec2 o){return textureLod(tP,vUv+o*uE,0.).a;}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec4 h=textureLod(tP,vUv,0.);vec3 c=h.rgb;float m=h.a,a=s(vec2(0.,-1.)),b=s(vec2(0.,1.)),d=s(vec2(-1.,0.)),e=s(vec2(1.,0.)),mn=min(m,min(min(a,b),min(d,e))),mx=max(m,max(max(a,b),max(d,e)));
   float w=-sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*uSharp*.2,t=clamp((m+(a+b+d+e)*w)/(1.+4.*w),mn,mx);c*=mix(1.,t/max(m,1e-3),step(1e-3,m));
   float g=hash(gl_FragCoord.xy+fract(gFrame*.137)*91.7)-.5;O=vec4(c+g*(uLens.w*(1.-m*.6)+1./255.),1.);}`,{tP:{value:null},uE:{value:new T.Vector2()},uSharp:this.film.uniforms.uSharp,uLens:this.film.uniforms.uLens})
  // ---- the instruments. Everything else is gathered from a picture smaller than the screen, and small
  // letters do not survive that. So they are laid over the finished picture at the size of the screen,
  // through the same development, behind whatever stands in front of them.
  this.front=new T.Scene();this.front.matrixWorldAutoUpdate=false;this.panes=new Map();this.out=new T.Vector2();this.eye=new T.Camera();this.eye.matrixAutoUpdate=this.eye.matrixWorldAutoUpdate=false;this.ahead=this.waiting=false;this.envs=new Map()
  this.pane=m=>{
   let o=this.panes.get(m)
   if(!o){
    const f=this.film.uniforms,own=m.screen,mat=own?new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,transparent:true,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
     // A monitor that works out its own picture, letters, light and all.
     uniforms:{...C,tD:f.tD,uLens:f.uLens,uOut:{value:this.out},uJit:{value:this.jitter},...own.uniforms},
     vertexShader:'out vec2 vM;out float vZ;out vec2 vUv;void main(){vM=uv;vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vZ=-p.z;gl_Position=projectionMatrix*p;}',
     fragmentShader:head+'in vec2 vM;in float vZ;uniform sampler2D tD;uniform vec2 uOut;uniform vec2 uJit;uniform vec4 uLens;out vec4 O;'+own.glsl+OPEN+`
  void main(){vec2 u=gl_FragCoord.xy/uOut,e=min(vM,1.-vM)/max(fwidth(vM),vec2(1e-6));vec4 q=monitor(vM);float a=clamp(min(e.x,e.y)+.2,0.,1.)*open_(u);if(a<=.004)discard;
   vec2 c=u-.5;q.rgb*=1.-.30*uLens.z*dot(c,c);O=vec4(min(q.rgb,vec3(1.))*a,q.a*a);}`}):new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,transparent:true,
     uniforms:{...C,tG:f.tG,tB:f.tB,tX:f.tX,tL:f.tL,tF:f.tF,tD:f.tD,uLook:f.uLook,uTint:f.uTint,uLift:f.uLift,uLens:f.uLens,uFlare:f.uFlare,uOut:{value:this.out},uJit:{value:this.jitter},tM:{value:m.map},uInk:{value:m.mat.color},uRound:{value:m.o.geometry.type==='CircleGeometry'?1:0}},
     vertexShader:'out vec2 vM;out float vZ;out vec2 vUv;void main(){vM=uv;vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vZ=-p.z;gl_Position=projectionMatrix*p;}',
     fragmentShader:head+develop+`
  in vec2 vM;in float vZ;uniform sampler2D tM;uniform sampler2D tD;uniform vec3 uInk;uniform vec2 uOut;uniform vec2 uJit;uniform float uRound;
  vec3 ink(vec2 u){vec3 c=textureLod(tM,u,0.).rgb;return mix(pow(c*.9478672986+.0521327014,vec3(2.4)),c*.0773993808,vec3(lessThanEqual(c,vec3(.04045))));}
${OPEN}  void main(){vec2 u=gl_FragCoord.xy/uOut,x=dFdx(vM),y=dFdy(vM);float a;
   if(uRound>.5){float r=length(vM-.5)*2.;a=(.998-r)/max(fwidth(r),1e-6);}else{vec2 e=min(vM,1.-vM)/max(fwidth(vM),vec2(1e-6));a=min(e.x,e.y);}
   a=clamp(a+.2,0.,1.)*open_(u);if(a<=.004)discard;
   vec3 c=(ink(vM+x*.125+y*.375)+ink(vM-x*.375+y*.125)+ink(vM+x*.375-y*.125)+ink(vM-x*.125-y*.375))*.25*uInk;
   O=vec4(develop(c,u,textureLod(tX,vec2(.5),0.).r),a);}`})
    o=new T.Mesh(m.o.geometry,mat);o.matrixAutoUpdate=o.matrixWorldAutoUpdate=o.frustumCulled=false;this.panes.set(m,o)
   }
   o.matrixWorld.copy(m.o.matrixWorld);return o
  }
  // The light of the rooms is worked out before the first frame, with stock surfaces that ask for the block.
  publish(renderer.getContext(),new T.PerspectiveCamera())
  this.setTier(2)
 }
 // Each step of quality has its own version of the passes. They share their inputs and are made once,
 // so that going from one step to the other never waits for a shader.
 version(name,defines){
  const base=this['base_'+name]??=this[name],key=name+JSON.stringify(defines);let m=(this.made??=new Map()).get(key)
  if(!m){m=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:base.vertexShader,fragmentShader:base.fragmentShader});m.uniforms=base.uniforms;m.defines=defines;this.made.set(key,m)}
  return m
 }
 passes(q){return {ao:this.version('ao',{SLICES:q.ao,CONTACT:q.contact}),ssr:this.version('ssr',{STEPS:Math.max(1,q.ssr)}),shaft:this.version('shaft',{STEPS:Math.max(1,q.shaft)}),film:this.version('film',{TAPS:q.blur,PROOF:+!!q.proof}),taa:this.version('taa',{WIDE:+(q.wide??q.ao>1)})}}
 // On a phone every step ends in the short last pass, or it could not be drawn ahead (show).
 kind(n){return this.lean&&!TIERS[n].proof?(this.slight??={})[n]??={...TIERS[n],proof:1,sharp:.5}:TIERS[n]}
 setTier(n){
  const q=this.kind(n);if(this.tier===n&&this.set===q)return
  this.tier=n;this.set=q;Object.assign(this,this.passes(q))
 }
 // Use every version once on a scrap of a picture, while nobody is watching.
 rehearse(tiers){
  const scrap=half(2,2);for(const n of tiers)for(const m of Object.values(this.passes(this.kind(n))))run(m,scrap)
  for(const m of [this.aoSoft,this.copy,this.ssrSoft,this.dof,this.tile,this.tile2,this.wide,this.down,this.down1,this.upm,this.flare,this.print,this.grade])run(m,scrap)
  scrap.dispose()
 }
 fold(){for(const t of this.maps||[])t.dispose();if(this.leaves)this.r.getContext().deleteTexture(this.leaves);this.maps=this.leaves=null}
 // W, H: the size at which frames are gathered. `scale` stretches the share of it that is really drawn.
 // The targets are made for the largest share a step allows (`room`); from then on fit() can move
 // within them every frame.
 resize(W,H,scale=1,room=Math.max(1.12,scale)){
  this.waiting=false
  const q=this.set,near=T.NearestFilter,crisp={minFilter:near,magFilter:near},most=n=>Math.max(64,Math.ceil(n*Math.min(1,q.scale*room)/8)*8),w=most(W),h=most(H)
  if(this.W!==W||this.H!==H||this.levels!==q.bloom){
   for(const k of ['hist','bl','bu'])for(const t of this[k]||[])t.dispose()
   this.tmp?.dispose();this.tmp=null;this.halo?.dispose();this.halo=half(W+3>>2,H+3>>2,this.slim);this.proof?.dispose();this.proof=null
   this.hist=[half(W,H),half(W,H)];this.bl=[];this.bu=[];this.levels=q.bloom;this.cut=true
   let x=W+1>>1,y=H+1>>1;for(let i=1;i<q.bloom;i++){x=Math.max(2,x+1>>1);y=Math.max(2,y+1>>1);this.bl.push(half(x,y,this.slim));if(i<q.bloom-1)this.bu.push(half(x,y,this.slim))}
  }
  if(this.shadow?.height!==q.shadow){
   // Three maps in one texture, a leaf for each box of light, so that a surface looks one up without a fork.
   // A shadow is depth and nothing else: the colour that three.js hangs on every target is taken off, or a
   // phone would carry it to memory and back with every map. All three are there and full of light from the
   // start, for a light step of quality never draws the last one.
   const S=q.shadow,r=this.r,gl=r.getContext(),st=r.state,old=r.getRenderTarget();this.fold()
   const leaves=gl.createTexture();st.activeTexture();st.bindTexture(gl.TEXTURE_2D_ARRAY,leaves);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT16,S,S,3)
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
   st.unbindTexture()
   const book=new T.DataArrayTexture();r.properties.get(book).__webglTexture=leaves;this.leaves=leaves;G.gShadow.value=book
   this.maps=[0,1,2].map(i=>{const t=new T.WebGLRenderTarget(S,S,{depthBuffer:false,format:T.RedFormat,...crisp});r.setRenderTarget(t);gl.framebufferTexture2D(36160,36064,3553,null,0);gl.framebufferTextureLayer(36160,36096,leaves,0,i);gl.drawBuffers([0]);r.clear(false,true,false);return t})
   r.setRenderTarget(old);this.shadow=this.maps[0];for(const c of this.lamps)c.userData.age=99
  }
  this.W=W;this.H=H
  if(this.main?.width!==w||this.main.height!==h||this.inner!==q){
   for(const k of ['main','aoA','aoB','halfC','ssrA','ssrB','shaftA','tileA','tileB','tileC'])if(this[k]){this[k].depthTexture?.dispose();this[k].dispose();this[k]=null}
   Object.assign(this,{inner:q,fresh:true,w:0})
   const main=this.main=new T.WebGLRenderTarget(w,h,{count:3,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
   const [,n,m]=main.textures;n.type=T.UnsignedByteType;n.minFilter=n.magFilter=near;m.format=T.RGFormat;m.minFilter=m.magFilter=near
   main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);main.depthTexture.minFilter=main.depthTexture.magFilter=near
   const a=w>>1,b=h>>1
   if(q.ao||q.contact){this.aoA=half(a,b,crisp);this.aoB=half(a,b,crisp)}
   if(q.ssr){this.halfC=half(a,b,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.ssrA=half(a,b);this.ssrB=half(a,b)}
   if(q.shaft)this.shaftA=half(w>>2,h>>2,crisp)
   if(q.blur){this.tileA=half(w>>2,h>>2,crisp);this.tileB=half(w+15>>4,h+15>>4,crisp);this.tileC=half(w+15>>4,h+15>>4,crisp)}
   G.gHist.value=this.white.texture;G.gRefl.value=this.white.texture
  }
  this.fit(scale)
 }
 // Draw a larger or smaller picture from the next frame on. Nothing is made or thrown away, and what
 // was already gathered at the output size is kept, so such a step does not show.
 fit(scale){
  const {main,W,H}=this,q=this.set,part=(n,most)=>Math.min(most,Math.max(64,Math.round(n*q.scale*scale/8)*8)),w=part(W,main.width),h=part(H,main.height)
  G.gScreen.value.x=Math.min(0,Math.log2(w/W)-.35)
  if(this.w===w&&this.h===h)return
  this.w=w;this.h=h;this.small=[w>>1,h>>1]
  const set=(t,k)=>t?.viewport.set(0,0,Math.ceil(w/k),Math.ceil(h/k))
  set(main,1);for(const k of ['aoA','aoB','halfC','ssrA','ssrB'])set(this[k],2);for(const k of ['shaftA','tileA'])set(this[k],4);set(this.tileB,16);set(this.tileC,16)
  this.common.uS.value.set(w/main.width,h/main.height,1/main.width,1/main.height)
 }
 // Fit the three boxes of light round the view and draw whatever stands in them.
 shade(cam,sun,sizes,still,rigs){
  const r=this.r,q=this.set,S=q.shadow,fwd=this.tmpA.set(0,0,-1).applyQuaternion(cam.quaternion),mid=this.tmpB,rate=Math.min(60,1/Math.max(.004,this.step||.016));let drew=0
  for(let i=0;i<3;i++){
   if(i>=q.cascades){G.gSM.value[i].makeTranslation(9,9,9);continue}
   const c=this.lamps[i],u=c.userData,R=sizes[i];mid.copy(cam.position).addScaledVector(fwd,R*(i?.62:.7))
   // The near box moves every frame; the wide ones hold still until the view has left them (some twenty
   // and eight times a second), and never two of them are drawn in the same frame.
   const wait=i===0?0:i===1?Math.max(1,Math.round(.045*rate)-1):Math.max(3,Math.round(.12*rate)-1),drift=mid.distanceTo(u.at),lazy=u.R===R&&(u.age<=wait||i>0&&drew>1&&u.age<=wait+i*2)&&drift<R*.06&&u.sun&&u.sun.dot(sun)>.99999
   if(lazy){u.age++;continue}
   u.age=0;u.at.copy(mid);u.R=R;(u.sun??=new T.Vector3()).copy(sun)
   const z=sun,x=this.tmpC.set(0,1,0);if(Math.abs(sun.y)>.98)x.set(0,0,1);x.cross(z).normalize();const y=this.tmpD.copy(z).cross(x),cell=2*R/S
   // Step in whole texels so that edges do not crawl.
   const a=Math.round(mid.dot(x)/cell)*cell,b=Math.round(mid.dot(y)/cell)*cell,d=mid.dot(z),deep=R+Math.max(R*1.2,260)
   c.left=c.bottom=-R;c.right=c.top=R;c.near=.1;c.far=deep+R*1.6+60;c.updateProjectionMatrix()
   const e=d+deep;c.matrixWorld.makeBasis(x,y,z).setPosition(x.x*a+y.x*b+z.x*e,x.y*a+y.y*b+z.y*e,x.z*a+y.z*b+z.z*e);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.matrixWorldAutoUpdate=false
   G.gSM.value[i].set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
   const to=this.maps[i]
   const kids=this.dark.children,crew=this.crew.children;kids.length=crew.length=0
   if(still)for(const e of i>1?still.far:still.near)if(!e.node||e.node.visible)kids.push(e.mesh)
   // Railings and signs do not show at the scale of the widest box.
   for(const o of this.loose)if(i<2||!(o.geometry.boundingSphere?.radius<5))kids.push(o)
   if(rigs)for(const e of rigs)if(e.casts)crew.push(i?e.light:e.fine)
   r.setRenderTarget(to);r.clear(false,true,false);r.render(this.dark,c);if(crew.length)r.render(this.crew,c);drew++
  }
  G.gTexel.value.set(1/S,1/S,2*sizes[0]/S*1.1,2*sizes[1]/S*1.1)
  return drew
 }
 // Every object is visited once before drawing: new ones are told whether they cast a shadow,
 // moving ones remember where they stood in the last frame.
 visit(o,cast=false){
  if(!o.visible)return
  let under=cast
  if(o.isMesh){
   const u=o.userData
   if(u.rig)return
   if(!u.scenery){
    const f=this.frame
    if(!o.pm){o.pm=o.matrixWorld.clone();o.cm=o.matrixWorld.clone()}
    else if(u.seen===f-1&&!this.cut){o.pm.copy(o.cm);o.cm.copy(o.matrixWorld)}
    else{o.pm.copy(o.matrixWorld);o.cm.copy(o.matrixWorld)}
    u.seen=f
   }
   if(!u.settled){
    const m=o.material;if(u.cast===undefined)u.cast=!!m.isMeshStandardMaterial&&!m.defines?.G_CABIN&&u.shadow!==false
    if(u.cast&&!m.transparent&&!(u.scenery&&u.floor)&&!(m.defines?.G_SUIT&&this.joined)){o.layers.enable(3);if(!cast)this.loose.push(o);under=true}else o.layers.disable(3)
   }
  }
  const c=o.children;for(let i=0;i<c.length;i++)this.visit(c[i],under)
 }
 // Lay out the surroundings of a scene as one square map (envGLSL), once for each of them.
 around(env){
  let t=this.envs.get(env);if(t)return t.texture
  const N=512,top=env.image.height,max=Math.log2(top)-2
  t=new T.WebGLRenderTarget(N,N,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});for(let i=0;i<=9;i++)t.texture.mipmaps.push({})
  const m=pass(`precision highp float;precision highp sampler2D;in vec2 vUv;out vec4 O;uniform sampler2D envMap;uniform float uR;\n#define ENVMAP_TYPE_CUBE_UV\n#define CUBEUV_TEXEL_WIDTH ${(1/(3*Math.max(2**max,112))).toFixed(12)}\n#define CUBEUV_TEXEL_HEIGHT ${(1/top).toFixed(12)}\n#define CUBEUV_MAX_MIP ${max.toFixed(1)}\n${cubeGLSL}
  void main(){vec2 e=vUv*2.-1.;vec3 d=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);O=vec4(textureCubeUV(envMap,normalize(d),uR).rgb,1.);}`,{envMap:{value:env},uR:{value:0}})
  for(let i=0;i<=9;i++){const n=N>>i;t.viewport.set(0,0,n,n);m.uniforms.uR.value=Math.min(1,.075*i+.025*i*i);run(m,t,i)}
  t.viewport.set(0,0,N,N);m.dispose();this.envs.set(env,t);return t.texture
 }
 render(scene,cam,o){
  const r=this.r,q=this.set,{w,h,W,H}=this,C=this.common;this.frame++;G.gFrame.value=this.frame%64
  if(scene.environment)G.gEnvO.value=this.around(scene.environment)
  scene.updateMatrixWorld();const auto=scene.matrixWorldAutoUpdate;scene.matrixWorldAutoUpdate=false
  cam.updateMatrixWorld();const rigs=o.rigs;this.joined=!!rigs;this.loose.length=0;if(rigs)for(const e of rigs)e.sync(this.frame,this.cut,!o.apart);this.visit(scene)
  const P=cam.projectionMatrix,e=P.elements,keep=[e[8],e[9]]
  this.vp.multiplyMatrices(P,cam.matrixWorldInverse);if(this.cut)this.prevVP.copy(this.vp)
  G.gVP.value.copy(this.vp);G.gPVP.value.copy(this.prevVP);G.gTime.value=o.time;const blank=this.cut||this.fresh;G.gOn.value.set(blank||!this.aoA?0:1,o.sunlit===false?0:1,blank||!this.ssrA?0:1,1)
  C.uCam.value.set(cam.near,cam.far,0,0)
  r.autoClear=false;r.info.autoReset=false;r.info.reset()
  this.step=(this.step||.016)*.9+(o.dt||.016)*.1;if(o.sunlit!==false)this.shade(cam,G.gSun.value,o.span||SPAN,o.still,rigs)
  // Shift the picture by part of a pixel, a different part each frame.
  const n=this.frame%16+1;this.jitter.set((halton(n,2)-.5)*2/w,(halton(n,3)-.5)*2/h);e[8]-=this.jitter.x;e[9]-=this.jitter.y
  C.uP.value.set(e[0],e[5],e[8],e[9]);C.uRes.value.set(w,h)
  if(o.sky){this.inv.multiplyMatrices(P,cam.matrixWorldInverse).invert();o.sky.uni.gVPI.value.copy(this.inv);o.sky.uni.uRes.value.set(w,h);o.sky.uni.uJit.value.copy(this.jitter)}
  r.setRenderTarget(this.main);r.setClearColor(o.back||0x000000,1);r.clear(true,true,false);publish(r.getContext(),cam);r.render(scene,cam);if(r.info.programs.length!==this.kinds||this.frame%64===0){this.kinds=r.info.programs.length;settle(r)}
  // Let the card begin with the big picture while the page still writes down the rest of the frame.
  r.getContext().flush()
  const [col,nor,vel]=this.main.textures,dep=this.main.depthTexture
  const shafts=!!this.shaftA&&!!this.aoA&&o.sunlit!==false&&G.gMurk.value.w<=0
  if(shafts){const u=this.shaft.uniforms;u.tD.value=dep;u.uCW.value.copy(cam.matrixWorld);u.uEye.value.copy(cam.position);run(this.shaft,this.shaftA)}
  if(this.aoA){
   const u=this.ao.uniforms,a=this.aoSoft.uniforms;C.uRes.value.set(...this.small);u.tD.value=dep;u.tN.value=nor;u.uL.value.copy(G.gSun.value).transformDirection(cam.matrixWorldInverse);run(this.ao,this.aoA)
   a.tA.value=this.aoA.texture;a.uE.value.set(1/this.small[0],1/this.small[1]);a.uShaft.value=shafts?1:0;if(shafts){a.tS.value=this.shaftA.texture;a.uF.value.set(2/w,2/h);a.uCW.value.copy(cam.matrixWorld);a.uEye.value.copy(cam.position)}
   run(this.aoSoft,this.aoB);G.gHist.value=this.aoB.texture
  }
  if(this.ssrA){this.copy.uniforms.tC.value=col;run(this.copy,this.halfC);const u=this.ssr.uniforms;u.tD.value=dep;u.tN.value=nor;u.tC.value=this.halfC.texture;run(this.ssr,this.ssrA);const s=this.ssrSoft.uniforms;s.tA.value=this.ssrA.texture;s.tN.value=nor;s.uE.value.set(1/this.small[0],1/this.small[1]);run(this.ssrSoft,this.ssrB);G.gRefl.value=this.ssrB.texture}
  this.taa.uniforms.uShaft.value=shafts?1:0;if(shafts)this.taa.uniforms.tA.value=this.aoB.texture
  C.uRes.value.set(W,H)
  const [now,was]=this.hist,t=this.taa.uniforms;Object.assign(t.tC,{value:col});t.tV.value=vel;t.tN.value=nor;t.tD.value=dep;t.tH.value=was.texture;t.tX.value=G.gExpo.value;t.uIn.value.set(w,h);t.uReset.value=this.cut?1:0;run(this.taa,now)
  this.hist.reverse();let pic=now
  if(o.focus>0){const u=this.dof.uniforms;u.tC.value=pic.texture;u.tD.value=dep;u.uF.value.set(o.focus,o.aperture||.02,o.maxBlur||.012,0);this.tmp??=half(W,H);run(this.dof,this.tmp);pic=this.tmp}
  const f=this.film.uniforms,smear=q.blur&&o.motion>0&&!this.cut
  if(smear){
   const a=this.tile.uniforms,k=o.motion*clampDt(o.dt);a.uM.value.set(.035,0,k);a.tV.value=vel;a.uE.value.set(1/w,1/h);run(this.tile,this.tileA)
   a.uM.value.z=1;a.tV.value=this.tileA.texture;a.uE.value.set(4/w,4/h);run(this.tile2,this.tileB);a.tV.value=this.tileB.texture;a.uE.value.set(16/w,16/h);run(this.wide,this.tileC)
   f.tV.value=vel;f.tD.value=dep;f.tT.value=this.tileC.texture;f.uM.value.z=k
  }else f.uM.value.z=0
  // Bloom goes down through half sizes and back up again.
  const d=this.down.uniforms;let src=pic,sx=W,sy=H;d.tX.value=G.gExpo.value
  for(const [i,b] of this.bl.entries()){d.tC.value=src.texture;d.uE.value.set(1/sx,1/sy);run(i?this.down:this.down1,b);src=b;sx=b.width;sy=b.height}
  // The eye adapts slowly: measuring every third frame is enough.
  const look=this.cut||this.frame<4;this.since=(this.since||0)+(o.dt||.016)
  if(look||this.frame%3===0){
  const m=this.meter.uniforms;m.tC.value=this.bl[Math.min(2,this.bl.length-1)].texture;m.tO.value=this.expo[0].texture;m.uA.value.set(o.key||.17,o.expoMin||.09,o.expoMax||.62,look?1:1-Math.exp(-Math.min(.2,this.since)*1.9));run(this.meter,this.expo[1]);this.expo.reverse();G.gExpo.value=this.expo[0].texture;this.since=0
  }
  const u=this.upm.uniforms;for(let i=this.bl.length-2;i>=0;i--){const low=i===this.bl.length-2?this.bl[i+1]:this.bu[i+1];u.tC.value=low.texture;u.tB.value=this.bl[i].texture;u.uE.value.set(1/low.width,1/low.height);run(this.upm,this.bu[i])}
  const g=o.grade||{};f.tC.value=pic.texture;f.tB.value=this.bu[0].texture;f.tL.value=this.bu[Math.min(2,this.bu.length-1)].texture;f.tX.value=G.gExpo.value;f.uTint.value.set(...(g.tint||[1,1,1]));f.uLift.value.set(...(g.lift||[0,0,0]));f.uLook.value.set(g.sat||1,g.contrast||1.05,g.curve??.15,o.local??.26);f.uLens.value.set(o.bloom??.055,this.tier>1?.006:0,o.vignette??1,this.tier?.014:.008);f.uSharp.value=q.sharp;{const k=f.uLook.value.toArray().slice(0,3).concat(f.uLift.value.toArray()).join();if(k!==this.tabled){this.tabled=k;this.grade.uniforms.uLook.value.copy(f.uLook.value);this.grade.uniforms.uLift.value.copy(f.uLift.value);run(this.grade,this.table)}}
  f.uFlare.value.z=o.flare&&this.tier>1?.022:0
  if(f.uFlare.value.z>0){const u=this.flare.uniforms;u.tB.value=this.bu[0].texture;u.tX.value=G.gExpo.value;run(this.flare,this.halo);f.tF.value=this.halo.texture}
  if(q.proof){
   const grain=f.uLens.value.w,p=this.print.uniforms;this.proof??=new T.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:false});f.uLens.value.w=0;run(this.film,this.proof);f.uLens.value.w=grain
   p.tP.value=this.proof.texture;p.uE.value.set(1/W,1/H)
  }
  e[8]=keep[0];e[9]=keep[1]
  const list=this.front.children;list.length=0
  if(o.front?.length){
   for(const m of o.front)list.push(this.pane(m))
   const y=this.eye;y.projectionMatrix.copy(cam.projectionMatrix);y.projectionMatrixInverse.copy(cam.projectionMatrixInverse);y.matrixWorld.copy(cam.matrixWorld);y.matrixWorldInverse.copy(cam.matrixWorldInverse);f.tD.value=dep
  }
  this.prevVP.copy(this.vp);G.gScreen.value.y=w/this.main.width;G.gScreen.value.z=h/this.main.height;this.cut=this.fresh=false;scene.matrixWorldAutoUpdate=auto;r.setRenderTarget(null)
  // `ahead`: the picture is done but for the last step, which the next beat of the screen takes (show).
  this.waiting=true;if(this.ahead&&q.proof)r.getContext().flush();else this.show()
 }
 // The last step: the developed picture goes onto the screen, and the instruments over it. It is short, and
 // it is all that a beat of the screen has to wait for when the rest was drawn ahead.
 show(){
  if(!this.waiting)return false
  const r=this.r;this.waiting=false;r.autoClear=false;{const m=this.set.proof?this.print:this.film;m.depthTest=m.depthWrite=false;run(m,null)}
  if(this.front.children.length){r.getDrawingBufferSize(this.out);r.render(this.front,this.eye)}
  r.setRenderTarget(null);return true
 }
}
const clampDt=dt=>Math.min(1.5,(1/60)/Math.max(.004,dt||1/60))
