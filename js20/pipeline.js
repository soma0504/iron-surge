// The frame, from shadow maps to the finished picture. Everything is drawn once into an HDR
// target together with its normal, roughness and motion; the passes after that read those.
//   shadows > scene > occlusion + contact shadow > reflections > light shafts > temporal
//   resolve (also scales up) > depth of field > motion blur > exposure > bloom > film
import {T} from './parts.js'
import {G,shadowGLSL,noiseGLSL} from './gfx.js'
import {pass,run} from './surfaces.js'
// What each quality step pays for. `scale` is the share of the output resolution that is drawn.
export const TIERS=[
 {scale:.52,cascades:2,shadow:768,ao:0,contact:0,ssr:0,shaft:0,blur:0,bloom:4,sharp:.35},
 {scale:.58,cascades:3,shadow:1024,ao:1,contact:6,ssr:0,shaft:0,blur:5,bloom:5,sharp:.4},
 {scale:.67,cascades:3,shadow:1024,ao:2,contact:8,ssr:12,shaft:8,blur:6,bloom:5,sharp:.42},
 {scale:.77,cascades:3,shadow:1536,ao:2,contact:10,ssr:18,shaft:12,blur:8,bloom:6,sharp:.4},
 {scale:1,cascades:3,shadow:2048,ao:3,contact:14,ssr:28,shaft:20,blur:10,bloom:6,sharp:.3}
]
const head=`precision highp float;precision highp int;precision highp sampler2D;in vec2 vUv;
uniform vec4 uP;uniform vec4 uCam;uniform vec2 uRes;uniform float gFrame;
float lin(float d){return uCam.x*uCam.y/(uCam.y-d*(uCam.y-uCam.x));}
vec3 at(vec2 u,float z){return vec3((u.x*2.-1.+uP.z)*z/uP.x,(u.y*2.-1.+uP.w)*z/uP.y,-z);}
vec2 to(vec3 p){return vec2((p.x*uP.x/-p.z-uP.z),(p.y*uP.y/-p.z-uP.w))*.5+.5;}
vec3 unoct(vec2 e){e=e*2.-1.;vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
${noiseGLSL}`
const half=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,...o})
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
// The outline of a machine without its bolts and rails: what is left when every loose piece
// under 1.2 m has gone and points that share a place are joined. A third of the work for the
// same shadow.
function outline(g){
 const P=g.attributes.position.array,n=P.length/3,I=g.index?.array,N=(I?I.length:n)/3|0,bits=Math.ceil(Math.log2(n*2)),mask=(1<<bits)-1,slot=new Int32Array(1<<bits).fill(-1),id=new Int32Array(n),X=new Float32Array(n*3);let m=0
 const near=(a,b)=>Math.abs(a-b)<.002
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let h=(Math.imul(Math.round(x*400),73856093)^Math.imul(Math.round(y*400),19349663)^Math.imul(Math.round(z*400),83492791))&mask,e
  while((e=slot[h])>=0&&!(near(X[e*3],x)&&near(X[e*3+1],y)&&near(X[e*3+2],z)))h=h+1&mask
  if(e<0){e=slot[h]=m++;X[e*3]=x;X[e*3+1]=y;X[e*3+2]=z}id[i]=e}
 const up=new Int32Array(m);for(let i=0;i<m;i++)up[i]=i
 const top=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a},at=k=>id[I?I[k]:k]
 for(let i=0;i<N;i++){const a=top(at(i*3));up[top(at(i*3+1))]=a;up[top(at(i*3+2))]=a}
 const box=new Float32Array(m*6);for(let i=0;i<m;i++){box[i*6]=box[i*6+1]=box[i*6+2]=1e9;box[i*6+3]=box[i*6+4]=box[i*6+5]=-1e9}
 for(let i=0;i<m;i++){const r=top(i)*6;for(let k=0;k<3;k++){const q=X[i*3+k];if(q<box[r+k])box[r+k]=q;if(q>box[r+k+3])box[r+k+3]=q}}
 const out=[];for(let i=0;i<N;i++){const r=top(at(i*3))*6;if(Math.hypot(box[r+3]-box[r],box[r+4]-box[r+1],box[r+5]-box[r+2])>1.2)out.push(at(i*3),at(i*3+1),at(i*3+2))}
 const s=new T.BufferGeometry();s.setAttribute('position',new T.BufferAttribute(X.slice(0,m*3),3));s.setIndex(new T.BufferAttribute(m<65536?new Uint16Array(out):new Uint32Array(out),1));s.computeBoundingSphere();return s
}
export class Pipeline{
 constructor(renderer){
  this.r=renderer;this.tier=2;this.frame=0;this.cut=true;this.time=0
  this.prevVP=new T.Matrix4();this.vp=new T.Matrix4();this.inv=new T.Matrix4();this.jitter=new T.Vector2()
  this.focus=0;this.blurScale=1
  const C=this.common={uP:{value:new T.Vector4()},uCam:{value:new T.Vector4()},uRes:{value:new T.Vector2()},gFrame:G.gFrame}
  const make=(code,u={},defines={})=>{const m=pass(head+code,{...C,...u});m.defines=defines;return m}
  this.make=make
  // Exposure has to exist before the first lamp is drawn.
  this.expo=[0,1].map(()=>half(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));for(const e of this.expo){renderer.setRenderTarget(e);renderer.setClearColor(0x333333,1);renderer.clear()}renderer.setRenderTarget(null)
  G.gExpo.value=this.expo[0].texture
  this.white=half(1,1);renderer.setRenderTarget(this.white);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.setRenderTarget(null)
  // ---- shadows
  this.caster=new T.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){}',colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.6,polygonOffsetUnits:2})
  this.lamps=[0,1,2].map(()=>{const c=new T.OrthographicCamera(-1,1,1,-1,1,2);c.layers.set(3);c.matrixAutoUpdate=false;c.userData={at:new T.Vector3(1e9,0,0),age:99};return c})
  // ---- occlusion and contact shadow, at half size
  this.ao=make(`uniform sampler2D tD;uniform sampler2D tN;uniform vec3 uL;uniform vec4 uR;out vec4 O;
  float z(vec2 u){return lin(textureLod(tD,u,0.).r);}
  void main(){float d=textureLod(tD,vUv,0.).r;float Z=lin(d);if(d>=.99999){O=vec4(1.,1.,Z,1.);return;}
   vec3 p=at(vUv,Z),n=unoct(textureLod(tN,vUv,0.).xy),V=normalize(-p);float jit=gIgn(gl_FragCoord.xy+5.588238*gFrame),jt2=fract(jit*7.13+gFrame*.618);
   float occ=1.;
   #if SLICES>0
   float R=clamp(Z*.11,.28,7.),px=min(R*uP.y*.5/Z,.16);float sum=0.;
   for(int s=0;s<SLICES;s++){float phi=(float(s)+jit)*3.14159265/float(SLICES);vec2 dir=vec2(cos(phi),sin(phi));
    vec3 D=vec3(dir,0.),oD=D-dot(D,V)*V,ax=cross(oD,V);float al=length(ax);ax/=max(al,1e-4);vec3 pn=n-ax*dot(n,ax);float pl=length(pn);float sg=sign(dot(oD,pn)),cn=clamp(dot(pn,V)/max(pl,1e-4),-1.,1.),N_=sg*acos(cn);
    for(int k=0;k<2;k++){float side=k==0?-1.:1.,hc=cos(N_+side*1.5707963);
     for(int i=0;i<4;i++){float t=(float(i)+jt2)/4.;t=t*t+.012;vec2 u=vUv+side*dir*t*px*vec2(uP.x/uP.y,1.);float zz=z(u);vec3 q=at(u,zz)-p;float l=length(q);float w=clamp(1.-l*l/(R*R),0.,1.);float c=dot(q/max(l,1e-4),V);hc=max(hc,mix(-1.,c,w));}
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
  this.aoSoft=make(`uniform sampler2D tA;uniform vec2 uE;out vec4 O;void main(){vec4 c=textureLod(tA,vUv,0.);vec2 s=c.xy*2.;float w=2.;
   for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec4 q=textureLod(tA,vUv+(vec2(i,j)-.0)*uE,0.);float k=exp(-abs(q.z-c.z)/(c.z*.02+.02)*3.);s+=q.xy*k;w+=k;}O=vec4(s/w,c.z,1.);}`,{tA:{value:null},uE:{value:new T.Vector2()}})
  // ---- half-size copy of the picture, with mips for blurred reflections
  this.copy=make(`uniform sampler2D tC;out vec4 O;void main(){vec3 c=min(textureLod(tC,vUv,0.).rgb,vec3(60.));O=vec4(c,1.);}`,{tC:{value:null}})
  // ---- screen-space reflections
  this.ssr=make(`uniform sampler2D tD;uniform sampler2D tN;uniform sampler2D tC;out vec4 O;
  float z(vec2 u){return lin(textureLod(tD,u,0.).r);}
  void main(){O=vec4(0.);float d=textureLod(tD,vUv,0.).r;if(d>=.99999)return;vec4 g=textureLod(tN,vUv,0.);if(g.z>.58)return;float Z=lin(d);if(Z>900.)return;
   vec3 p=at(vUv,Z),n=unoct(g.xy),V=normalize(p);float a=g.z*g.z,r1=gIgn(gl_FragCoord.xy+5.588238*gFrame),r2=fract(r1*9.7+gFrame*.618);
   float ct=sqrt((1.-r2*.7)/(1.+(a*a-1.)*r2*.7)),st=sqrt(max(0.,1.-ct*ct));vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);vec3 h=normalize(t*cos(6.2831853*r1)*st+b*sin(6.2831853*r1)*st+n*ct);
   vec3 R=reflect(V,h);if(dot(R,n)<0.)R=reflect(V,n);
   float far=min(Z*2.2+40.,520.);if(R.z>0.)far=min(far,(Z-uCam.x*1.5)/R.z);vec3 e=p+R*far;p+=n*Z*.0025;
   vec2 u0=vUv,u1=to(e);vec2 dl=u1-u0;float cut=1.;vec2 lim=mix((vec2(0.)-u0),(vec2(1.)-u0),step(vec2(0.),dl))/dl;cut=min(1.,min(lim.x,lim.y));
   float i0=1./Z,i1=1./-e.z,prev=0.,hit=-1.;
   for(int i=0;i<STEPS;i++){float s=(float(i)+.35+r1*.9)/float(STEPS);s=s*mix(s,1.,.35)*cut;vec2 u=u0+dl*s;float rz=1./mix(i0,i1,s),sz=z(u),gap=rz-sz;
    if(gap>0.&&gap<max(.35,rz*.05+abs(rz-1./mix(i0,i1,prev))*1.3)){float lo=prev,hi=s;for(int k=0;k<5;k++){float m=(lo+hi)*.5;if(1./mix(i0,i1,m)>z(u0+dl*m))hi=m;else lo=m;}hit=hi;break;}prev=s;}
   if(hit<0.)return;vec2 u=u0+dl*hit;float sd=textureLod(tD,u,0.).r;if(sd>=.99999)return;vec3 hn=unoct(textureLod(tN,u,0.).xy);
   vec2 q=smoothstep(vec2(0.),vec2(.1),u)*smoothstep(vec2(0.),vec2(.1),1.-u);float k=q.x*q.y*(1.-smoothstep(.7,1.,hit))*smoothstep(-.02,.08,-dot(hn,R)+.06);
   O=vec4(textureLod(tC,u,min(5.,g.z*9.)).rgb,k);}`,{tD:{value:null},tN:{value:null},tC:{value:null}},{STEPS:12})
  this.ssrSoft=make(`uniform sampler2D tA;uniform sampler2D tN;uniform vec2 uE;out vec4 O;void main(){vec4 s=vec4(0.);float w=0.,rough=textureLod(tN,vUv,0.).z,sp=1.+rough*3.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec4 q=textureLod(tA,vUv+vec2(i,j)*uE*sp,0.);float k=(i==0&&j==0)?2.:1.;s+=vec4(q.rgb*q.a,q.a)*k/(1.+max(q.r,max(q.g,q.b))*.1);w+=k/(1.+max(q.r,max(q.g,q.b))*.1);}O=s.a>0.?vec4(s.rgb/s.a,s.a/w):vec4(0.);}`,{tA:{value:null},tN:{value:null},uE:{value:new T.Vector2()}})
  // ---- light shafts: how much of the sunlit haze along each ray lies in shadow
  this.shaft=make(`${shadowGLSL}uniform sampler2D tD;uniform mat4 uCW;uniform vec4 gFog;uniform vec3 uEye;out vec4 O;
  void main(){float d=textureLod(tD,vUv,0.).r;float Z=min(lin(d),420.);vec3 v=(uCW*vec4(at(vUv,Z),1.)).xyz-uEye;float L=length(v);v/=L;L=min(L,420.);float j=gIgn(gl_FragCoord.xy+5.588238*gFrame),s=0.,T=1.,last=0.;
   for(int i=0;i<STEPS;i++){float t=(float(i)+j)/float(STEPS);t=t*t*L;float h=(t-last);last=t;vec3 p=uEye+v*t;float de=gFog.x*exp(-gFog.y*(p.y-gFog.z))*h*smoothstep(0.,80.,t)*1.35;T*=exp(-de);float vis=1.;vec3 c=(gSM[1]*vec4(p,1.)).xyz;if(gIn(c))vis=gTap(vec2((c.x+1.)/3.,c.y),c.z);else{c=(gSM[2]*vec4(p,1.)).xyz;if(gIn(c))vis=gTap(vec2((c.x+2.)/3.,c.y),c.z);}s+=T*de*(1.-vis);}
   O=vec4(s,min(lin(d),420.),0.,1.);}`,{tD:{value:null},uCW:{value:new T.Matrix4()},uEye:{value:new T.Vector3()},gFog:G.gFog,gShadow:G.gShadow,gSM:G.gSM,gTexel:G.gTexel},{STEPS:8})
  // ---- temporal resolve
  this.taa=make(`uniform sampler2D tC;uniform sampler2D tV;uniform sampler2D tN;uniform sampler2D tD;uniform sampler2D tH;uniform sampler2D tS;uniform vec2 uIn;uniform vec2 uJit;uniform float uReset;uniform mat4 uCW;uniform vec3 uEye;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform float uShaft;uniform vec2 uE;uniform sampler2D tX;out vec4 O;
  vec3 yc(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}vec3 rgb(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
  float ex;vec3 squash(vec3 c){c*=ex;return c/(1.+max(c.r,max(c.g,c.b)));}vec3 back(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)))/ex;}
  vec3 past(vec2 u){vec2 s=u*uRes,c=floor(s-.5)+.5,f=s-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)/uRes,b=(c+2.)/uRes,m=(c+o)/uRes;
   vec4 r=vec4(textureLod(tH,vec2(m.x,a.y),0.).rgb,1.)*(w.x*w0.y)+vec4(textureLod(tH,vec2(a.x,m.y),0.).rgb,1.)*(w0.x*w.y)+vec4(textureLod(tH,m,0.).rgb,1.)*(w.x*w.y)+vec4(textureLod(tH,vec2(b.x,m.y),0.).rgb,1.)*(w3.x*w.y)+vec4(textureLod(tH,vec2(m.x,b.y),0.).rgb,1.)*(w.x*w3.y);return max(r.rgb/r.a,vec3(0.));}
  // Haze that lies in shadow gives back no sunlight: this is what draws the shafts.
  vec3 dark(){if(uShaft<.5)return vec3(0.);float Z=min(lin(textureLod(tD,vUv,0.).r),420.),s=0.,w=0.;for(int i=0;i<4;i++){vec4 q=textureLod(tS,vUv+(vec2(i&1,i>>1)*2.-1.)*uE,0.);float k=1./(.02+abs(q.g-Z)/Z);s+=q.r*k;w+=k;}
   vec3 d=normalize((uCW*vec4(at(vUv,1.),1.)).xyz-uEye);float g=gScat.y,ph=(1.-g*g)/pow(1.+g*g-2.*g*dot(d,gSun),1.5)*.0796;return gSunC*ph*gScat.x*s/w;}
  void main(){ex=max(1e-4,textureLod(tX,vec2(.5),0.).r);vec3 off=dark();vec2 in_=vUv*uIn+uJit*uIn*.5,c0=floor(in_)+.5;vec3 m1=vec3(0.),m2=vec3(0.),sum=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float ws=0.,best=2.,near=0.;vec2 bu=vUv;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=c0+vec2(i,j),u=q/uIn;vec3 s=yc(squash(max(textureLod(tC,u,0.).rgb-off,vec3(0.))));float d=textureLod(tD,u,0.).r;if(d<best){best=d;bu=u;}vec2 e=q-in_;float w=exp(-dot(e,e)*2.29);sum+=s*w;ws+=w;near=max(near,w);m1+=s;m2+=s*s;lo=min(lo,s);hi=max(hi,s);}
   vec3 cur=sum/ws;m1/=9.;m2/=9.;vec3 sd=sqrt(max(vec3(0.),m2-m1*m1));vec2 vel=textureLod(tV,bu,0.).xy;vec2 hu=vUv-vel;
   // Pictures that change by themselves, such as the instruments, must not trail their old figures.
   vec4 kind=textureLod(tN,vUv,0.);float live=step(1.98,kind.z+kind.w);
   vec3 res=cur;float px=length(vel*uRes);
   if(uReset<.5&&all(greaterThan(hu,vec2(0.)))&&all(lessThan(hu,vec2(1.)))){vec3 h=yc(squash(past(hu)));float g=mix(1.35,.85,clamp(px*.08,0.,1.))*mix(1.,.55,live);vec3 a=max(lo,m1-sd*g),b=min(hi,m1+sd*g),ce=(a+b)*.5,ext=(b-a)*.5+1e-4,dv=(h-ce)/ext;float mx=max(abs(dv.x),max(abs(dv.y),abs(dv.z)));vec3 hc=mx>1.?ce+(h-ce)/mx:h;
    float k=mix(.055,.13,clamp(px*.05,0.,1.))*mix(.45,1.35,near);k=clamp(k+clamp(mx-1.,0.,1.)*.05+live*clamp(mx-1.,0.,1.)*.45,.03,.6);res=mix(hc,cur,k);}
   O=vec4(back(clamp(rgb(res),0.,.9995)),1.);}`,{tC:{value:null},tV:{value:null},tN:{value:null},tD:{value:null},tH:{value:null},tS:{value:null},tX:{value:null},uIn:{value:new T.Vector2()},uJit:{value:this.jitter},uReset:{value:1},uCW:{value:new T.Matrix4()},uEye:{value:new T.Vector3()},gSun:G.gSun,gSunC:G.gSunC,gScat:G.gScat,uShaft:{value:0},uE:{value:new T.Vector2()}})
  // ---- depth of field, for close-ups and set pieces
  this.dof=make(`uniform sampler2D tC;uniform sampler2D tD;uniform vec4 uF;out vec4 O;float coc(vec2 u){float z=lin(textureLod(tD,u,0.).r);return clamp((z-uF.x)/z*uF.y,-uF.z,uF.z);}
  void main(){float c=coc(vUv);c=sign(c)*max(0.,abs(c)-.0009);vec3 s=textureLod(tC,vUv,0.).rgb;float w=1.;float j=gIgn(gl_FragCoord.xy+5.588238*gFrame)*6.2831853;float R=uF.z;vec2 k=vec2(uRes.y/uRes.x,1.);
   for(int i=0;i<22;i++){float r=sqrt((float(i)+.5)/22.)*R,a=float(i)*2.39996+j;vec2 u=vUv+vec2(cos(a),sin(a))*r*k;float q=coc(u);float reach=q>c?min(abs(q),max(abs(c),1e-5)*1.6):abs(q);float g=smoothstep(r-.0012,r+.0004,reach);s+=min(textureLod(tC,u,0.).rgb,vec3(80.))*g;w+=g;}O=vec4(s/w,1.);}`,{tC:{value:null},tD:{value:null},uF:{value:new T.Vector4()}})
  // ---- motion blur: longest motion per tile, then a gather along it
  this.tile=make(`uniform sampler2D tV;uniform vec2 uE;uniform vec3 uM;out vec4 O;void main(){vec2 b=vec2(0.);float m=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 v=textureLod(tV,vUv+(vec2(i,j)-1.5)*uE,0.).xy*uM.z;float l=dot(v,v);if(l>m){m=l;b=v;}}float l=sqrt(m);if(l>uM.x)b*=uM.x/l;O=vec4(b,0.,1.);}`,{tV:{value:null},uE:{value:new T.Vector2()},uM:{value:new T.Vector3(.03,0,1)}})
  this.blur=make(`uniform sampler2D tC;uniform sampler2D tV;uniform sampler2D tT;uniform sampler2D tD;uniform vec2 uE;uniform vec3 uM;out vec4 O;
  void main(){vec4 c=textureLod(tC,vUv,0.);float j=gIgn(gl_FragCoord.xy+3.7*gFrame);vec2 t=vec2(0.);for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){vec2 v=textureLod(tT,vUv+vec2(i,k)*uE,0.).xy;if(dot(v,v)>dot(t,t))t=v;}
   float L=length(t*uRes);if(L<1.2){O=c;return;}vec2 own=textureLod(tV,vUv,0.).xy*uM.z;float ol=length(own);if(ol>uM.x)own*=uM.x/ol;ol=length(own*uRes);float z=lin(textureLod(tD,vUv,0.).r);vec3 s=c.rgb;float w=1.;
   for(int i=0;i<TAPS;i++){float k=(float(i)+j)/float(TAPS)-.5;vec2 u=vUv+t*k;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))continue;float q=lin(textureLod(tD,u,0.).r);vec2 v=textureLod(tV,u,0.).xy*uM.z;float vl=min(length(v),uM.x)*uRes.x,d=abs(k)*L;
    float front=clamp(1.-(q-z)/(.04*z+.05),0.,1.),behind=clamp(1.-(z-q)/(.04*z+.05),0.,1.);float g=front*smoothstep(d*2.+1.,d*1.4,vl*1.)*0.+front*clamp(1.+(vl*.5-d)*.5,0.,1.)+behind*clamp(1.+(ol*.5-d)*.5,0.,1.);g=min(g,1.);s+=textureLod(tC,u,0.).rgb*g;w+=g;}O=vec4(s/w,1.);}`,{tC:{value:null},tV:{value:null},tT:{value:null},tD:{value:null},uE:{value:new T.Vector2()},uM:this.tile.uniforms.uM},{TAPS:6})
  // ---- bloom
  this.down=make(`uniform sampler2D tC;uniform vec2 uE;uniform float uFirst;uniform sampler2D tX;out vec4 O;vec3 s(vec2 o){return textureLod(tC,vUv+o*uE,0.).rgb;}
  vec3 k(vec3 a,vec3 b,vec3 c,vec3 d){if(uFirst<.5)return (a+b+c+d)*.25;float e=textureLod(tX,vec2(.5),0.).r;vec4 w=1./(1.+e*vec4(luma(a),luma(b),luma(c),luma(d)));return (a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.));}
  void main(){vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),l=s(vec2(1,1)),m=s(vec2(-1,-1)),n=s(vec2(1,-1));
   O=vec4(min(k(j,l,m,n)*.5+(k(a,b,d,e)+k(b,c,e,f)+k(d,e,g,h)+k(e,f,h,i))*.125,vec3(400.)),1.);}`,{tC:{value:null},uE:{value:new T.Vector2()},uFirst:{value:0},tX:{value:null}})
  this.upm=make(`uniform sampler2D tC;uniform sampler2D tB;uniform vec2 uE;uniform float uK;out vec4 O;vec3 s(vec2 o){return textureLod(tC,vUv+o*uE,0.).rgb;}
  void main(){vec3 c=s(vec2(0))*4.+(s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1)))*2.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));O=vec4(mix(textureLod(tB,vUv,0.).rgb,c/16.,uK),1.);}`,{tC:{value:null},tB:{value:null},uE:{value:new T.Vector2()},uK:{value:.6}})
  // ---- the eye adapts
  this.meter=make(`uniform sampler2D tC;uniform sampler2D tO;uniform vec4 uA;out vec4 O;void main(){float s=0.,w=0.;for(int i=0;i<12;i++)for(int j=0;j<8;j++){vec2 u=(vec2(i,j)+.5)/vec2(12.,8.);float k=.35+exp(-dot((u-.5)*vec2(1.5,2.),(u-.5)*vec2(1.5,2.))*3.);s+=log2(max(1e-3,luma(textureLod(tC,u,0.).rgb)))*k;w+=k;}
   float want=clamp(uA.x/exp2(s/w),uA.y,uA.z),old=textureLod(tO,vec2(.5),0.).r;O=vec4(exp2(mix(log2(max(old,1e-4)),log2(want),uA.w)),0.,0.,1.);}`,{tC:{value:null},tO:{value:null},uA:{value:new T.Vector4(.16,.05,2,1)}})
  // ---- film: lens, tone curve, grading, grain
  this.film=make(`uniform sampler2D tC;uniform sampler2D tB;uniform sampler2D tX;uniform sampler2D tL;uniform vec4 uLook;uniform vec3 uTint;uniform vec3 uLift;uniform vec4 uLens;uniform float uSharp;uniform vec4 uFlare;out vec4 O;
  vec3 raw(vec2 u){return textureLod(tC,u,0.).rgb;}
  // ACES filmic curve, fitted by Stephen Hill: long shoulder, highlights lose their colour gently.
  vec3 aces(vec3 c){c=vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.07600,.90834,.01566)),dot(c,vec3(.02840,.13383,.83777)));vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;c=a/b;
   return clamp(vec3(dot(c,vec3(1.60475,-.53108,-.07367)),dot(c,vec3(-.10208,1.10813,-.00605)),dot(c,vec3(-.00327,-.07276,1.07602))),0.,1.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 e=1./uRes,q=vUv-.5;float r2=dot(q,q);vec3 c;float ex=textureLod(tX,vec2(.5),0.).r;
   vec2 ca=q*r2*uLens.y;c=uLens.y>0.?vec3(raw(vUv+ca).r,raw(vUv).g,raw(vUv-ca).b):raw(vUv);
   vec3 n=raw(vUv+vec2(0,-e.y)),s=raw(vUv+vec2(0,e.y)),w=raw(vUv+vec2(-e.x,0)),x=raw(vUv+vec2(e.x,0));float k=1./(1.+luma(c)*ex);
   float lc=luma(c)*ex/(1.+luma(c)*ex),la=luma(n)*ex/(1.+luma(n)*ex),lb=luma(s)*ex/(1.+luma(s)*ex),ld=luma(w)*ex/(1.+luma(w)*ex),le=luma(x)*ex/(1.+luma(x)*ex);float mn=min(lc,min(min(la,lb),min(ld,le))),mx=max(lc,max(max(la,lb),max(ld,le)));
   float amp=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.)),wt=-amp*uSharp*.2,ls=(lc+(la+lb+ld+le)*wt)/(1.+4.*wt);ls=clamp(ls,mn,mx);c*=mix(1.,(ls/(1.-min(ls,.998)))/max(1e-5,lc/(1.-min(lc,.998))),step(1e-5,lc));
   vec3 b=textureLod(tB,vUv,0.).rgb;c=mix(c,b,uLens.x);
   // Dodge and burn: wide bright areas are held back and wide dark ones opened up a little, so
   // that the sky keeps its clouds while a machine in the shade keeps its colour.
   float wide=luma(textureLod(tL,vUv,0.).rgb)*ex;c*=pow(clamp(wide/.2,.12,12.),-uLook.w);
   if(uFlare.z>0.){vec3 f=vec3(0.);for(int i=0;i<3;i++){vec2 g=.5-q*(.55+float(i)*.45);float m=smoothstep(.62,.1,length(g-.5));f+=max(textureLod(tB,g,0.).rgb-2.4/ex,vec3(0.))*m*vec3(1.-.25*float(i),.8,.55+.22*float(i));}c+=f*uFlare.z;}
   c*=ex*uTint*mix(1.,1.-smoothstep(.12,.72,r2*uLens.z)*.75,step(.001,uLens.z));
   c=aces(c*1.65);c=pow(max(c,0.),vec3(1./2.2));
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uLook.x);c=clamp((c-.5)*uLook.y+.5+uLift*(1.-l),0.,1.);c=mix(c,c*c*(3.-2.*c),uLook.z);
   float g=hash(gl_FragCoord.xy+fract(gFrame*.137)*91.7)-.5;c+=g*(uLens.w*(1.-l*.6)+1./255.);O=vec4(c,1.);}`,{tC:{value:null},tB:{value:null},tX:{value:null},tL:{value:null},uLook:{value:new T.Vector4(1.04,1.06,.12,0)},uTint:{value:new T.Vector3(1,1,1)},uLift:{value:new T.Vector3()},uLens:{value:new T.Vector4(.05,.0,1.15,.012)},uSharp:{value:.4},uFlare:{value:new T.Vector4()}})
  this.setTier(2)
 }
 setTier(n){
  const q=TIERS[n];if(this.tier===n&&this.set===q)return
  this.tier=n;this.set=q
  const def=(m,k,x)=>{if(m.defines[k]!==x){m.defines[k]=x;m.needsUpdate=true}}
  def(this.ao,'SLICES',q.ao);def(this.ao,'CONTACT',q.contact);def(this.ssr,'STEPS',Math.max(1,q.ssr));def(this.shaft,'STEPS',Math.max(1,q.shaft));def(this.blur,'TAPS',Math.max(1,q.blur))
  this.w=0
 }
 // The inner size may change at any moment to hold the frame rate. What was already gathered at
 // the output size is kept, so such a step does not show.
 resize(W,H,scale=1){
  const q=this.set,w=Math.max(64,Math.round(W*q.scale*scale)),h=Math.max(64,Math.round(H*q.scale*scale)),near=T.NearestFilter,crisp={minFilter:near,magFilter:near}
  G.gScreen.value.x=Math.min(0,Math.log2(w/W)-.35)
  if(this.W!==W||this.H!==H||this.levels!==q.bloom){
   for(const k of ['hist','bl','bu'])for(const t of this[k]||[])t.dispose()
   this.tmp?.dispose();this.tmp2?.dispose();this.tmp2=null
   this.hist=[half(W,H),half(W,H)];this.tmp=half(W,H);this.bl=[];this.bu=[];this.levels=q.bloom;this.cut=true
   let x=W,y=H;for(let i=0;i<q.bloom;i++){x=Math.max(2,x+1>>1);y=Math.max(2,y+1>>1);this.bl.push(half(x,y));if(i<q.bloom-1)this.bu.push(half(x,y))}
  }
  if(this.shadow?.height!==q.shadow){
   this.shadow?.depthTexture.dispose();this.shadow?.dispose();const S=q.shadow
   this.shadow=new T.WebGLRenderTarget(S*3,S,{depthBuffer:true,format:T.RedFormat,...crisp});const d=this.shadow.depthTexture=new T.DepthTexture(S*3,S,T.UnsignedIntType);d.minFilter=d.magFilter=near
   G.gShadow.value=d;for(const c of this.lamps)c.userData.age=99
  }
  if(this.w===w&&this.h===h&&this.inner===q){this.W=W;this.H=H;return}
  for(const k of ['main','aoA','aoB','halfC','ssrA','ssrB','shaftA','tileA','tileB'])if(this[k]){this[k].depthTexture?.dispose();this[k].dispose();this[k]=null}
  Object.assign(this,{W,H,w,h,inner:q,fresh:true})
  const main=this.main=new T.WebGLRenderTarget(w,h,{count:3,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
  const [,n,m]=main.textures;n.type=T.UnsignedByteType;n.minFilter=n.magFilter=near;m.format=T.RGFormat;m.minFilter=m.magFilter=near
  main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);main.depthTexture.minFilter=main.depthTexture.magFilter=near
  const a=w+1>>1,b=h+1>>1;this.small=[a,b]
  if(q.ao||q.contact){this.aoA=half(a,b,crisp);this.aoB=half(a,b,crisp)}
  if(q.ssr){this.halfC=half(a,b,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.ssrA=half(a,b);this.ssrB=half(a,b)}
  if(q.shaft)this.shaftA=half(w+3>>2,h+3>>2,crisp)
  if(q.blur){this.tileA=half(w+3>>2,h+3>>2,crisp);this.tileB=half(w+15>>4,h+15>>4,crisp)}
  G.gHist.value=this.white.texture;G.gRefl.value=this.white.texture
 }
 // Fit the three boxes of light round the view and draw whatever stands in them.
 shade(scene,cam,sun,span){
  const r=this.r,q=this.set,S=q.shadow,sizes=span,fwd=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),old=scene.overrideMaterial,bg=scene.background
  scene.overrideMaterial=this.caster;scene.background=null;let drew=0
  const kept=this.suits.map(o=>o.geometry),until=performance.now()+(this.ready?2.5:600);this.ready=true
  for(const g of kept)if(!g.userData.solid&&performance.now()<until)g.userData.solid=outline(g)
  for(let i=0;i<3;i++){
   const c=this.lamps[i],u=c.userData,R=sizes[i],mid=cam.position.clone().addScaledVector(fwd,R*(i?.62:.7))
   // The near box moves every frame; the wide ones hold still until the view has left them.
   const wait=i===0?0:i===1?1:5,drift=mid.distanceTo(u.at),lazy=u.R===R&&(u.age<=wait||i>0&&drew>0&&u.age<=wait+i*2)&&drift<R*.06&&u.sun&&u.sun.dot(sun)>.99999
   if(i>=q.cascades){G.gSM.value[i].makeTranslation(9,9,9);continue}
   if(lazy){u.age++;continue}
   u.age=0;u.at.copy(mid);u.R=R;u.sun=sun.clone()
   const up=Math.abs(sun.y)>.98?new T.Vector3(0,0,1):new T.Vector3(0,1,0),z=sun.clone(),x=up.cross(z).normalize(),y=z.clone().cross(x),cell=2*R/S
   // Step in whole texels so that edges do not crawl.
   const a=Math.round(mid.dot(x)/cell)*cell,b=Math.round(mid.dot(y)/cell)*cell,d=mid.dot(z),deep=R+Math.max(R*1.2,260)
   const p=new T.Vector3().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,d+deep)
   Object.assign(c,{left:-R,right:R,top:R,bottom:-R,near:.1,far:deep+R*1.6+60});c.updateProjectionMatrix()
   c.matrixWorld.makeBasis(x,y,z).setPosition(p);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.matrixWorldAutoUpdate=false
   G.gSM.value[i].set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
   this.shadow.viewport.set(S*i,0,S,S);this.shadow.scissor.set(S*i,0,S,S);this.shadow.scissorTest=true
   for(const [k,o] of this.suits.entries()){const g=kept[k],low=g.userData.low;o.geometry=i===0&&g.userData.solid||low;low.boundingSphere||low.computeBoundingSphere();if(i>0&&low.boundingSphere.radius<(i>1?2:.8))o.layers.disable(3);else o.layers.enable(3)}
   // Railings and signs do not show at the scale of the widest box.
   if(i===2)for(const o of this.bits)o.layers.disable(3)
   r.setRenderTarget(this.shadow);r.clear(false,true,false);r.render(scene,c);drew++
   if(i===2)for(const o of this.bits)o.layers.enable(3)
  }
  for(const [k,o] of this.suits.entries())o.geometry=kept[k]
  scene.overrideMaterial=old;scene.background=bg
  G.gTexel.value.set(1/(3*S),1/S,2*sizes[0]/S*1.1,2*sizes[1]/S*1.1)
  return drew
 }
 // Every object is visited once before drawing: new ones are told whether they cast a shadow,
 // moving ones remember where they stood in the last frame.
 visit(scene){
  const f=this.frame,suits=this.suits=[],bits=this.bits=[],go=o=>{
   if(!o.visible)return
   if(o.isMesh){
    const u=o.userData,m=o.material
    if(u.cast===undefined)u.cast=!!m.isMeshStandardMaterial&&!m.defines?.G_CABIN&&u.shadow!==false
    if(u.cast&&!m.transparent&&!(u.scenery&&u.floor)){o.layers.enable(3);if(o.geometry.userData.low)suits.push(o);else{const s=o.geometry.boundingSphere;if(s&&s.radius<5)bits.push(o)}}else o.layers.disable(3)
    if(!u.scenery){
     if(!o.pm){o.pm=o.matrixWorld.clone();o.cm=o.matrixWorld.clone()}
     else if(u.seen===f-1&&!this.cut){o.pm.copy(o.cm);o.cm.copy(o.matrixWorld)}
     else{o.pm.copy(o.matrixWorld);o.cm.copy(o.matrixWorld)}
     u.seen=f
    }
   }
   for(const c of o.children)go(c)
  }
  go(scene)
 }
 render(scene,cam,o){
  const r=this.r,q=this.set,{w,h,W,H}=this,C=this.common;this.frame++;G.gFrame.value=this.frame%64
  scene.updateMatrixWorld();const auto=scene.matrixWorldAutoUpdate;scene.matrixWorldAutoUpdate=false
  cam.updateMatrixWorld();this.visit(scene)
  const P=cam.projectionMatrix,e=P.elements,keep=[e[8],e[9]]
  this.vp.multiplyMatrices(P,cam.matrixWorldInverse);if(this.cut)this.prevVP.copy(this.vp)
  G.gVP.value.copy(this.vp);G.gPVP.value.copy(this.prevVP);G.gTime.value=o.time;const blank=this.cut||this.fresh;G.gOn.value.set(blank||!this.aoA?0:1,o.sunlit===false?0:1,blank||!this.ssrA?0:1,1)
  C.uCam.value.set(cam.near,cam.far,0,0)
  r.autoClear=false;r.info.autoReset=false;r.info.reset()
  if(o.sunlit!==false)this.shade(scene,cam,G.gSun.value,o.span||[34,130,620])
  // Shift the picture by part of a pixel, a different part each frame.
  const n=this.frame%16+1;this.jitter.set((halton(n,2)-.5)*2/w,(halton(n,3)-.5)*2/h);e[8]-=this.jitter.x;e[9]-=this.jitter.y
  C.uP.value.set(e[0],e[5],e[8],e[9]);C.uRes.value.set(w,h)
  if(o.sky){this.inv.multiplyMatrices(P,cam.matrixWorldInverse).invert();o.sky.uni.gVPI.value.copy(this.inv);o.sky.uni.uRes.value.set(w,h);o.sky.uni.uJit.value.copy(this.jitter)}
  r.setRenderTarget(this.main);r.setClearColor(o.back||0x000000,1);r.clear(true,true,false);r.render(scene,cam)
  const [col,nor,vel]=this.main.textures,dep=this.main.depthTexture
  if(this.aoA){const u=this.ao.uniforms;C.uRes.value.set(...this.small);u.tD.value=dep;u.tN.value=nor;u.uL.value.copy(G.gSun.value).transformDirection(cam.matrixWorldInverse);run(this.ao,this.aoA);this.aoSoft.uniforms.tA.value=this.aoA.texture;this.aoSoft.uniforms.uE.value.set(1/this.small[0],1/this.small[1]);run(this.aoSoft,this.aoB);G.gHist.value=this.aoB.texture}
  if(this.ssrA){this.copy.uniforms.tC.value=col;run(this.copy,this.halfC);const u=this.ssr.uniforms;u.tD.value=dep;u.tN.value=nor;u.tC.value=this.halfC.texture;run(this.ssr,this.ssrA);const s=this.ssrSoft.uniforms;s.tA.value=this.ssrA.texture;s.tN.value=nor;s.uE.value.set(1/this.small[0],1/this.small[1]);run(this.ssrSoft,this.ssrB);G.gRefl.value=this.ssrB.texture}
  if(this.shaftA&&o.sunlit!==false&&G.gMurk.value.w<=0){
   const u=this.shaft.uniforms;u.tD.value=dep;u.uCW.value.copy(cam.matrixWorld);u.uEye.value.copy(cam.position);run(this.shaft,this.shaftA)
   const a=this.taa.uniforms;a.tS.value=this.shaftA.texture;a.uE.value.set(.5/this.shaftA.width,.5/this.shaftA.height);a.uCW.value.copy(cam.matrixWorld);a.uEye.value.copy(cam.position);a.uShaft.value=1
  }else this.taa.uniforms.uShaft.value=0
  C.uRes.value.set(W,H)
  const [now,was]=this.hist,t=this.taa.uniforms;Object.assign(t.tC,{value:col});t.tV.value=vel;t.tN.value=nor;t.tD.value=dep;t.tH.value=was.texture;t.tX.value=G.gExpo.value;t.uIn.value.set(w,h);t.uReset.value=this.cut?1:0;run(this.taa,now)
  this.hist.reverse();let pic=now
  if(o.focus>0){const u=this.dof.uniforms;u.tC.value=pic.texture;u.tD.value=dep;u.uF.value.set(o.focus,o.aperture||.02,o.maxBlur||.012,0);run(this.dof,this.tmp);pic=this.tmp;this.tmp2??=half(W,H)}
  if(q.blur&&o.motion>0&&!this.cut){
   const a=this.tile.uniforms,b=this.blur.uniforms;a.uM.value.set(.035,0,o.motion*clampDt(o.dt));a.tV.value=vel;a.uE.value.set(1/w,1/h);run(this.tile,this.tileA);const z=a.uM.value.z;a.uM.value.z=1;a.tV.value=this.tileA.texture;a.uE.value.set(1/this.tileA.width,1/this.tileA.height);run(this.tile,this.tileB);a.uM.value.z=z
   const out=pic===this.tmp?this.second(W,H):this.tmp;b.tC.value=pic.texture;b.tV.value=vel;b.tT.value=this.tileB.texture;b.tD.value=dep;b.uE.value.set(1/this.tileB.width,1/this.tileB.height);run(this.blur,out);pic=out
  }
  // Bloom goes down through half sizes and back up again.
  const d=this.down.uniforms;let src=pic,sx=W,sy=H;d.tX.value=G.gExpo.value
  for(const [i,b] of this.bl.entries()){d.tC.value=src.texture;d.uE.value.set(1/sx,1/sy);d.uFirst.value=i?0:1;run(this.down,b);src=b;sx=b.width;sy=b.height}
  const m=this.meter.uniforms;m.tC.value=this.bl[Math.min(3,this.bl.length-1)].texture;m.tO.value=this.expo[0].texture;m.uA.value.set(o.key||.17,o.expoMin||.09,o.expoMax||.62,this.cut||this.frame<4?1:1-Math.exp(-Math.min(.1,o.dt||.016)*1.9));run(this.meter,this.expo[1]);this.expo.reverse();G.gExpo.value=this.expo[0].texture
  const u=this.upm.uniforms;for(let i=this.bl.length-2;i>=0;i--){const low=i===this.bl.length-2?this.bl[i+1]:this.bu[i+1];u.tC.value=low.texture;u.tB.value=this.bl[i].texture;u.uE.value.set(1/low.width,1/low.height);run(this.upm,this.bu[i])}
  const f=this.film.uniforms,g=o.grade||{};f.tC.value=pic.texture;f.tB.value=this.bu[0].texture;f.tL.value=this.bu[Math.min(3,this.bu.length-1)].texture;f.tX.value=G.gExpo.value;f.uTint.value.set(...(g.tint||[1,1,1]));f.uLift.value.set(...(g.lift||[0,0,0]));f.uLook.value.set(g.sat||1,g.contrast||1.05,g.curve??.15,o.local??.26);f.uLens.value.set(o.bloom??.055,this.tier>1?.006:0,o.vignette??1,this.tier?.014:.008);f.uSharp.value=q.sharp;f.uFlare.value.z=o.flare&&this.tier>1?.022:0
  run(this.film,null)
  e[8]=keep[0];e[9]=keep[1];this.prevVP.copy(this.vp);this.cut=this.fresh=false;scene.matrixWorldAutoUpdate=auto;r.setRenderTarget(null)
 }
 second(W,H){if(!this.tmp2||this.tmp2.width!==W||this.tmp2.height!==H){this.tmp2?.dispose();this.tmp2=half(W,H)}return this.tmp2}
}
const clampDt=dt=>Math.min(1.5,(1/60)/Math.max(.004,dt||1/60))
