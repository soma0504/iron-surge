// The shared half of the renderer. Every material in the game, whichever file makes it, is
// extended here in one place: cascaded sun shadows, contact shadow and ambient occlusion,
// screen-space reflections, weathering, height fog, and the normal and motion buffers that
// the later passes need. Nothing in here is used by the CPU fallback.
import {T,gfx} from './parts.js'
const I=()=>new T.Matrix4()
export const G={
 gVP:{value:I()},gPVP:{value:I()},gShadow:{value:null},gShadowB:{value:null},gShadowC:{value:null},gSM:{value:[I(),I(),I()]},gTexel:{value:new T.Vector4()},gHist:{value:null},gRefl:{value:null},
 gHaze:{value:null},gEnvO:{value:null},gNoise:{value:null},gGrain:{value:null},gExpo:{value:null},gFog:{value:new T.Vector4(.001,.02,0,1)},gSun:{value:new T.Vector3(0,1,0)},gSunC:{value:new T.Color()},
 gScat:{value:new T.Vector4(.5,.7,0,0)},gMurk:{value:new T.Vector4()},gScreen:{value:new T.Vector4(0,1,1,1)},gFrame:{value:0},gTime:{value:0},
 gWeather:{value:new T.Vector4()},gOn:{value:new T.Vector4(1,1,1,1)},gFlash:{value:new T.Vector4()},gFlashC:{value:new T.Color()},
 gHall:{value:new T.Vector4()},gHallR:{value:new T.Vector4(1,0,0,1)},gHallC:{value:new T.Vector4()},
 gAmb:{value:new T.Vector4(1,1,1,.8)},gDimA:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]},gDimB:{value:[new T.Vector4(1,0,0,0),new T.Vector4(1,0,0,0),new T.Vector4(1,0,0,0)]}
}
export const noiseGLSL=`
float gIgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`
export const shadowGLSL=`
uniform sampler2D gShadow;uniform sampler2D gShadowB;uniform sampler2D gShadowC;uniform mat4 gSM[3];uniform vec4 gTexel;
float gTap(vec2 uv,float z){return step(z,textureLod(gShadow,uv,0.).r);}
float gTapB(vec2 uv,float z){return step(z,textureLod(gShadowB,uv,0.).r);}
float gTapC(vec2 uv,float z){return step(z,textureLod(gShadowC,uv,0.).r);}
// Three boxes of light follow the camera, each at its own scale and in a map of its own. The near one is
// drawn every frame, the wide ones now and then.
float gCascade(int i,vec3 c,vec2 rot,float spread,int taps){
 float s=0.,k=gTexel.x*spread;
 for(int n=0;n<taps;n++){
  float r=sqrt((float(n)+.5)/float(taps));vec2 d=mat2(rot.x,rot.y,-rot.y,rot.x)*vec2(cos(2.39996*float(n)),sin(2.39996*float(n)))*r*k,u=c.xy+d;
  if(i==0)s+=gTap(u,c.z);else if(i==1)s+=gTapB(u,c.z);else s+=gTapC(u,c.z);
 }
 return s/float(taps);
}
bool gIn(vec3 c){return all(greaterThan(c,vec3(.012,.012,0.)))&&all(lessThan(c,vec3(.988,.988,1.)));}
`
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
vec4 gAir(vec3 wp){
 vec3 d=wp-cameraPosition;float L=length(d);d/=max(L,1e-4);
 if(gMurk.a>0.)return vec4(gMurk.rgb*mix(.45,1.25,smoothstep(-.6,.8,d.y)),exp(-L*L*gMurk.a*gMurk.a));
 float h=gFog.y*d.y,o=abs(h)*L<1e-3?L:(1.-exp(-h*L))/h;float t=exp(-gFog.x*exp(-gFog.y*(cameraPosition.y-gFog.z))*o);
 t=mix(1.,t,smoothstep(6.,150.,L));
 vec3 haze=texture2D(gHaze,vec2(gTurn(d.xz),.5)).rgb;float mu=dot(d,gSun),g=gScat.y;
 float pq=1.+g*g-2.*g*mu,ph=(1.-g*g)/(pq*sqrt(pq))*.0796;
 return vec4(haze+gSunC*ph*gScat.x,t);
}
`
const vertexPars=`
uniform mat4 prevModelMatrix;uniform mat4 gVP;uniform mat4 gPVP;
varying vec3 gWorld;varying vec3 gNow;varying vec3 gPrev;varying vec3 gObj;
#ifdef G_RIG
uniform vec4 gBone[G_RIG*3];uniform vec4 gWas[G_RIG*3];attribute float part;
#endif
`
// Machines drawn in one piece (rig.js) bring the place of each plate, now and one frame ago.
const track=`
#ifdef G_RIG
{gWorld=transformed;gObj=position;vec4 ga=gVP*vec4(transformed,1.);gNow=ga.xyw;int k=int(part+.5)*3;vec4 p=vec4(position,1.);vec4 gb=gPVP*vec4(dot(gWas[k],p),dot(gWas[k+1],p),dot(gWas[k+2],p),1.);gPrev=gb.xyw;}
#else
{vec4 gw=modelMatrix*vec4(transformed,1.);gWorld=gw.xyz;gObj=transformed;vec4 ga=gVP*gw;gNow=ga.xyw;vec4 gb=gPVP*(prevModelMatrix*vec4(transformed,1.));gPrev=gb.xyw;}
#endif
`
const fragmentPars=`
layout(location=1) out highp vec4 gOutN;layout(location=2) out highp vec4 gOutV;
varying vec3 gWorld;varying vec3 gNow;varying vec3 gPrev;varying vec3 gObj;
uniform sampler2D gHist;uniform sampler2D gRefl;uniform sampler2D gHaze;uniform sampler2D gNoise;uniform sampler2D gGrain;uniform sampler2D gExpo;
uniform vec4 gFog;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform vec4 gMurk;uniform vec4 gScreen;uniform float gFrame;uniform float gTime;uniform vec4 gWeather;uniform vec4 gOn;uniform vec4 gFlash;uniform vec3 gFlashC;uniform vec4 gHall;uniform vec4 gHallR;uniform vec4 gHallC;uniform vec4 gAmb;uniform vec4 gDimA[3];uniform vec4 gDimB[3];
#ifndef G_ENV
#define G_ENV 1.
#endif
#ifndef G_GLOW
#define G_GLOW 1.
#endif
vec2 gOct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
${noiseGLSL}
#ifdef STANDARD
${shadowGLSL}
float gSunlight(vec3 wp,vec3 n){
 float ndl=dot(n,gSun);if(ndl<=0.)return 0.;
 float a=gIgn(gl_FragCoord.xy+5.588238*gFrame)*6.2831853;vec2 rot=vec2(cos(a),sin(a));float k=1.+2.*sqrt(1.-ndl*ndl);
 vec3 c=(gSM[0]*vec4(wp+n*gTexel.z*k,1.)).xyz;float s;
 #ifndef G_TAPS
 #define G_TAPS 5
 #endif
 if(gIn(c))s=gCascade(0,c,rot,2.1,G_TAPS);
 else{c=(gSM[1]*vec4(wp+n*gTexel.w*k,1.)).xyz;
  if(gIn(c))s=gCascade(1,c,rot,1.7,G_TAPS);
  else{c=(gSM[2]*vec4(wp+n*gTexel.w*4.2*k,1.)).xyz;if(!gIn(c))return 1.;vec2 e=abs(c.xy*2.-1.);s=mix(gCascade(2,c,rot,1.4,4),1.,smoothstep(.8,.97,max(e.x,e.y)));}}
 return s;
}
// Slow shadows of the clouds drifting over the field.
float gClouds(vec3 wp){
 // Under water the ripples overhead gather the light into a moving net.
 if(gMurk.a>0.){vec2 p=wp.xz+gSun.xz*wp.y*.6;float a=texture2D(gNoise,p*.021+vec2(gTime*.006,gTime*.004)).r,b=texture2D(gNoise,p*.027-vec2(gTime*.005,gTime*.007)).r;return .55+2.6*smoothstep(.055,0.,abs(a-b));}
 vec2 p=wp.xz-gSun.xz*(wp.y/max(.1,gSun.y));float c=texture2D(gNoise,p*.00034+vec2(gTime*.00042,gTime*.00021)).r;return 1.-gWeather.w*smoothstep(.5,.72,c);}
