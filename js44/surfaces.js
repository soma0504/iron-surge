// Finishes for the physically based materials. Heights, roughness and colour are drawn once on
// the graphics card when the game loads, so none of it has to be downloaded.
import {T,gfx} from './parts.js'
import {G} from './gfx.js'
const lib=`
precision highp float;precision highp int;
in vec2 vUv;uniform sampler2D src;uniform float has;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.17));}
float vn(vec2 p,float w){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(mod(i,w)),h21(mod(i+vec2(1,0),w)),f.x),mix(h21(mod(i+vec2(0,1),w)),h21(mod(i+1.,w)),f.x),f.y);}
float fbm(vec2 p,float w,int o){float a=.5,s=0.,t=0.;for(int i=0;i<o;i++){s+=a*vn(p*w+float(i)*3.7*0.,w);t+=a;a*=.5;w*=2.;}return s/t;}
// distance to the nearest and second nearest cell, and a number for the cell
vec3 cells(vec2 p,float w,float j){p*=w;vec2 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y),q=mod(i+c,w),r=c+.5+(h22(q)-.5)*j-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h21(q+3.1);}else if(d<b)b=d;}
 return vec3(sqrt(a),sqrt(b),id);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float lum(vec2 u,float l){return dot(textureLod(src,u,l).rgb,vec3(.3,.59,.11));}
float cracks(vec2 p,float w){vec2 q=p+.035*(vec2(fbm(p,4.,4),fbm(p+.37,4.,4))-.5);vec3 c=cells(q,w,1.);return 1.-ss(0.,.045,c.y-c.x);}
`
// Each entry writes: height (metres of relief are set by "deep"), roughness, tint, colour.
const FIN={
 cement:{deep:1.3,code:`float a=lum(p,0.)-lum(p,5.),b=lum(p,3.)-lum(p,7.);float pit=ss(.33,.0,cells(p,46.,1.).x)*step(.8,cells(p,46.,1.).z);
  h=.5+a*.55*has+b*.3*has+(fbm(p,16.,6)-.5)*.18-pit*.25;r=.80+(fbm(p,8.,5)-.5)*.22-a*.2;t=1.;`},
 panel:{deep:.7,code:`float a=lum(p,0.)-lum(p,4.);h=.5+a*.7*has+(fbm(p,6.,4)-.5)*.16;float w=fbm(p,5.,6);r=.60+(w-.5)*.36+ss(.58,.75,w)*.2;t=1.;`},
 stone:{deep:1.2,code:`float a=lum(p,0.)-lum(p,4.),b=lum(p,2.)-lum(p,6.);h=.5+a*.6*has+b*.5*has+(fbm(p,24.,5)-.5)*.14;r=.82+(fbm(p,8.,5)-.5)*.2-a*.25;t=1.;`},
 road:{deep:.55,code:`vec3 g=cells(p,220.,1.);float s=ss(.62,.1,g.x)*(.55+.45*g.z);float a=lum(p,1.)-lum(p,5.),w=fbm(p,5.,5),k=cracks(p,7.)*ss(.45,.62,fbm(p+.2,4.,4));
  h=.42+s*.16*(.6+.4*w)-k*.8+a*.16*has;r=.74+(1.-s)*.12+(w-.5)*.2-k*.05;t=mix(1.,.55,k)*(.88+.24*s);`},
 facade:{deep:.9,code:`float a=lum(p,0.),b=lum(p,4.),d=a-b;vec3 q=textureLod(src,p,1.5).rgb;float dark=1.-ss(.10,.27,lum(p,1.5)),cold=ss(-.04,.05,q.b-q.r);
  float gl=dark*mix(.55,1.,cold);h=.5+d*.6*(1.-gl*.85)-gl*.16;r=mix(.78-d*.2+(fbm(p,8.,4)-.5)*.16,.07+.1*fbm(p,12.,4),gl);t=1.;`},
 glass:{deep:.5,code:`vec3 q=textureLod(src,p,1.).rgb;float a=lum(p,0.),d=a-lum(p,4.),fr=ss(.42,.62,lum(p,.5))*ss(.12,.02,abs(q.r-q.b));h=.5+d*.4*fr;r=mix(.05+.09*fbm(p,9.,5),.5,fr);t=1.;`},
 steel:{deep:.55,code:`float a=fbm(p,5.,6),s=vn(vec2(p.x*7.,p.y*190.),1024.)*.5+vn(vec2(p.x*160.+3.,p.y*5.),1024.)*.5;float rust=ss(.56,.70,a*.8+fbm(p,34.,4)*.24);
  float seam=max(ss(.006,.0,abs(p.x-.5)),ss(.006,.0,abs(p.y-.5)));float ch=cells(p,24.,1.).x;h=.55+(s-.5)*.10+(a-.5)*.2+rust*.14*(fbm(p,90.,3))-seam*.45;r=.46+(a-.5)*.34+(s-.5)*.14+rust*.34;t=(1.-rust*.17)*(1.-seam*.45)*(.9+.2*a);`},
 soil:{deep:1.25,col:1,code:`vec3 g=cells(p,86.,1.),g2=cells(p+.31,190.,1.);float w=fbm(p,5.,7),w2=fbm(p+.7,9.,5),big=ss(.36,.10,g.x)*step(.80,g.z)*ss(.40,.62,w2),sm=ss(.44,.1,g2.x)*step(.52,g2.z)*ss(.3,.6,w2),f=fbm(p+.4,64.,4);
  h=.35+w*.45+big*.17*(1.-g.x*1.6)+sm*.05+f*.16;r=.93-big*.12-(w-.5)*.1;t=1.;
  c=mix(vec3(.60,.585,.56),vec3(.80,.785,.75),w)*(.8+.4*f);c=mix(c,vec3(.72,.71,.69)*(.7+.5*g.z),big);c=mix(c,vec3(.86,.84,.80)*(.55+.6*g2.z),sm*.7);`},
 snow:{deep:1.2,col:1,code:`float w=fbm(p,3.,6),d=vn(vec2(p.x*9.+w*2.,p.y*26.+w*5.),1024.),f=fbm(p,120.,2);float rip=ss(.35,.9,vn(vec2(p.x*4.+w*1.6,mod(p.y*22.+w*7.,22.)),22.));h=.4+w*.55+rip*.10+f*.05;r=.70+f*.22-w*.12;t=1.;
  c=mix(vec3(.86,.90,.95),vec3(.97,.98,1.),w)*(.95+.08*f);`},
 rock:{deep:2.8,col:1,code:`vec2 q=vec2(p.x,p.y);float bend=fbm(p,3.,4);float st=vn(vec2(p.x*2.+bend,mod(p.y*22.+bend*5.,22.)),22.),fi=vn(vec2(p.x*5.,mod(p.y*88.+bend*20.,88.)),88.);vec3 g=cells(p+vec2(bend*.05,0.),9.,1.);float f=fbm(p,20.,5),k=1.-ss(0.,.05,g.y-g.x);
  h=.2+st*.38+fi*.14+g.x*.28+f*.24-k*.3;r=.86-(f-.5)*.2;t=1.;c=mix(vec3(.50,.49,.48),vec3(.74,.71,.67),st*.6+f*.4)*(1.-k*.45)*(.82+.3*fi);`},
 plate:{deep:.7,code:`float a=lum(p,0.)-lum(p,4.);h=.5+a*.7*has;r=.24+.2*fbm(p,6.,5);t=1.;`},
 enamel:{deep:.05,code:`float g=fbm(p,3.,6),d=ss(.62,.95,fbm(p+.31,5.,6));h=.5;r=.42+(g-.5)*.24+d*.10;t=(.95+.10*g)*(1.-d*.06);`},
 wood:{deep:.45,code:`float w=fbm(p,3.,4),g=vn(vec2(p.x*5.+w*3.,p.y*150.),1024.),k=sin((p.y*17.+w*6.)*6.2832)*.5+.5;h=.5+(g-.5)*.3-k*.12;r=.36+.16*g+.08*w;t=.74+.30*k*(.6+.4*g)+.16*(g-.5);`},
 plank:{deep:.6,code:`float n=floor(p.y*8.),o=h21(vec2(n,3.)),b=floor(p.x*2.+o*2.);float id=h21(vec2(n,mod(b,2.)+7.));vec2 q=vec2(p.x,p.y+id*.37);float w=fbm(q,3.,4),g=vn(vec2(q.x*5.+w*3.,q.y*150.),1024.),k=sin((q.y*17.+w*6.)*6.2832)*.5+.5;
  float s=max(ss(.035,.0,min(fract(p.y*8.),1.-fract(p.y*8.))),ss(.006,.0,min(fract(p.x*2.+o*2.),1.-fract(p.x*2.+o*2.))));h=.5+(g-.5)*.2-s*.5;r=.27+.14*g+s*.3;t=(.70+.26*k*(.6+.4*g)+.26*(id-.5))*(1.-s*.55);`},
 checker:{deep:1.1,code:`vec2 q=p*12.,ce=floor(q),f=fract(q)-.5;float s=mod(ce.x+ce.y,2.)*2.-1.;vec2 e=vec2(f.x+s*f.y,f.y-s*f.x)*.7071;float b=1.-ss(.55,1.,length(vec2(e.x/.40,e.y/.13))),w=fbm(p,6.,5);h=.4+b*.45+(w-.5)*.1;r=.50-b*.16+(w-.5)*.14;t=.80+.24*b+.12*(w-.5);`},
 tile:{deep:.8,code:`vec2 q=p*8.,f=abs(fract(q)-.5);float j=ss(.445,.475,max(f.x,f.y)),i=h21(mod(floor(q),8.));h=.7-j*.5;r=.13+.05*i+j*.6;t=(.90+.14*i)*(1.-j*.22);`},
 leaf:{deep:1.6,code:`float f=vn(vec2(p.x*60.,p.y*9.),1024.),g=fbm(p,14.,4);h=.3+f*.5+g*.3;r=.78-.15*g;t=.62+.7*f*g+.2*g;`},
 cloth:{deep:.9,code:`float w=sin(p.x*804.25)*.5+.5,u=sin(p.y*804.25)*.5+.5;float k=mix(w,u,step(.5,fract(p.x*64.+floor(p.y*128.)*.5)));float f=fbm(p,6.,5);h=.4+k*.25+f*.4;r=.84-.1*f;t=.86+.28*f;`},
 rubber:{deep:.5,code:`float f=fbm(p,40.,4),g=fbm(p,5.,5);h=.5+(f-.5)*.4;r=.56+(g-.5)*.4;t=.9+.2*g;`},
 water:{deep:.8,code:`float s=0.,a=.5,w=5.;for(int i=0;i<6;i++){vec2 q=p*w+vec2(float(i)*.37,float(i)*.61);float n=1.-abs(vn(vec2(q.x,q.y*1.0),w)*2.-1.);s+=a*n*n;a*=.52;w*=2.;}h=s;r=.5;t=1.;`},
 grain:{deep:1.1,code:`vec3 g=cells(p,34.,1.),g2=cells(p+.37,72.,1.);float a=ss(.60,.08,g.x)*step(.25,g.z)*(.4+.6*g.z),b=ss(.6,.1,g2.x)*(.4+.6*g2.z);h=.3+max(a*.62,b*.34)+(fbm(p,60.,3)-.5)*.16;r=.5+(a-.4)*.12;t=.90+.2*max(a,b*.8);`},
 noise:{raw:1,code:`c=vec3(fbm(p,4.,5),fbm(p+.3,6.,6),ss(.0,.5,cells(p,24.,1.).x)*.6+.4*fbm(p,30.,4));t=vn(vec2(p.x*61.,p.y*5.),1024.)*.55+vn(vec2(p.x*23.+7.,p.y*9.),1024.)*.45;`}
}
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene(),quad=new T.Mesh(tri);quad.frustumCulled=false;scene.add(quad)
const vs='out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
let R=null,blank=null
// A phone would first fetch what the target held before; wiping it says that nobody needs that, for free.
const none=new Float32Array(4)
const pour=(mat,target,level=0)=>{quad.material=mat;R.setRenderTarget(target,0,level);if(target&&!target.scissorTest&&target.textures.length===1&&target.texture.type!==T.UnsignedIntType)R.getContext().clearBufferfv(6144,0,none);R.render(scene,cam)}
// The same, and back to where we were.
const run=(mat,target)=>{const old=R.getRenderTarget();pour(mat,target);R.setRenderTarget(old)}
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false})
// How often a slanting floor is read for one point. A phone gathers fewer and smaller points; there four times is enough.
const slant=typeof innerWidth==='number'&&Math.min(innerWidth,innerHeight)<560?4:8
// Draw one finish. Returns the packed map (normal x, y, roughness, tint) and, for ground, a colour map.
export function bake(name,size=1024,picture=null){
 const f=FIN[name],two=f.raw?1:2,first=new T.WebGLRenderTarget(size,size,{count:two,type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearFilter})
 const draw=pass(lib+`
 layout(location=0) out vec4 A;${f.raw?'':'layout(location=1) out vec4 B;'}
 void main(){vec2 p=vUv;float h=.5,r=.7,t=1.;vec3 c=vec3(1.);${f.code}
 ${f.raw?'A=vec4(c,t);':'A=vec4(h,clamp(r,0.,1.),t,1.);B=vec4(c,1.);'}}`,{src:{value:picture||blank},has:{value:picture?1:0}})
 const finish=(anisotropy=slant,color)=>new T.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy,colorSpace:color?T.SRGBColorSpace:T.NoColorSpace})
 // Grime and grit have no direction: reading them eight times on a slanting floor would show nothing more.
 if(f.raw){const o=finish(name==='noise'||name==='grain'?1:slant);run(draw,o);draw.dispose();first.dispose();return {pack:o.texture}}
 run(draw,first)
 const pack=finish(),slope=pass(`precision highp float;in vec2 vUv;uniform sampler2D a;uniform float e,k;out vec4 O;
 float H(vec2 d){return textureLod(a,vUv+d*e,0.).r;}
 void main(){vec4 c=textureLod(a,vUv,0.);float x=(H(vec2(1,-1))+2.*H(vec2(1,0))+H(vec2(1,1))-H(vec2(-1,-1))-2.*H(vec2(-1,0))-H(vec2(-1,1)))*.25,y=(H(vec2(-1,1))+2.*H(vec2(0,1))+H(vec2(1,1))-H(vec2(-1,-1))-2.*H(vec2(0,-1))-H(vec2(1,-1)))*.25;
 float around=(H(vec2(6,0))+H(vec2(-6,0))+H(vec2(0,6))+H(vec2(0,-6)))*.25,dip=clamp(1.-(around-c.r)*1.6,.45,1.12);
 vec3 n=normalize(vec3(-x*k,-y*k,1.));O=vec4(n.xy*.5+.5,c.g*.5,clamp(c.b*dip*.5,0.,1.));}`,{a:{value:first.textures[0]},e:{value:1/size},k:{value:f.deep*size/170}})
 run(slope,pack);let color=null
 if(f.col){color=finish(slant,true);const copy=pass('precision highp float;in vec2 vUv;uniform sampler2D a;out vec4 O;void main(){O=vec4(textureLod(a,vUv,0.).rgb,1.);}',{a:{value:first.textures[1]}});run(copy,color);copy.dispose()}
 draw.dispose();slope.dispose();first.dispose()
 return {pack:pack.texture,color:color?.texture,free(){pack.dispose();color?.dispose()}}
}
const store=new Map()
export function finish(name,picture=null){
 const key=name+(picture?'/'+picture.uuid:'')
 if(!store.has(key)){if(picture){picture.generateMipmaps=true;picture.minFilter=T.LinearMipmapLinearFilter;picture.addEventListener('dispose',function gone(){picture.removeEventListener('dispose',gone);store.get(key)?.free();store.delete(key)})}store.set(key,bake(name,name==='noise'||name==='grain'||name==='cloth'||name==='rubber'||name==='leaf'||name==='enamel'||name==='wood'||name==='checker'||name==='tile'?512:1024,picture))}
 return store.get(key)
}
// The finish each old gloss setting stood for, when nothing better is named.
const rough=s=>Math.min(.95,Math.max(.2,1.02-Math.log2(1+s)*.115))
export function make(color,{specular,shininess=24,map=null,...params},pbr){
 const q={nrm:'steel',scale:.25,...pbr},d={...(q.defines||{})},m=new T.MeshStandardMaterial({color,map,roughness:q.rough??(q.nrm?1:rough(shininess)),metalness:q.metal??.08,...params})
 if(q.nrm){
  const f=finish(q.nrm,q.pic?map:null);m.normalMap=f.pack;m.normalScale.setScalar(q.bump??1)
  if(!q.pic&&f.color&&q.own!==false){m.map=f.color}
  d.G_PACK=(q.tint??.85).toFixed(2)
  if(q.space==='water'){delete d.G_PACK}
  else if(q.space==='world')d.G_WUV=q.scale.toFixed(4)
  else if(q.space==='object')d.G_OUV=q.scale.toFixed(4)
 }
 if(q.env!==undefined)d.G_ENV=q.env.toFixed(3)
 m.defines={...m.defines,...d};m.userData.finish=q.nrm
 return m
}
export function begin(renderer){
 R=renderer;gfx.on=true;gfx.make=make
 blank=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);blank.needsUpdate=true
 G.gNoise.value=finish('noise').pack;G.gGrain.value=finish('grain').pack
}
export {pass,run,pour,tri,vs}
