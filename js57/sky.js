// The three skies are HDR panoramas computed for this game: scattering in the air plus lit
// clouds. They are the backdrop, the source of all ambient light and reflections, and the
// colour of the haze, so nothing in a scene can disagree with the sky above it.
import {T} from './parts.js'
import {G,turnGLSL} from './gfx.js'
import {pass,run} from './surfaces.js'
// Direction and light of each sun as printed by the panorama renderer, with the look of the map.
const deg=Math.PI/180,sun=(el,az,c)=>({dir:new T.Vector3(Math.cos(el*deg)*Math.cos(az*deg),Math.sin(el*deg),Math.cos(el*deg)*Math.sin(az*deg)),color:c})
export const SKIES=[
 {file:'sky-0.webp',...sun(27,-18,[17.5,14.7,11.1]),ground:[.16,.17,.15],fog:[.00078,.013,6],glare:.42,g:.74,weather:[.5,0,0,.30],env:1.6,key:.19,grade:{tint:[1.01,1,.985],lift:[-.002,.001,.004],sat:1.1,contrast:1.1}},
 {file:'sky-1.webp',...sun(19,196,[16.6,12.6,8.2]),ground:[.17,.155,.13],fog:[.00115,.017,8],glare:.42,g:.70,weather:[1,0,0,.2],env:1.8,key:.165,grade:{tint:[1.03,1,.95],lift:[.002,.001,.004],sat:1.04,contrast:1.12}},
 {file:'sky-2.webp',...sun(31,22,[17.9,15.4,12.0]),ground:[.62,.66,.72],fog:[.00095,.011,14],glare:.4,g:.76,weather:[.25,1,0,.24],env:1.25,key:.30,grade:{tint:[.985,1,1.03],lift:[-.001,.001,.006],sat:1.04,contrast:1.1}}
]
// The same three before sunrise: a dark blue sky, the moon where the sun stood, stars in it (index + 3).
const DIM=[.036,.051,.080]
for(const q of SKIES.slice(0,3))SKIES.push({...q,color:q.color.map((c,i)=>c*[.050,.074,.128][i]),dim:DIM,stars:1,glare:q.glare*.8,weather:[0,0,0,q.weather[3]],key:q.key*.92,grade:{tint:[.94,.99,1.08],lift:[-.001,.001,.006],sat:.84,contrast:1.12}})
export const NIGHT=3
export const skyGLSL=`
uniform sampler2D tSky;uniform vec3 uDim;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uGround;uniform vec3 uFlat;
vec3 undo(vec3 l){return l/max(.02,1.-max(l.r,max(l.g,l.b)));}
vec2 skyUv(vec3 d){float e=asin(clamp(d.y,-1.,1.))*57.29578;return vec2(atan(d.z,d.x)*.15915494+.5,pow(clamp((e+4.)/94.,0.,1.),.7142857));}
vec3 skyAt(vec3 d,float lod){vec2 u=skyUv(d);
 // Keep the seam behind the viewer free of a mip line.
 vec2 a=dFdx(u),b=dFdy(u);if(abs(a.x)>.5)a.x-=sign(a.x);if(abs(b.x)>.5)b.x-=sign(b.x);
 return undo(lod<0.?textureGrad(tSky,u,a,b).rgb:textureLod(tSky,u,lod).rgb)*uDim;}
`
const loads=[]
export const loadSky=i=>loads[i]??=new T.TextureLoader().loadAsync(SKIES[i].file)
export class Heavens{
 constructor(renderer,pmrem){
  this.r=renderer;this.pmrem=pmrem;this.index=-1;this.cache=new Map()
  this.uni={tSky:{value:null},uDim:{value:new T.Vector3(1,1,1)},uStars:{value:0},uSun:{value:new T.Vector3()},uSunC:{value:new T.Color()},uGround:{value:new T.Color()},uFlat:{value:new T.Vector3()},gVPI:{value:new T.Matrix4()},uShow:{value:0},gHaze:G.gHaze,gScat:G.gScat,gSunC:G.gSunC,gPVP:G.gPVP,gMurk:G.gMurk}
  const dome=`precision highp float;${skyGLSL}`
  // Backdrop: one triangle at the far plane, coloured by view direction.
  this.mat=new T.ShaderMaterial({glslVersion:T.GLSL3,depthWrite:false,depthFunc:T.LessEqualDepth,uniforms:this.uni,
   vertexShader:'uniform mat4 gVPI;out vec4 vA;void main(){vec4 q=gVPI*vec4(position.xy,1.,1.);vA=q;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:dome+turnGLSL+`in vec4 vA;uniform sampler2D gHaze;uniform vec4 gScat;uniform vec3 gSunC;uniform mat4 gPVP;uniform float uShow;uniform float uStars;uniform vec4 gMurk;layout(location=0) out vec4 O;layout(location=1) out vec4 N;layout(location=2) out vec4 M;
   void main(){vec3 p=vA.xyz/vA.w,d=normalize(p-cameraPosition);vec3 c=skyAt(d,-1.);float mu=dot(d,uSun);
    float disc=smoothstep(.99990,.999965,mu);c+=uSunC*(disc*mix(34.,9.,uStars)+pow(max(mu,0.),900.)*.5+pow(max(mu,0.),90.)*.05);
    if(uStars>0.&&d.y>0.){vec3 q=d*170.,i=floor(q);float h=fract(sin(dot(i,vec3(12.9898,78.233,37.719)))*43758.5453);if(h>.9966){float r=length(fract(q)-.5);c+=vec3(.75,.88,1.1)*smoothstep(.34,.0,r)*(.10+.9*fract(h*977.))*1.1*smoothstep(.02,.3,d.y)*clamp(1.-dot(c,vec3(5.)),0.,1.);}}
    float g=gScat.y,ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;vec3 haze=texture(gHaze,vec2(gTurn(d.xz),.5)).rgb+gSunC*ph*gScat.x;
    c=mix(haze,c,smoothstep(-.012,.16,d.y)*.82+.18*smoothstep(0.,.45,d.y));
    if(gMurk.a>0.)c=gMurk.rgb*(mix(.45,1.25,smoothstep(-.6,.8,d.y))+2.2*pow(max(mu,0.),14.));
    vec4 q=gPVP*vec4(cameraPosition+d*6e4,1.),n=vec4(0.);O=vec4(min(c,vec3(900.)),1.);N=vec4(.5,.5,1.,0.);M=vec4(0.,0.,0.,1.);M.xy=q.xy/q.w;}`})
  // Velocity needs the present position too; it is added by the screen coordinate.
  this.mat.fragmentShader=this.mat.fragmentShader.replace('uniform float uShow;','uniform float uShow;uniform vec2 uRes;uniform vec2 uJit;').replace('M.xy=q.xy/q.w;','M.xy=((gl_FragCoord.xy/uRes*2.-1.-uJit)-q.xy/q.w)*.5;')
  this.uni.uRes={value:new T.Vector2(1,1)};this.uni.uJit={value:new T.Vector2()}
  const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  this.mesh=new T.Mesh(tri,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=-50;this.mesh.userData.scenery=true;this.mesh.layers.enable(1)
  // The same sky, with lit ground below it, is what surfaces see around them.
  this.envMat=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.BackSide,depthWrite:false,uniforms:this.uni,vertexShader:'out vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:dome+`in vec3 vD;out vec4 O;void main(){vec3 d=normalize(vD);vec3 c=skyAt(vec3(d.x,max(d.y,.004),d.z),1.);float mu=dot(d,uSun);c+=uSunC*pow(max(mu,0.),120.)*.10;c=mix(uGround,min(c,vec3(24.)),smoothstep(-.03,.02,d.y));O=vec4(c,1.);}`})
  this.envScene=new T.Scene();this.envScene.add(new T.Mesh(new T.SphereGeometry(10,48,24),this.envMat))
  this.hazeRT=new T.WebGLRenderTarget(64,1,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,generateMipmaps:false})
  this.hazeMat=pass(`${dome}${turnGLSL}in vec2 vUv;out vec4 O;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++)for(int j=0;j<5;j++){vec2 t=gUnturn(vUv.x);float a=atan(t.y,t.x)+float(i)*.0691,e=.012+float(j)*.035,k=exp(-float(i*i)*.05);vec3 d=normalize(vec3(cos(a),e,sin(a)));s+=min(skyAt(d,3.),vec3(6.))*k;w+=k;}O=vec4(s/w,1.);}`,this.uni)
  G.gHaze.value=this.hazeRT.texture
  this.room=this.indoor(0);this.bench=this.indoor(1)
 }
 // Enclosed places get their own light: strip lamps on a dim ceiling, or the photo bay.
 indoor(kind){
  const s=new T.Scene(),box=new T.BoxGeometry(),put=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(box,new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{c:{value:new T.Vector3(...c)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform vec3 c;out vec4 O;void main(){O=vec4(c,1.);}'}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)}
  if(!kind){
   put([.30,.31,.32],0,0,0,30,9,30);put([.12,.13,.14],0,4.4,0,29.9,.1,29.9);put([.20,.19,.18],0,-4.4,0,29.9,.1,29.9)
   for(const x of [-9,-3,3,9])for(const z of [-8,0,8])put([9,9.6,10],x,4.2,z,.7,.1,4.6)
   put([.9,.32,.12],14.9,-1,0,.05,.2,29);put([.25,.6,.7],-14.9,-1,0,.05,.2,29)
  }else{
   put([.035,.045,.06],0,0,0,40,24,40);put([.05,.06,.075],0,-11.8,0,39,.1,39)
   put([7.5,7.0,6.2],9,8,-12,7,9,.3);put([2.6,4.2,6.4],-14,4,10,.3,13,8);put([3.4,4.4,5.6],0,11.5,-2,18,.2,3);put([2.2,2.8,3.6],0,11.5,6,18,.2,1.4);put([4.2,1.5,.6],13,-3,12,.3,7,1.1);put([1.2,1.6,2],-10,-2,-16,2,12,.3)
  }
  const out=this.pmrem.fromScene(s,.03,.1,80);s.traverse(o=>o.material?.dispose());return out.texture
 }
 use(index,picture){
  if(this.index===index)return
  this.index=index;const q=SKIES[index],u=this.uni
  if(u.tSky.value&&u.tSky.value!==picture)u.tSky.value.dispose()
  picture.colorSpace=T.SRGBColorSpace;picture.wrapS=T.RepeatWrapping;picture.wrapT=T.ClampToEdgeWrapping;picture.minFilter=T.LinearMipmapLinearFilter;picture.anisotropy=4;picture.needsUpdate=true
  u.tSky.value=picture;u.uSun.value.copy(q.dir);u.uSunC.value.setRGB(...q.color,T.LinearSRGBColorSpace)
  const down=q.dir.y*.62,dim=q.dim||[1,1,1];u.uDim.value.set(...dim);u.uStars.value=q.stars||0;u.uGround.value.setRGB(...q.ground.map((a,i)=>a*(q.color[i]*down+[1.9,2.5,3.2][i]*dim[i])/Math.PI),T.LinearSRGBColorSpace)
  if(!this.cache.has(index))this.cache.set(index,this.pmrem.fromScene(this.envScene,0,.1,40))
  this.env=this.cache.get(index).texture;run(this.hazeMat,this.hazeRT)
  G.gSun.value.copy(q.dir);G.gSunC.value.setRGB(...q.color,T.LinearSRGBColorSpace);G.gScat.value.set(q.glare,q.g,0,0);G.gWeather.value.set(...q.weather)
 }
}