#endif
${airGLSL}
// Inside the hall nearest to the camera, light comes from strip lamps under the ceiling.
float gIndoors(vec3 p){if(gHallC.a<=0.)return 0.;vec2 q=p.xz-gHall.xy;q=vec2(q.x*gHallR.x-q.y*gHallR.y,q.y*gHallR.x+q.x*gHallR.y);vec2 e=gHall.zw-abs(q);return smoothstep(-.02,.12,min(e.x,e.y))*step(gHallR.z,p.y)*step(p.y,gHallR.w);}
// Rooms of the houses next to it only get what falls in through their windows.
float gGloom(vec3 p){float s=1.;for(int i=0;i<3;i++){vec4 a=gDimA[i],b=gDimB[i];if(b.w<-1e8)continue;vec2 q=p.xz-a.xy;q=vec2(q.x*b.x-q.y*b.y,q.y*b.x+q.x*b.y);vec2 e=a.zw-abs(q);float d=min(e.x,e.y);if(d>0.&&p.y>b.z&&p.y<b.w)s=.16+.60*exp(-d*.42);}return s;}
vec2 gPick(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;}
`
const history=`
// What the last frame knew about this very point: occlusion, contact shadow, reflection.
vec2 gLast=gPrev.xy/gPrev.z*.5+.5;vec4 gMem=vec4(1.,1.,0.,0.);bool gSeen=false;
if(gPrev.z>0.&&all(greaterThan(gLast,vec2(0.)))&&all(lessThan(gLast,vec2(1.)))){vec4 q=texture2D(gHist,gLast*gScreen.yz);gSeen=abs(q.b-gPrev.z)<gPrev.z*.06+.05;if(gSeen)gMem=q;}
gMem.xy=mix(vec2(1.),gMem.xy,gOn.x);
`
const weathering=`
vec3 gGeo=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
#ifndef G_CABIN
float gRoom=gGloom(gWorld+gGeo*.12),gHallIn=gIndoors(gWorld+gGeo*.12);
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
 { // Grit you can count at your feet; it melts into the tile a few steps away.
  vec3 k=abs(gGeo);vec2 q=k.y>k.x&&k.y>k.z?gWorld.xz:k.x>k.z?gWorld.zy:gWorld.xy;vec4 c=texture2D(gGrain,q*.83,-1.);vec2 e=(c.xy*2.-1.)*G_GRAIN;
  vec3 off=k.y>k.x&&k.y>k.z?vec3(e.x,0.,e.y):k.x>k.z?vec3(0.,e.y,e.x):vec3(e,0.);normal=normalize(normal+(viewMatrix*vec4(off,0.)).xyz);diffuseColor.rgb*=mix(1.,c.a*2.,min(1.,G_GRAIN*1.4));
 }
 #endif
 #if defined(G_TURF)&&defined(USE_COLOR)
 { // Where the ground is painted green, grass: clumps, dry tips, dark roots.
  float gr=smoothstep(.004,.05,vColor.g-max(vColor.r,vColor.b))*smoothstep(.35,.75,gGeo.y);
  vec2 p=gWorld.xz;vec4 c=texture2D(gNoise,p*.19+a.rg*.4,-1.2),d=texture2D(gNoise,vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*.31,-1.2),e=texture2D(gNoise,p*.0133,-1.5);
  if(gr>0.){
   float blade=max(c.a,d.a),clump=smoothstep(.36,.66,c.r*.6+d.g*.45);vec3 dry=vec3(.36,.30,.155),wet_=vec3(.085,.125,.04);
   vec3 t=mix(wet_,vec3(.165,.20,.07),clump);t=mix(t,dry,smoothstep(.50,.74,e.g*.75+c.g*.35));t*=.42+1.15*blade*blade;
   diffuseColor.rgb=mix(diffuseColor.rgb,t,gr*.86);roughnessFactor=mix(roughnessFactor,.88,gr);vec3 off=vec3(c.a-d.a,0.,c.b-d.g)*.75;normal=normalize(mix(normal,(viewMatrix*vec4(gGeo,0.)).xyz,gr*.75));normal=normalize(normal+(viewMatrix*vec4(off*gr,0.)).xyz);}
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
 vec3 up_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(mix(normal,up_,pool));metalnessFactor*=1.-pool;
 #endif
 #ifdef G_FROST
 float cap=smoothstep(.55,.86,gGeo.y+(b.r-.5)*.5)*gWeather.y*gOpen;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),cap);roughnessFactor=mix(roughnessFactor,.62,cap);metalnessFactor*=1.-cap;
 #endif
}
#endif
#ifdef G_LEAF
{ // Needles: a ragged outline, light caught by the tips and dark gaps between the boughs.
 vec2 q=vec2(dot(gWorld.xz,vec2(.71,.70)),gWorld.y);vec4 a=texture2D(gNoise,q*.23),b=texture2D(gNoise,vec2(dot(gWorld.xz,vec2(-.70,.71)),gWorld.y)*.37);
 float needle=a.a*.5+b.a*.5,edge=abs(dot(gGeo,normalize(cameraPosition-gWorld)));if(edge<(1.-needle)*.62-.08)discard;
 float deep_=smoothstep(.30,.62,needle*.7+a.r*.35);diffuseColor.rgb*=mix(vec3(.34,.42,.40),vec3(1.38,1.32,1.02),deep_);
 vec3 off=vec3(a.a-b.a,(needle-.4)*.8,b.r-a.g)*1.1;normal=normalize(normal+(viewMatrix*vec4(off,0.)).xyz);roughnessFactor=.8;
}
#endif
#ifdef G_WATER
{ // Two trains of ripples over a slow swell; the sea turns to a mirror at a flat angle.
 vec2 p=gWorld.xz;float far=length(gWorld-cameraPosition);vec2 n1=texture2D(normalMap,p*.021+vec2(gTime*.011,gTime*.006)).xy*2.-1.,n2=texture2D(normalMap,vec2(p.y,-p.x)*.057+vec2(-gTime*.017,gTime*.013)).xy*2.-1.,n3=texture2D(normalMap,p*.0043+gTime*.0016).xy*2.-1.;
 vec2 s=(n1*.55+n2*.45*smoothstep(260.,30.,far)+n3*.8)*mix(.30,.07,smoothstep(40.,900.,far));vec3 w=normalize(vec3(-s.x,1.,-s.y));if(!gl_FrontFacing)w=-w;normal=normalize((viewMatrix*vec4(w,0.)).xyz);
 float fr=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),5.);roughnessFactor=.05+.10*smoothstep(100.,900.,far);metalnessFactor=0.;
 #ifdef USE_COLOR_ALPHA
 float shore=vColor.a,foam=smoothstep(.52,.78,texture2D(gNoise,p*.09+n1*.05+gTime*.004).r+(1.-smoothstep(.0,.40,shore))*.62-.18)*(1.-smoothstep(.30,.52,shore))*step(.004,shore);
 diffuseColor.rgb=mix(diffuseColor.rgb*.42,vec3(.86,.9,.9),foam);roughnessFactor=mix(roughnessFactor,.7,foam);diffuseColor.a=max(mix(diffuseColor.a,1.,fr),foam*.9)*smoothstep(0.,.05,shore);
 #else
 diffuseColor.rgb*=.42;
 #endif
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
 float grime=smoothstep(.45,.9,a.a*.6+b.g*.5);
 diffuseColor.rgb*=1.-.34*grime;diffuseColor.rgb*=1.+(b.g-.5)*.22;roughnessFactor=clamp(roughnessFactor+(c.g-.5)*.26+grime*.16,.08,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.31),chip*G_CHIP);metalnessFactor=mix(metalnessFactor,.92,chip*G_CHIP);roughnessFactor=mix(roughnessFactor,.36,chip*G_CHIP);
 vec3 t1=dFdx(gObj),t2=dFdy(gObj);
}
#endif
`
let ready=false
export let cubeGLSL=''
export function install({ShaderChunk:C,ShaderLib:L}){
 if(ready)return;ready=true;cubeGLSL=C.cube_uv_reflection_fragment
 T.Material.prototype.onBeforeCompile=function(shader){for(const k in G)shader.uniforms[k]??=G[k]}
 // Fewer pixels are drawn than shown, so textures are read a little sharper to make up for it.
 for(const k of ['map_fragment','emissivemap_fragment'])C[k]=C[k].replace(/texture2D\( (\w+), (\w+) \)/g,'texture2D( $1, $2, gScreen.x )')
 // The instruments keep their colours the way a canvas does.
 C.map_fragment=C.map_fragment.replace('#ifdef DECODE_VIDEO_TEXTURE','#if defined(DECODE_VIDEO_TEXTURE)||defined(G_SRGB)')
 C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('#ifdef USE_ENVMAP','#ifdef USE_ENVMAP\nuniform sampler2D gEnvO;'+envGLSL).replace(/textureCubeUV\( envMap, envMapRotation \* (\w+), ([\w.]+) \)/g,'gEnvAt( $1, $2 )')
 C.clipping_planes_pars_vertex+=vertexPars
 C.clipping_planes_pars_fragment+=fragmentPars
 C.project_vertex+=track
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
   gUv=gPick(gWorld*G_WUV,cross(dFdx(gWorld),dFdy(gWorld)));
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
  vec3 mapN=vec3(gPacked.xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=sqrt(max(.02,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);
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
  #ifndef G_CABIN
  float gLit=gOn.y>0.?gSunlight(gWorld,gGeo)*gClouds(gWorld):1.;
  gLit*=gMem.y;
  #else
  float gLit=G_CABIN;
  #endif
 #endif
 `
 C.lights_fragment_begin=C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n		#if defined(STANDARD)&&(UNROLLED_LOOP_INDEX==0)\n		directLight.color*=gLit;\n		#endif')
  // One passing light for the brightest flash nearby: a shot, a burst, a blast.
  .replace('#if ( NUM_RECT_AREA_LIGHTS > 0 )','#if defined(STANDARD)&&defined(RE_Direct)\n if(gFlash.w>0.){vec3 fl=(viewMatrix*vec4(gFlash.xyz,1.)).xyz-geometryPosition;float fd=length(fl);if(fd<gFlash.w){directLight.direction=fl/fd;directLight.color=gFlashC*pow2(saturate(1.-pow4(fd/gFlash.w)))/(1.+fd*fd*.02);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}\n#endif\n#if ( NUM_RECT_AREA_LIGHTS > 0 )')
 C.lights_fragment_maps+=`
 #if defined(STANDARD)&&defined(RE_IndirectSpecular)
  iblIrradiance*=G_ENV;radiance*=G_ENV*mix(vec3(1.),gAmb.rgb,.7);iblIrradiance=mix(vec3(dot(iblIrradiance,vec3(.2126,.7152,.0722))),iblIrradiance,gAmb.a)*gAmb.rgb;
  #ifndef G_CABIN
  iblIrradiance*=gRoom;radiance*=gRoom;
  {float in_=gHallIn;if(in_>0.){vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix),wr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
   iblIrradiance=mix(iblIrradiance,PI*gHallC.rgb*(.70+.30*wn.y),in_);
   vec3 rd=gHallC.rgb*.34;if(wr.y>.02){float up_=gHallC.a,h=up_-mod(gWorld.y-gHallR.z,up_);vec2 c=gWorld.xz+wr.xz*(h/wr.y)-gHall.xy;float w=.08+material.roughness*2.2;vec2 a=abs(fract(c*vec2(.25,.125)+.5)-.5)*vec2(4.,8.);rd+=gHallC.rgb*(5.5/(1.+w*3.5))*smoothstep(w+.18,.0,a.x-.1)*smoothstep(w+.4,.0,a.y-1.1)*exp(-h/wr.y*.05);}
   radiance=mix(radiance,rd,in_);}}
  #endif
  {float gr=material.roughness;if(gSeen&&gOn.z>0.&&gr<.6){vec4 q=texture2D(gRefl,gLast*gScreen.yz);radiance=mix(radiance,q.rgb,q.a*gOn.z*(1.-smoothstep(.34,.6,gr)));}}
 #endif
 `
 C.aomap_fragment=C.aomap_fragment+`
 #ifdef STANDARD
 {float o=gMem.x;vec3 al=material.diffuseColor,x=2.0404*al-.3324,y=-4.7951*al+.6417,z=2.7552*al+.6903;
  reflectedLight.indirectDiffuse*=max(vec3(o),((o*x+y)*o+z)*o);
  float nv=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectSpecular*=saturate(pow(nv+o,exp2(-16.*material.roughness-1.))-1.+o);}
 #endif
 `
 C.fog_fragment=`
 #ifdef USE_FOG
 {vec4 air=gAir(gWorld);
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
