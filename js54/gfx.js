// The shared half of the renderer. Every material in the game, whichever file makes it, is
// extended here in one place: cascaded sun shadows, contact shadow and ambient occlusion,
// screen-space reflections, weathering, height fog, and the normal and motion buffers that
// the later passes need. Nothing in here is used by the CPU fallback.
import {T,gfx} from './parts.js'
const I=()=>new T.Matrix4()
export const G={
 gVP:{value:I()},gPVP:{value:I()},gShadow:{value:null},gSM:{value:[I(),I(),I()]},gTexel:{value:new T.Vector4()},gHist:{value:null},gRefl:{value:null},
 gHaze:{value:null},gEnvO:{value:null},gNoise:{value:null},gGrain:{value:null},gExpo:{value:null},gFog:{value:new T.Vector4(.001,.02,0,1)},gSun:{value:new T.Vector3(0,1,0)},gSunC:{value:new T.Color()},
 gScat:{value:new T.Vector4(.5,.7,0,0)},gMurk:{value:new T.Vector4()},gScreen:{value:new T.Vector4(0,1,1,1)},gFrame:{value:0},gTime:{value:0},
 gWeather:{value:new T.Vector4()},gOn:{value:new T.Vector4(1,1,1,1)},gFlash:{value:new T.Vector4()},gFlashC:{value:new T.Color()},
 gHall:{value:new T.Vector4()},gHallR:{value:new T.Vector4(1,0,0,1)},gHallC:{value:new T.Vector4()},
 gLmA:{value:null},gLmB:{value:null},gBakeP:{value:new T.Vector4(1,1,1,1)},gLampN:{value:new T.Vector4()},gLampP:{value:Array.from({length:8},()=>new T.Vector4())},gLampC:{value:Array.from({length:8},()=>new T.Vector4())},
 gAmb:{value:new T.Vector4(1,1,1,.8)},gDimA:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]},gDimB:{value:[new T.Vector4(1,0,0,0),new T.Vector4(1,0,0,0),new T.Vector4(1,0,0,0)]}
}
// What is the same for every surface of a frame lies in one block of memory on the card. It is filled once
// a frame, where forty values would otherwise be handed to each kind of surface one by one.
const BLOCK=[['gVP',4],['gPVP',4],['gView',4],['gProj',4],['gSM',4,3],['gTexel',1],['gFog',1],['gSun',1],['gSunC',1],['gScat',1],['gMurk',1],['gScreen',1],['gWeather',1],['gOn',1],['gFlash',1],['gFlashC',1],['gHall',1],['gHallR',1],['gHallC',1],['gAmb',1],['gDimA',1,3],['gDimB',1,3],['gLampN',1],['gLampP',1,8],['gLampC',1,8],['gEye',1],['gClock',1]]
const blockGLSL='layout(std140) uniform GFrame{'+BLOCK.map(([n,k,m])=>`highp ${k===4?'mat4':'vec4'} ${n}_${m?'['+m+']':''};`).join('')+'};\n'+BLOCK.filter(e=>e[0]!=='gClock').map(([n])=>`#define ${n} ${n}_${/^(gSun|gSunC|gFlashC|gEye)$/.test(n)?'.xyz':''}\n`).join('')+'#define gFrame gClock_.x\n#define gTime gClock_.y\n'
const room=BLOCK.reduce((a,[,k,m])=>a+k*4*(m||1),0),sheet=new Float32Array(room);let store=null,owner=null
export function publish(gl,cam){
 let i=0;const put=v=>{if(v.isMatrix4){sheet.set(v.elements,i);i+=16}else{sheet[i]=v.isColor?v.r:v.x;sheet[i+1]=v.isColor?v.g:v.y;sheet[i+2]=v.isColor?v.b:v.z;sheet[i+3]=v.w||0;i+=4}}
 for(const [n] of BLOCK){
  if(n==='gView')put(cam.matrixWorldInverse);else if(n==='gProj')put(cam.projectionMatrix)
  else if(n==='gEye'){sheet.set([cam.matrixWorld.elements[12],cam.matrixWorld.elements[13],cam.matrixWorld.elements[14],1],i);i+=4}
  else if(n==='gClock'){sheet[i]=G.gFrame.value;sheet[i+1]=G.gTime.value;i+=4}
  else{const v=G[n].value;if(Array.isArray(v))for(const q of v)put(q);else put(v)}
 }
 if(!store||owner!==gl){owner=gl;store=gl.createBuffer();gl.canvas.addEventListener?.('webglcontextrestored',()=>{store=null},{once:true});gl.bindBuffer(gl.UNIFORM_BUFFER,store);gl.bufferData(gl.UNIFORM_BUFFER,sheet,gl.DYNAMIC_DRAW)}
 else{gl.bindBuffer(gl.UNIFORM_BUFFER,store);gl.bufferSubData(gl.UNIFORM_BUFFER,0,sheet)}
 // Every program looks at place 0 unless it is told otherwise, and none is.
 gl.bindBufferBase(gl.UNIFORM_BUFFER,0,store)
}
// The pictures that every surface reads keep places of their own. Handed out in the order of each shader,
// they would have to be put in again whenever the kind of surface changes.
const SHARED=['gNoise','gEnvO','gHist','gHaze','gShadow','gGrain','gRefl','gExpo'],fixed=new WeakSet()
export function settle(renderer){
 for(const p of renderer.info.programs){
  if(fixed.has(p)||p.isReady&&!p.isReady())continue
  fixed.add(p);const map=p.getUniforms().map
  if(!map.gHaze&&!map.gNoise&&!map.gExpo)continue
  SHARED.forEach((n,k)=>{const u=map[n];if(!u||!('addr' in u))return
   const old=u.setValue,unit=15-k;let told=false
   u.setValue=function(gl,v,textures){if(!v)return old.call(this,gl,v,textures);if(!told){gl.uniform1i(this.addr,unit);told=true}n==='gShadow'?textures.setTexture2DArray(v,unit):textures.setTexture2D(v,unit)}})
 }
}
export const noiseGLSL=`
float gIgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`
const shadowMaps='\nprecision highp sampler2DArrayShadow;uniform sampler2DArrayShadow gShadow;\n',shadowLook=`
// The three maps are the leaves of one texture. The card itself compares the four depths round a place and
// blends the answers.
float gTap(vec2 uv,float z,float leaf){return texture(gShadow,vec4(uv,leaf,z));}
// Three boxes of light follow the camera, each at its own scale and in a map of its own. The near one is
// drawn every frame, the wide ones now and then.
const vec2 gRing[4]=vec2[4](vec2(0.3536,0.0000),vec2(-0.4515,0.4137),vec2(0.0691,-0.7875),vec2(0.5691,0.7423));
vec2 gSpin(vec2 r,vec2 d){return r*d.x+vec2(-r.y,r.x)*d.y;}
bool gIn(vec3 c){vec2 q=abs(c.xy-.5);return max(q.x,q.y)<.488&&abs(c.z-.5)<.5;}
`
export const shadowGLSL=shadowMaps+'uniform mat4 gSM[3];uniform vec4 gTexel;'+shadowLook
// A turn round the compass as a number from 0 to 1 without an arc tangent, and the way back.
export const turnGLSL=`
float gTurn(vec2 d){float p=d.y/max(abs(d.x)+abs(d.y),1e-6);return (d.x>=0.?p:2.-p)*.25+.25;}
vec2 gUnturn(float u){float a=fract(u)*4.-1.;vec2 d=a<1.?vec2(1.-abs(a),a):vec2(abs(a-2.)-1.,2.-a);return normalize(d);}
`
// The surroundings, blurred in steps, lie in one square map: up in the middle, down in the corners, and
// each half size blurrier than the last. One look replaces the walk over the faces of a cube.
export const envGLSL=`
vec2 gEnvUv(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 e=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);return e*.5+.5;}
vec4 gEnvAt(vec3 d,float r){return textureLod(gEnvO,gEnvUv(d),(sqrt(.005625+.1*r)-.075)*20.);}
`
export const airGLSL=turnGLSL+`
// Exponential height fog, lit by the sky behind it and, towards the sun, by the sun itself.
vec4 gAirAt(vec3 d,float L){
 #ifndef G_DRY
 if(gMurk.a>0.)return vec4(gMurk.rgb*mix(.45,1.25,smoothstep(-.6,.8,d.y)),exp(-L*L*gMurk.a*gMurk.a));
 #endif
 float h=gFog.y*d.y,o=abs(h)*L<1e-3?L:(1.-exp(-h*L))/h;float t=exp(-gFog.x*exp(-gFog.y*(cameraPosition.y-gFog.z))*o);
 t=mix(1.,t,smoothstep(6.,150.,L));
 vec3 haze=texture2D(gHaze,vec2(gTurn(d.xz),.5)).rgb;float mu=dot(d,gSun),g=gScat.y;
 float pq=1.+g*g-2.*g*mu,ph=(1.-g*g)/(pq*sqrt(pq))*.0796;
 return vec4(haze+gSunC*ph*gScat.x,t);
}
vec4 gAir(vec3 wp){vec3 d=wp-cameraPosition;float L=length(d);return gAirAt(d/max(L,1e-4),L);}
`
const vertexPars=`
uniform mat4 prevModelMatrix;${blockGLSL}
varying vec3 gWorld;varying vec3 gNow;varying vec3 gPrev;varying vec3 gObj;
#ifdef G_COATED
attribute float coat;varying float vCoat;
#endif
#ifdef G_CREW
attribute float grade;varying float vGrade;
#endif
#ifdef G_BAKE
attribute vec4 aL;varying vec4 vL;
#endif
#ifdef G_RIG
uniform vec4 gBone[G_RIG*3];uniform vec4 gWas[G_RIG*3];attribute float part;
#endif
`
// Machines drawn in one piece (rig.js) bring the place of each plate, now and one frame ago.
const track=`
#ifdef G_COATED
vCoat=coat;
#endif
#ifdef G_CREW
vGrade=grade;
#endif
#ifdef G_BAKE
vL=aL;
#endif
#ifdef G_RIG
{gWorld=transformed;gObj=position;vec4 ga=gVP*vec4(transformed,1.);gNow=ga.xyw;int k=int(part+.5)*3;vec4 p=vec4(position,1.);vec4 gb=gPVP*vec4(dot(gWas[k],p),dot(gWas[k+1],p),dot(gWas[k+2],p),1.);gPrev=gb.xyw;}
#else
{vec4 gw=modelMatrix*vec4(transformed,1.);gWorld=gw.xyz;gObj=transformed;vec4 ga=gVP*gw;gNow=ga.xyw;vec4 gb=gPVP*(prevModelMatrix*vec4(transformed,1.));gPrev=gb.xyw;}
#endif
`
const fragmentPars=`
layout(location=1) out highp vec4 gOutN;layout(location=2) out highp vec4 gOutV;
varying vec3 gWorld;varying vec3 gNow;varying vec3 gPrev;varying vec3 gObj;
#ifdef G_SKIN
uniform sampler2D gCoat;uniform vec4 gCoatP;
#ifdef G_RARE
uniform vec4 gRareA;uniform vec4 gRareB;
#endif
#ifdef G_COATED
varying float vCoat;
#endif
#endif
#ifdef G_CREW
varying float vGrade;
#endif
#ifdef G_BAKE
varying vec4 vL;uniform sampler2D gLmA;uniform sampler2D gLmB;uniform vec4 gBakeP;
#endif
uniform sampler2D gHist;uniform sampler2D gRefl;uniform sampler2D gHaze;uniform sampler2D gNoise;uniform sampler2D gGrain;uniform sampler2D gExpo;
${blockGLSL}
#ifndef G_ENV
#define G_ENV 1.
#endif
#ifndef G_GLOW
#define G_GLOW 1.
#endif
vec2 gOct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
${noiseGLSL}
#ifdef STANDARD
${shadowMaps}${shadowLook}
float gSunlight(vec3 wp,vec3 n){
 float ndl=dot(n,gSun);if(ndl<=0.)return 0.;
 // Another turn of the ring for every point and frame, without a sine.
 float a=gIgn(gl_FragCoord.xy+5.588238*gFrame)*2.-1.,q=2./(1.+a*a);vec2 r=vec2(q-1.,a*q)*gTexel.x;float k=1.+2.*sqrt(1.-ndl*ndl);
 // Find the box first, then look: one ring of looks serves all three.
 vec3 c=(gSM[0]*vec4(wp+n*gTexel.z*k,1.)).xyz;float leaf=0.,far_=0.;
 if(gIn(c))r*=1.9;
 else{c=(gSM[1]*vec4(wp+n*gTexel.w*k,1.)).xyz;leaf=1.;
  if(gIn(c))r*=1.5;
  else{c=(gSM[2]*vec4(wp+n*gTexel.w*4.2*k,1.)).xyz;leaf=2.;r*=1.25;vec2 e=abs(c.xy*2.-1.);far_=gIn(c)?smoothstep(.8,.97,max(e.x,e.y)):1.;}}
 float s=0.;for(int i=0;i<4;i++)s+=gTap(c.xy+gSpin(r,gRing[i]),c.z,leaf);
 return mix(s*.25,1.,far_);
}
// Slow shadows of the clouds drifting over the field.
float gClouds(vec3 wp){
 // Under water the ripples overhead gather the light into a moving net.
 #ifndef G_DRY
 if(gMurk.a>0.){vec2 p=wp.xz+gSun.xz*wp.y*.6;float a=texture2D(gNoise,p*.021+vec2(gTime*.006,gTime*.004)).r,b=texture2D(gNoise,p*.027-vec2(gTime*.005,gTime*.007)).r;return .55+2.6*smoothstep(.055,0.,abs(a-b));}
 #endif
 vec2 p=wp.xz-gSun.xz*(wp.y/max(.1,gSun.y));float c=texture2D(gNoise,p*.00034+vec2(gTime*.00042,gTime*.00021)).r;return 1.-gWeather.w*smoothstep(.5,.72,c);}
#endif
${airGLSL.replaceAll('cameraPosition','gEye')}
// Inside the hall nearest to the camera, light comes from strip lamps under the ceiling.
float gIndoors(vec3 p){if(gHallC.a<=0.)return 0.;vec2 q=p.xz-gHall.xy;q=vec2(q.x*gHallR.x-q.y*gHallR.y,q.y*gHallR.x+q.x*gHallR.y);vec2 e=gHall.zw-abs(q);return smoothstep(-.02,.12,min(e.x,e.y))*step(gHallR.z,p.y)*step(p.y,gHallR.w);}
// Rooms of the houses next to it only get what falls in through their windows.
float gGloom(vec3 p){
 float far_=-1.;if(max(gDimB[0].w,max(gDimB[1].w,gDimB[2].w))<-1e8)return 1.;
 for(int i=0;i<3;i++){vec4 a=gDimA[i],b=gDimB[i];vec2 q=p.xz-a.xy;q=a.zw-abs(vec2(q.x*b.x-q.y*b.y,q.y*b.x+q.x*b.y));float d=min(q.x,q.y);if(min(d,min(p.y-b.z,b.w-p.y))>0.)far_=d;}
 return far_>0.?.16+.60*exp(-far_*.42):1.;}
// How a surface throws the light of one lamp back at the eye: GGX, with the shadowing after Hammon. The
// half vector itself is never needed, only what it makes with the others.
vec3 gGloss(vec3 f0,float al,float nl,float nv,float lv){
 float r=inversesqrt(max(2.+2.*lv,1e-4)),nh=saturate((nl+nv)*r),vh=(1.+lv)*r,a2=al*al,d=nh*nh*(a2-1.)+1.,f=exp2((-5.55473*vh-6.98316)*vh);nl=saturate(nl);nv=saturate(nv);
 return (f0*(1.-f)+f)*(.5*RECIPROCAL_PI*a2/(d*d*max(mix(2.*nl*nv,nl+nv,al),1e-5)));}
vec2 gPick(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;}
`
const history=`
// What the last frame knew about this very point: occlusion, contact shadow, reflection.
vec2 gLast=gPrev.xy/gPrev.z*.5+.5;vec4 gMem=vec4(1.,1.,0.,0.);bool gSeen=false;
{vec2 e=abs(gLast-.5);vec4 q=texture2D(gHist,gLast*gScreen.yz);gSeen=max(e.x,e.y)<.5&&abs(q.b-gPrev.z)<gPrev.z*.06+.05;if(gSeen)gMem.xy=mix(vec2(1.),q.xy,gOn.x);}
// From here on the normal is kept in the world, where the weather and the light are.
vec3 gV=gEye-gWorld;float gFar=length(gV);gV/=max(gFar,1e-4);
`
const weathering=`
vec3 gGeo=nonPerturbedNormal*mat3(gView);
#if defined(G_PACK)&&defined(G_WUV)
 // Tiles laid along the axes of the world need no tangents from the screen.
 vec3 gN=gSide.y>.5?vec3(mapN.x,0.,mapN.y):gSide.x>.5?vec3(0.,mapN.yx):vec3(mapN.xy,0.);gN=normalize(gN+gGeo*(mapN.z-dot(gN,gGeo)));
#else
 vec3 gN=normal*mat3(gView);
#endif
#ifndef G_CABIN
#ifdef G_OPEN
const float gRoom=1.,gHallIn=0.; // stands outside of every house that can be entered
#else
float gRoom=gGloom(gWorld+gGeo*.12),gHallIn=gIndoors(gWorld+gGeo*.12);
#endif
#endif
#if defined(G_WET)||defined(G_FROST)
 // Only open sky brings rain and snow, and only onto the side that faces it.
 float gOpen=smoothstep(.0,.3,normalize(cross(dFdx(gWorld),dFdy(gWorld))).y)*smoothstep(.9,1.,gRoom)*(1.-gHallIn);
#endif
#ifdef G_LAND
{ // Break up the repeat of the tiles, and let dirt collect.
 // The noise is read a few steps sharper than the slant asks for, or puddles far off would melt away.
 vec4 a=texture2D(gNoise,gWorld.xz*.0071+gWorld.y*.003,-1.5),b=texture2D(gNoise,gWorld.xz*.043+gWorld.yy*.031,-1.8);
 float m=(a.g-.5)*.55+(b.g-.5)*.5;diffuseColor.rgb*=1.+m*.62;roughnessFactor=clamp(roughnessFactor-m*.18,.04,1.);
 #ifdef G_GRAIN
 if(gFar<90.){ // Grit you can count at your feet; it melts into the tile a few steps away.
  vec3 k=abs(gGeo);vec2 q=k.y>k.x&&k.y>k.z?gWorld.xz:k.x>k.z?gWorld.zy:gWorld.xy;vec4 c=texture2D(gGrain,q*.83,-1.);float near_=smoothstep(90.,60.,gFar)*G_GRAIN;vec2 e=(c.xy*2.-1.)*near_;
  vec3 off=k.y>k.x&&k.y>k.z?vec3(e.x,0.,e.y):k.x>k.z?vec3(0.,e.y,e.x):vec3(e,0.);gN=normalize(gN+off);diffuseColor.rgb*=mix(1.,c.a*2.,min(1.,near_*1.4));
 }
 #endif
 #if defined(G_TURF)&&defined(USE_COLOR)
 { // Where the ground is painted green, grass: clumps, dry tips, dark roots.
  float gr=smoothstep(.004,.05,vColor.g-max(vColor.r,vColor.b))*smoothstep(.35,.75,gGeo.y);
  vec2 p=gWorld.xz;vec4 c=texture2D(gNoise,p*.19+a.rg*.4,-1.2),d=texture2D(gNoise,vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*.31,-1.2),e=texture2D(gNoise,p*.0133,-1.5);
  if(gr>0.){
   float blade=max(c.a,d.a),clump=smoothstep(.36,.66,c.r*.6+d.g*.45);vec3 dry=vec3(.36,.30,.155),wet_=vec3(.085,.125,.04);
   vec3 t=mix(wet_,vec3(.165,.20,.07),clump);t=mix(t,dry,smoothstep(.50,.74,e.g*.75+c.g*.35));t*=.42+1.15*blade*blade;
   diffuseColor.rgb=mix(diffuseColor.rgb,t,gr*.86);roughnessFactor=mix(roughnessFactor,.88,gr);vec3 off=vec3(c.a-d.a,0.,c.b-d.g)*.75;gN=normalize(normalize(mix(gN,gGeo,gr*.75))+off*gr);}
 }
 #endif
 #ifdef G_WALL
 float run=texture2D(gNoise,vec2(dot(gWorld.xz,vec2(.071,.063)),gWorld.y*.006),-1.5).a,side=1.-abs(gGeo.y);
 diffuseColor.rgb*=1.-side*.42*smoothstep(.48,.86,run);
 #endif
 #ifdef G_WET
 // Rain still stands in the hollows of the ground.
 float flat_=smoothstep(.93,.995,gGeo.y)*gOpen,pool=smoothstep(.0,.11,b.r*.52+a.r*.55-G_WET)*flat_*gWeather.x,damp=clamp(gWeather.x*(.35+.65*smoothstep(-.22,.05,b.r*.52+a.r*.55-G_WET)),0.,1.)*flat_;
 diffuseColor.rgb*=mix(1.,.56,damp)*mix(1.,.72,pool);roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.8,damp),.045,pool);
 gN=normalize(mix(gN,vec3(0.,1.,0.),pool));metalnessFactor*=1.-pool;
 #endif
 #ifdef G_FROST
 float cap=smoothstep(.55,.86,gGeo.y+(b.r-.5)*.5)*gWeather.y*gOpen;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),cap);roughnessFactor=mix(roughnessFactor,.62,cap);metalnessFactor*=1.-cap;
 #endif
}
#endif
#ifdef G_LEAF
{ // Needles: a ragged outline, light caught by the tips and dark gaps between the boughs.
 vec2 q=vec2(dot(gWorld.xz,vec2(.71,.70)),gWorld.y);vec4 a=texture2D(gNoise,q*.23),b=texture2D(gNoise,vec2(dot(gWorld.xz,vec2(-.70,.71)),gWorld.y)*.37);
 float needle=a.a*.5+b.a*.5,edge=abs(dot(gGeo,gV));if(edge<(1.-needle)*.62-.08)discard;
 float deep_=smoothstep(.30,.62,needle*.7+a.r*.35);diffuseColor.rgb*=mix(vec3(.34,.42,.40),vec3(1.38,1.32,1.02),deep_);
 vec3 off=vec3(a.a-b.a,(needle-.4)*.8,b.r-a.g)*1.1;gN=normalize(gN+off);roughnessFactor=.8;
}
#endif
#ifdef G_WATER
{ // Two trains of ripples over a slow swell; the sea turns to a mirror at a flat angle.
 vec2 p=gWorld.xz;float far=gFar;vec2 n1=texture2D(normalMap,p*.021+vec2(gTime*.011,gTime*.006)).xy*2.-1.,n2=texture2D(normalMap,vec2(p.y,-p.x)*.057+vec2(-gTime*.017,gTime*.013)).xy*2.-1.,n3=texture2D(normalMap,p*.0043+gTime*.0016).xy*2.-1.;
 vec2 s=(n1*.55+n2*.45*smoothstep(260.,30.,far)+n3*.8)*mix(.30,.07,smoothstep(40.,900.,far));vec3 w=normalize(vec3(-s.x,1.,-s.y));if(!gl_FrontFacing)w=-w;gN=w;
 float fr=pow(1.-saturate(abs(dot(gV,gN))),5.);roughnessFactor=.05+.10*smoothstep(100.,900.,far);metalnessFactor=0.;
 #ifdef USE_COLOR_ALPHA
 float shore=vColor.a,foam=smoothstep(.52,.78,texture2D(gNoise,p*.09+n1*.05+gTime*.004).r+(1.-smoothstep(.0,.40,shore))*.62-.18)*(1.-smoothstep(.30,.52,shore))*step(.004,shore);
 diffuseColor.rgb=mix(diffuseColor.rgb*.42,vec3(.86,.9,.9),foam);roughnessFactor=mix(roughnessFactor,.7,foam);diffuseColor.a=max(mix(diffuseColor.a,1.,fr),foam*.9)*smoothstep(0.,.05,shore);
 #else
 diffuseColor.rgb*=.42;
 #endif
}
#endif
#ifdef G_CREW
{ // What a pilot wears, by what it is made of: cloth, webbing, rubber, painted shell, metal, glass, lamps, print.
 int k=int(vGrade+.5);vec3 p=gObj*7.;vec3 w=abs(normalize(cross(dFdx(gObj),dFdy(gObj))));vec2 q=w.y>w.x&&w.y>w.z?p.xz:w.x>w.z?p.zy:p.xy;
 vec4 a=texture2D(gNoise,q*.13),b=texture2D(gNoise,q*.55+.37);float dirt=smoothstep(.42,.85,a.a*.55+b.g*.55);
 if(k==0){diffuseColor.rgb*=(1.-.30*dirt)*(.90+.22*b.r);roughnessFactor=.94;}
 else if(k==1){roughnessFactor=.82;diffuseColor.rgb*=.92+.2*b.g;}
 else if(k==2){gN=normalize(mix(gN,gGeo,.72));roughnessFactor=.50+.16*b.g;diffuseColor.rgb*=1.-.2*dirt;}
 else if(k==3){
  float chip=smoothstep(.70,.76,b.b*.52+texture2D(gNoise,q*2.1).r*.30+a.r*.30);
  #ifdef G_RARE
  chip=0.;dirt*=.35;
  #endif
  gN=normalize(mix(gN,gGeo,.93));roughnessFactor=clamp(.40+.22*(b.g-.5)+.22*dirt,.2,.9);
  diffuseColor.rgb*=1.-.26*dirt;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.17,.175),chip*.72);metalnessFactor=chip*.75;}
 else if(k==4){gN=normalize(mix(gN,gGeo,.85));metalnessFactor=.88;roughnessFactor=clamp(.34+.30*(b.g-.5)+.2*dirt,.16,.8);diffuseColor.rgb*=1.-.22*dirt;}
 else if(k==5){gN=gGeo;metalnessFactor=.80;roughnessFactor=.075+.06*dirt;}
 else if(k==6){gN=gGeo;roughnessFactor=.4;totalEmissiveRadiance+=diffuseColor.rgb*(1.5/max(1e-4,texture2D(gExpo,vec2(.5)).r));}
 else{gN=normalize(mix(gN,gGeo,.9));roughnessFactor=.6;diffuseColor.rgb*=1.-.25*dirt;}
}
#endif
#ifdef G_SKIN
{ // A coat of paint, fixed to each part. Its fourth channel tells paint from bare metal.
 vec4 t=texture2D(gCoat,gPick(gObj*gCoatP.x,cross(dFdx(gObj),dFdy(gObj))),gScreen.x);
 #ifdef G_COATED
 float on=vCoat;
 #else
 float gx=fract(vMapUv.x),on=max(step(gx,.5)*step(vMapUv.y,.5),step(1.5,gCoatP.w)*step(emissiveMask,.5)*(1.-step(.75,gx)*step(vMapUv.y,.5)));
 #endif
 #if defined(G_RARE)&&defined(USE_MAP)&&!defined(G_COATED)
 on*=step(vMapUv.y,1.);
 #endif
 diffuseColor.rgb*=mix(vec3(1.),t.rgb,on);roughnessFactor=clamp(roughnessFactor*mix(1.,gCoatP.y*mix(.55,1.,t.a),on),.07,1.);
 if(gCoatP.z>=0.)metalnessFactor=mix(metalnessFactor,mix(max(gCoatP.z,.85),gCoatP.z,t.a),on);
 #ifdef G_RARE
 { // The highest rank: seams that glow and move, and a band of light that wanders over the metal.
  // Ornaments that were added to a plate are marked by the second storey of their texture place.
  #ifdef USE_MAP
  float extra=step(1.,vMapUv.y)*step(.5,emissiveMask);
  #else
  float extra=0.;
  #endif
  float zoom=gCoatP.x*7.;vec3 p=gObj*zoom;vec3 w=abs(normalize(cross(dFdx(gObj),dFdy(gObj))));vec2 q=w.y>w.x&&w.y>w.z?p.xz:w.x>w.z?p.zy:p.xy;
  float gl=max(on*(1.-smoothstep(.05,.24,t.a)),extra),e=1.,T=gTime;vec3 hue=gRareA.rgb;
  #if G_RARE==1
  float run=.5+.5*sin(p.y*1.15+p.x*.6+p.z*.45-T*4.6);run*=run;run*=run;run*=run;float fl=smoothstep(.60,.74,texture2D(gNoise,vec2(T*.31,p.y*.03)).r);e=.7+2.7*run+1.3*fl;hue=mix(hue,gRareB.rgb,max(run,fl*.6));
  #elif G_RARE==2
  float n=texture2D(gNoise,q*.075+vec2(T*.010,-T*.026)).r,m=texture2D(gNoise,q*.023+vec2(-T*.007,T*.013)).g,h=smoothstep(.28,.72,n*.55+m*.5);e=.45+2.5*h*h;hue=mix(hue,gRareB.rgb,h*h*.85);
  #elif G_RARE==3
  float r=.5+.5*sin(length(p)*1.5-T*1.5);r*=r;r*=r;r*=r;e=.75+2.2*r;hue=mix(hue,gRareB.rgb,r);
  #else
  float k=.5+.5*sin(p.y*.62+p.x*.4+T*.8),l=.5+.5*sin(p.y*1.7-p.z*.8-T*1.3);hue=mix(hue,gRareB.rgb,k);e=.8+1.1*l*l;
  vec3 film=.5+.5*cos(6.283*(dot(gV,gN)*1.1+p.y*.05+p.x*.03+T*.02+vec3(0.,.33,.67)));diffuseColor.rgb*=mix(vec3(1.),.72+.42*film,on*step(.75,t.a));
  #endif
  float expo=max(1e-4,texture2D(gExpo,vec2(.5)).r);e=mix(e,min(e,1.3),extra);hue=mix(hue,hue*hue*1.1+gRareA.rgb*.12,extra*.6);
  totalEmissiveRadiance*=1.-extra;totalEmissiveRadiance+=hue*(e*gl*gRareB.w*(1.-.52*extra)/expo);
  float band=fract(dot(p,vec3(.040,.062,.028))-T*.15);band=smoothstep(0.,.035,band)*smoothstep(.09,.035,band);
  totalEmissiveRadiance+=diffuseColor.rgb*(band*.32*metalnessFactor*(1.-gl)/expo);
 }
 #endif
}
#endif
#if defined(G_SUIT)&&defined(USE_EMISSIVEMAP)
 if(emissive.r+emissive.g+emissive.b<=0.){float off=step(.2,emissiveMask);diffuseColor.rgb*=mix(1.,.07,off);roughnessFactor=mix(roughnessFactor,.12,off);}
#endif
#if defined(G_SUIT)&&defined(USE_EMISSIVEMAP)&&defined(USE_MAP)
 // The head of IS-07 (finish.js moves its texture places one or two steps along): the whole visor is one lamp behind
 // glass, brightest along its middle, and its light lies on the brow and the cheeks beside it.
 if(vMapUv.x>1.){
  float on_=max3(emissive);
  if(on_>0.){
   vec3 hue=emissive/on_;float ax=min(abs(gObj.x),.74),yc=mix(.66,.90,ax/.74),k=on_*.571/max(1e-4,texture2D(gExpo,vec2(.5)).r);
   if(vMapUv.x<2.){
    float d=(gObj.y-yc)/.15,core=exp(-d*d)*(1.-.30*smoothstep(.35,.74,ax)),f=saturate(dot(gN,gV));
    totalEmissiveRadiance=mix(hue*hue*.36,hue*1.25+vec3(.11),core)*((.55+.85*core)*(.55+.45*f)*k);
   }else{
    vec3 l=vec3(clamp(gObj.x,-.70,.70),yc,mix(-.71,-.17,smoothstep(.14,.74,ax)))-gObj;float d2=dot(l,l);
    totalEmissiveRadiance+=hue*diffuseColor.rgb*(.05*max(0.,dot(normalize(cross(dFdx(gObj),dFdy(gObj))),l))*inversesqrt(d2+1e-5)/(d2+.03)*k);
   }
  }
 }
#endif
#ifdef G_SUIT
#ifndef G_CHIP
#define G_CHIP .8
#endif
{ // Chipped edges, streaked grease and dust on armour, fixed to each part.
 vec3 p=gObj*G_SUIT;vec3 w=abs(normalize(cross(dFdx(gObj),dFdy(gObj))));vec2 q=w.y>w.x&&w.y>w.z?p.xz:w.x>w.z?p.zy:p.xy;
 vec4 a=texture2D(gNoise,q*.11),b=texture2D(gNoise,q*.47+.37),c=texture2D(gNoise,q*1.9);
 float chip=smoothstep(.71,.77,b.b*.55+c.r*.28+a.r*.3)*step(emissiveMask,.5);
 #ifdef G_SOFT
 chip*=1.-step(.75,fract(vMapUv.x))*step(vMapUv.y,.5); // cloth has no paint to lose
 #endif
 float grime=smoothstep(.45,.9,a.a*.6+b.g*.5);
 diffuseColor.rgb*=1.-.34*grime;diffuseColor.rgb*=1.+(b.g-.5)*.22;roughnessFactor=clamp(roughnessFactor+(c.g-.5)*.26+grime*.16,.08,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.31),chip*G_CHIP);metalnessFactor=mix(metalnessFactor,.92,chip*G_CHIP);roughnessFactor=mix(roughnessFactor,.36,chip*G_CHIP);
}
#endif
#if defined(G_SUIT)||defined(G_CREW)
 // Through the launcher's sight whatever is warm shines, most of all where it faces the eye.
 if(gScat.z>0.){float f=saturate(dot(gN,gV));diffuseColor.rgb*=.10;metalnessFactor=0.;roughnessFactor=1.;totalEmissiveRadiance=vec3((.17+.62*f*f)*(.62+.76*texture2D(gNoise,gObj.xy*.21+gObj.z*.13).g)/max(1e-4,texture2D(gExpo,vec2(.5)).r));}
#endif
`
const shading=`
{
 float rg=material.roughness,al=rg*rg,vn=dot(gN,gV),nv=saturate(vn),ln=dot(gN,gSun);vec3 f0=material.specularColor,kd=material.diffuseColor;
 vec3 e=directionalLights[0].color*(gLit*saturate(ln)),dd=e,ds=e*gGloss(f0,al,ln,vn,dot(gSun,gV));
 #ifndef G_BAKE
 // One passing light for the brightest flash nearby: a shot, a burst, a blast.
 if(gFlash.w>0.){vec3 l=gFlash.xyz-gWorld;float d2=dot(l,l),q=d2/(gFlash.w*gFlash.w);if(q<1.){l*=inversesqrt(max(d2,1e-4));float n=dot(gN,l);e=gFlashC*(pow2(1.-q*q)/(1.+d2*.02)*saturate(n));dd+=e;ds+=e*gGloss(f0,al,n,vn,dot(l,gV));}}
 // The film of the launch hangs up to eight lamps in its sets (film.js); in play there are none.
 if(gLampN.x>0.){int n=int(gLampN.x+.5);for(int i=0;i<8;i++){if(i>=n)break;vec3 l=gLampP[i].xyz-gWorld;float d2=dot(l,l),q=d2/(gLampP[i].w*gLampP[i].w);if(q>=1.)continue;l*=inversesqrt(max(d2,1e-4));float n_=dot(gN,l);if(n_<=0.)continue;
  e=gLampC[i].rgb*(pow2(1.-q*q)/max(d2,.01)*n_);dd+=e;ds+=e*gGloss(f0,al,n_,vn,dot(l,gV));}}
 #endif
 vec3 R=gN*(2.*vn)-gV,E=gEnvAt(gN,1.).rgb*(envMapIntensity*G_ENV),S=gEnvAt(mix(R,gN,al),rg).rgb*(envMapIntensity*G_ENV);
 E=mix(vec3(dot(E,vec3(.2126,.7152,.0722))),E,gAmb.a)*gAmb.rgb;S*=mix(vec3(1.),gAmb.rgb,.7);
 #ifdef G_BAKE
 { // Aboard the carrier the light of every room was worked out beforehand (ship.js): how much of it arrives
   // here, and from which side most of it comes. Small things only know how much.
  vec3 b_;if(vL.w>.5){b_=texture2D(gLmA,vL.xy).rgb;b_*=b_*vL.z;vec3 q=texture2D(gLmB,vL.xy).rgb*2.-1.;float k=length(q);q/=max(k,1e-3);float bn=dot(gN,q),bg=max(dot(gGeo,q),.08);
   b_*=mix(1.,clamp(bn/bg,0.,2.2),min(k,1.)*.9);ds=b_*(min(k*1.2,1.)*gBakeP.y*saturate(bn*4.))*gGloss(f0,max(al,.035),max(bn,.04),max(vn,.04),dot(q,gV));}
  else{b_=vL.rgb*(1.+.6*dot(gN-gGeo,vec3(.2,.9,.2)));vec3 q=normalize(gV+vec3(0.,1.2,0.));float bn=dot(gN,q);ds=b_*(.4*gBakeP.y*saturate(bn*3.))*gGloss(f0,max(al,.08),max(bn,.05),max(vn,.05),dot(q,gV));}
  E=b_*RECIPROCAL_PI;S*=min(E*gBakeP.x+gBakeP.z,vec3(3.));
 }
 #endif
 #ifndef G_CABIN
 #ifndef G_OPEN
 E*=gRoom;S*=gRoom;
 if(gHallIn>0.){
  E=mix(E,gHallC.rgb*(.70+.30*gN.y),gHallIn);
  vec3 rd=gHallC.rgb*.34;if(R.y>.02){float up_=gHallC.a,h=up_-mod(gWorld.y-gHallR.z,up_);vec2 c=gWorld.xz+R.xz*(h/R.y)-gHall.xy;float w=.08+rg*2.2;vec2 a=abs(fract(c*vec2(.25,.125)+.5)-.5)*vec2(4.,8.);rd+=gHallC.rgb*(5.5/(1.+w*3.5))*smoothstep(w+.18,.0,a.x-.1)*smoothstep(w+.4,.0,a.y-1.1)*exp(-h/R.y*.05);}
  S=mix(S,rd,gHallIn);}
 #endif
 #endif
 if(gSeen&&gOn.z>0.&&rg<.6){vec4 q=texture2D(gRefl,gLast*gScreen.yz);S=mix(S,q.rgb,q.a*gOn.z*(1.-smoothstep(.34,.6,rg)));}
 // Split sum with the light that bounces between the facets more than once.
 vec4 r=rg*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float k=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*k+r.zw;
 vec3 one=f0*ab.x+ab.y,mean_=f0*.952381+.047619;float left_=1.-ab.x-ab.y;vec3 more=one*mean_*left_/(1.-left_*mean_),all_=one+more;
 // What is hidden from the open is lit by its own colour once more, and mirrors less.
 float o=gMem.x;vec3 ao=o/(1.-kd*(1.-o));
 reflectedLight.directDiffuse=dd*kd*RECIPROCAL_PI;reflectedLight.directSpecular=ds;
 reflectedLight.indirectDiffuse=kd*(1.-max3(all_))*E*ao;
 reflectedLight.indirectSpecular=(S*one+more*E)*saturate(pow(nv+o,exp2(-16.*rg-1.))-1.+o);
}
`
let ready=false
export let cubeGLSL=''
export function install({ShaderChunk:C,ShaderLib:L}){
 if(ready)return;ready=true;cubeGLSL=C.cube_uv_reflection_fragment
 T.Material.prototype.onBeforeCompile=function(shader){for(const k in G)shader.uniforms[k]??=G[k];const c=this.userData.coat;if(c){shader.uniforms.gCoat=c.map;shader.uniforms.gCoatP=c.look;if(c.rareA){shader.uniforms.gRareA=c.rareA;shader.uniforms.gRareB=c.rareB}}}
 // Fewer pixels are drawn than shown, so textures are read a little sharper to make up for it.
 for(const k of ['map_fragment','emissivemap_fragment'])C[k]=C[k].replace(/texture2D\( (\w+), (\w+) \)/g,'texture2D( $1, $2, gScreen.x )')
 // The instruments keep their colours the way a canvas does.
 C.map_fragment=C.map_fragment.replace('#ifdef DECODE_VIDEO_TEXTURE','#if defined(DECODE_VIDEO_TEXTURE)||defined(G_SRGB)')
 C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('#ifdef USE_ENVMAP','#ifdef USE_ENVMAP\nuniform sampler2D gEnvO;'+envGLSL).replace(/textureCubeUV\( envMap, envMapRotation \* (\w+), ([\w.]+) \)/g,'gEnvAt( $1, $2 )')
 C.clipping_planes_pars_vertex+=vertexPars
 C.clipping_planes_pars_fragment+=fragmentPars
 C.project_vertex=C.project_vertex.replace('gl_Position = projectionMatrix * mvPosition','gl_Position = gProj * mvPosition')+track
 C.beginnormal_vertex+=`
 #ifdef G_RIG
 {int k=int(part+.5)*3;objectNormal=vec3(dot(gBone[k].xyz,normal),dot(gBone[k+1].xyz,normal),dot(gBone[k+2].xyz,normal));}
 #endif
 `
 C.begin_vertex+=`
 #ifdef G_RIG
 {int k=int(part+.5)*3;vec4 p=vec4(position,1.);transformed=vec3(dot(gBone[k],p),dot(gBone[k+1],p),dot(gBone[k+2],p));}
 #endif
 `
 // Normal, roughness and a little colour variation share one texture: x, y, roughness, tint.
 C.roughnessmap_fragment=`
 #ifdef G_PACK
  vec2 gUv=vNormalMapUv;
  #ifdef G_WUV
   vec3 gSide=abs(cross(dFdx(gWorld),dFdy(gWorld)));gSide=gSide.y>gSide.x&&gSide.y>gSide.z?vec3(0.,1.,0.):gSide.x>gSide.z?vec3(1.,0.,0.):vec3(0.,0.,1.);gUv=(gSide.y>.5?gWorld.xz:gSide.x>.5?gWorld.zy:gWorld.xy)*G_WUV;
  #endif
  #ifdef G_OUV
   gUv=gPick(gObj*G_OUV,cross(dFdx(gObj),dFdy(gObj)));
  #endif
  vec4 gPacked=texture2D(normalMap,gUv,gScreen.x);
  float roughnessFactor=clamp(roughness*gPacked.b*2.,.03,1.);diffuseColor.rgb*=mix(1.,gPacked.a*2.,G_PACK);
 #else
 ${C.roughnessmap_fragment}
 #endif
 `
 C.normal_fragment_begin=C.normal_fragment_begin.replaceAll('getTangentFrame( - vViewPosition, normal,\n		#if defined( USE_NORMALMAP )\n			vNormalMapUv','getTangentFrame( - vViewPosition, normal,\n		#if defined( G_PACK )\n			gUv\n		#elif defined( USE_NORMALMAP )\n			vNormalMapUv')
 C.normal_fragment_maps=`
 #if defined(G_PACK)&&defined(USE_NORMALMAP_TANGENTSPACE)
  vec3 mapN=vec3(gPacked.xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=sqrt(max(.02,1.-dot(mapN.xy,mapN.xy)));
  #ifndef G_WUV
  normal=normalize(tbn*mapN);
  #endif
 #else
 ${C.normal_fragment_maps}
 #endif
 `
 C.emissivemap_fragment=`
 float emissiveMask=0.;
 ${C.emissivemap_fragment}
 #ifdef USE_EMISSIVEMAP
  emissiveMask=emissiveColor.r;
 #endif
 #ifdef STANDARD
 ${history}
 ${weathering}
  normal=mat3(gView)*gN;
  #ifndef G_CABIN
  #ifdef G_BAKE
  float gLit=0.;
  #else
  float gLit=gOn.y>0.?gSunlight(gWorld,gGeo)*gClouds(gWorld):1.;
  #endif
  gLit*=gMem.y;
  #else
  float gLit=G_CABIN;
  #endif
 #endif
 `
 // Walls and ground are flat: only round things need their gloss widened by their curve.
 C.lights_physical_fragment=C.lights_physical_fragment.replace(/vec3 dxy = max[^;]+;/,'#ifdef G_LAND\n vec3 dxy=vec3(0.);\n#else\n $&\n#endif')
 // All light on one surface in one go: the sun, the brightest flash nearby, the surroundings, what the
 // last frame saw mirrored here, and how much of it all this place is open to. The stock chunks stay for
 // scenes with lamps of other kinds.
 C.lights_fragment_begin='#if defined(STANDARD)&&defined(USE_ENVMAP)&&(NUM_DIR_LIGHTS==1)&&(NUM_POINT_LIGHTS==0)&&(NUM_SPOT_LIGHTS==0)&&(NUM_HEMI_LIGHTS==0)\n#define G_LIT\n#endif\n#ifdef G_LIT\n'+shading+'\n#else\n'+C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n		#if defined(STANDARD)&&(UNROLLED_LOOP_INDEX==0)\n		directLight.color*=gLit;\n		#endif')+'\n#endif'
 C.lights_fragment_maps='#ifndef G_LIT\n'+C.lights_fragment_maps+`
 #if defined(STANDARD)&&defined(RE_IndirectSpecular)
  iblIrradiance*=G_ENV;radiance*=G_ENV*mix(vec3(1.),gAmb.rgb,.7);iblIrradiance=mix(vec3(dot(iblIrradiance,vec3(.2126,.7152,.0722))),iblIrradiance,gAmb.a)*gAmb.rgb;
  #ifndef G_CABIN
  iblIrradiance*=gRoom;radiance*=gRoom;
  #endif
 #endif
#endif
 `
 C.lights_fragment_end='#ifndef G_LIT\n'+C.lights_fragment_end+'\n#endif\n'
 C.aomap_fragment=C.aomap_fragment+`
 #if defined(STANDARD)&&!defined(G_LIT)
 reflectedLight.indirectDiffuse*=gMem.x;reflectedLight.indirectSpecular*=gMem.x;
 #endif
 `
 C.fog_fragment=`
 #ifdef USE_FOG
 {
  #ifdef STANDARD
  vec4 air=gAirAt(-gV,gFar);
  #else
  vec4 air=gAir(gWorld);
  #endif
  #ifdef G_ADD
   gl_FragColor.rgb*=air.a;
  #else
   gl_FragColor.rgb=mix(air.rgb,gl_FragColor.rgb,air.a);
  #endif
 }
 #endif
 `
 const out=normal=>`
 #if defined(OPAQUE)||defined(G_SOLID)
  gOutN=vec4(gOct(${normal}),G_ROUGH,G_METAL);gOutV=vec4((gNow.xy/gNow.z-gPrev.xy/gPrev.z)*.5,0.,1.);
 #else
  gOutN=vec4(0.);gOutV=vec4(0.);
 #endif
 `
 const lit='\n#define G_ROUGH roughnessFactor\n#define G_METAL metalnessFactor\n',bare='\n#define G_ROUGH 1.\n#define G_METAL 1.\n'
 // Pictures and lamps keep a steady brightness on screen, whatever the eye adapts to.
 const steady='\n outgoingLight*=G_GLOW/max(1e-4,texture2D(gExpo,vec2(.5)).r);\n #include <opaque_fragment>'
 L.standard.fragmentShader=lit+L.standard.fragmentShader.replace('#include <dithering_fragment>',out('normal'))
 if(L.physical)L.physical.fragmentShader=lit+L.physical.fragmentShader.replace('#include <dithering_fragment>',out('normal'))
 L.basic.fragmentShader=bare+L.basic.fragmentShader.replace('#include <opaque_fragment>',steady).replace('#include <dithering_fragment>',out('vec3(0.,0.,1.)'))
 L.sprite.fragmentShader=bare+L.sprite.fragmentShader.replace('#include <opaque_fragment>',steady).replace(/\}\s*$/,'gOutN=vec4(0.);gOutV=vec4(0.);\n}')
 L.sprite.vertexShader=L.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;','gl_Position = projectionMatrix * mvPosition;\n	gWorld=cameraPosition+(mvPosition.xyz)*mat3(viewMatrix);gObj=vec3(0.);gNow=gPrev=vec3(0.,0.,1.);')
}
export const active=()=>gfx.on
