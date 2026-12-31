// The launch, played live: the pilot runs aboard, the machine wakes, walks to the catapult and leaves. It is
// drawn by the game itself, so machine, weapons, suit and cockpit are the ones the player has chosen.
import {T,v,up,TAU,clamp,mix,ease,group,mesh,flat} from './parts.js'
import {G} from './gfx.js'
import {SKIES} from './sky.js'
import {blast} from './blast.js'
import {drive} from './kinetics.js'
import {previewPilot,gait} from './gait.js'
import {Tread,plan} from './tread.js'
import {suits,weaponFor,eyeOf} from './roles.js'
import {noise} from './terrain.js'
import {aura} from './aura.js'
import {Rig} from './rig.js'
import {hangar,tunnel,cliff,MOUTH,Lamp} from './stage.js'

// E: what the engine lends (render.js). Everything is given back by leave().
export function cinema(E){
 const {renderer,pipe,heavens,player:me,pit,seat,rider,hero,assemble,makePilot,skin}=E,pmrem=heavens.pmrem,cam=new T.PerspectiveCamera(40,1.6,.3,900)
 // A dim, even haze for places without a sky.
 const hazeOf=(r,g,b)=>{const t=new T.DataTexture(new Float32Array([r,g,b,1,r,g,b,1]),2,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t}
 function roomLight(list,wall,floor,roof){
  const s=new T.Scene(),cube=new T.BoxGeometry(),put=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(cube,new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{c:{value:new T.Vector3(...c)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform vec3 c;out vec4 O;void main(){O=vec4(c,1.);}'}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)}
  put(wall,0,0,0,40,20,40);put(floor,0,-9.8,0,39,.1,39);put(roof,0,9.8,0,39,.1,39);for(const q of list)put(...q);const map=pmrem.fromScene(s,.02,.1,90).texture;for(const o of s.children)o.material.dispose();cube.dispose();return map
 }
 // The shots are framed for 16:9. A narrower screen sees a little more above and below instead of less at the sides.
 const wide=()=>clamp(1.74/cam.aspect,1,1.2)
 const at=(p,t,fov=40,near=.3,far=900,roll=0)=>{const f=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*wide());cam.position.set(...p);cam.up.set(0,1,0);cam.lookAt(...t);if(roll)cam.rotateZ(roll);if(cam.fov!==f||cam.near!==near||cam.far!==far){cam.fov=f;cam.near=near;cam.far=far;cam.updateProjectionMatrix()}}
 const shake=(k,t)=>{cam.position.x+=k*(Math.sin(t*61)+.6*Math.sin(t*97+1));cam.position.y+=k*(Math.sin(t*73+2)+.6*Math.sin(t*113));cam.rotateZ(k*.02*Math.sin(t*47))}
 let ROLE=0,WEAPON=0,still={},base=1,dry=false,clock=0,fade=0,hit=-9,owed={}
 // ---- hangar
 const deck=new T.Scene();deck.fog=new T.FogExp2(0,.001);const hall=hangar(deck),dust=blast(deck,260,160)
 deck.environment=roomLight([[[5,5.4,5.8],0,9,-6,16,.2,1.2],[[5,5.4,5.8],0,9,4,16,.2,1.2],[[4.6,2.2,.8],18,-2,-4,.2,6,3],[[4.6,2.2,.8],-18,0,3,.2,5,3],[[2.4,3,3.6],0,2,-18,9,7,.2]],[.05,.055,.06],[.075,.075,.075],[.03,.034,.04]);deck.environmentIntensity=1
 dust.uni.uSky.value.setRGB(.16,.18,.2);dust.uni.uLow.value.setRGB(.12,.10,.08);dust.place(()=>0,[.3,.29,.27],dust.uni.uSky.value,dust.uni.uLow.value)
 const hazeIn=hazeOf(.030,.034,.040)
 const quiet=()=>{G.gMurk.value.set(0,0,0,0);G.gHallC.value.set(0,0,0,0);G.gWeather.value.set(0,0,0,0);G.gAmb.value.set(1,1,1,1);for(const q of G.gDimB.value)q.w=-1e9}
 function indoors(k=1){quiet();G.gHaze.value=hazeIn;G.gFog.value.set(.010,.012,0,1);G.gScat.value.set(.10,.55,0,0);G.gSun.value.set(-.42,.82,-.40).normalize();G.gSunC.value.setRGB(3.4*k,3.3*k,3.2*k,T.LinearSRGBColorSpace)}
 const mates=[0,1].map(i=>{const m=assemble(deck,false,true);m.shade.visible=false;m.root.position.set(i?27.5:-29,0,i?4:6);m.root.rotation.y=i?.5:-.55;return m})
 const crew=Array.from({length:6},(_,i)=>{const p=makePilot(deck,1);p.wear(skin(i%3===1?'s-dust':'s-crew','suit'),null);return p})
 // Deck crew carry lit wands.
 const wand=flat(0xff7a26,{glow:9}),stick=new T.CylinderGeometry(.022,.028,.42,8)
 crew.forEach(p=>{p.wands=[p.j.handR,p.j.handL].map(h=>{const o=mesh(h,stick,wand,0,.02,-.24);o.rotation.x=-1.4;return o})})
 const walker=(p,parent,x,z,y,yaw,t,mode='idle',arms=true,wands=false,extra={})=>{if(p.root.parent!==parent)parent.add(p.root);p.root.visible=true;p.root.position.set(x,y,z);p.root.rotation.set(0,yaw,0);if(dry)return;const far=p.root.localToWorld(P0.set(0,1,0)).distanceTo(cam.position);p.detail(p===hero?far>9?1:0:far>17?2:1);p.pose({...previewPilot({},t,mode,0),arms,...extra},t);p.j.pack.visible=p===hero;if(p.wands)for(const o of p.wands)o.visible=wands},P0=v()
 // Guide lights swung in, held out, or waved on.
 const guide=(t,k)=>{const w=Math.sin(t*5.2+k);return [[.42+.10*w,.42+.34*w,-.34,-.9+.8*w,0,-.3],[-.42-.10*w,.42+.34*w,-.34,-.9+.8*w,0,.3]]}
 const nobody=()=>{hero.root.visible=false;for(const p of crew)p.root.visible=false}
 const stand=(o={})=>{if(!dry)me.pose({...still,...o})},glowing=()=>new Set([me.mat,...me.coats])
 const eyes=k=>{const e=base*k*[1,3.4,1.3,1][ROLE];for(const m of glowing())m.emissiveIntensity=e;if(rig)for(const m of rig.skins.values())m.emissiveIntensity=e}
 const put=(parent,x=0,y=0,z=0,ry=0)=>{if(me.root.parent!==parent)parent.add(me.root);me.root.visible=true;me.root.position.set(x,y,z);me.root.rotation.set(0,ry,0)}
 const D=drive(),steps=new Tread()
 const act=(o={},p={})=>{Object.assign(D,drive(),{fore:1,gaitF:1},o);stand({drive:D,jet:D.thrust>.1,run:0,...p})}
 // ---- tunnel and cliff, turned so that the morning sun stands in front of the gate
 const pass2=new T.Scene();pass2.fog=new T.FogExp2(0,.001);const tg=group(pass2),TH=(74-9)*Math.PI/180;tg.rotation.y=TH;tg.updateMatrixWorld(true)
 const tun=tunnel(tg),wall=group(tg);cliff(wall,noise);const smoke=blast(pass2,300,240)
 const envIn=roomLight([[[4.6,5,5.4],0,9,0,3,.2,30],[[4.4,2.5,1.0],18,0,0,.2,4,30],[[4.4,2.5,1.0],-18,0,0,.2,4,30]],[.045,.05,.055],[.05,.05,.052],[.03,.033,.036])
 const TL=[[0xffb070,700,9,11,8],[0xffb070,600,-9,11,-26],[0xcfe4ff,600,0,23,-12],[0x9fd0ff,0,0,6,14],[0xff3018,0,0,19,-40],[0xffc48a,500,0,12,-62],[0xdfe8ff,500,0,15,-92]].map(([c,I,x,y,z])=>{const l=new Lamp(c,I,90);l.position.set(x,y,z);tg.add(l);return l}),jetLight=TL[3],lampLight=TL[4]
 const sky=SKIES[1],lowSun=v(0,0,-1).applyAxisAngle(up,TH).applyAxisAngle(up,-2.2*Math.PI/180);lowSun.y=Math.tan(5.6*Math.PI/180);lowSun.normalize()
 const hazeTex=new T.DataTexture(new Uint16Array(64*4),64,1,T.RGBAFormat,T.HalfFloatType);hazeTex.wrapS=T.RepeatWrapping;hazeTex.magFilter=hazeTex.minFilter=T.LinearFilter
 const mouthward=v(0,0,-1).applyAxisAngle(up,TH)
 function inTunnel(open,sunk=1){
  const d=hazeTex.image.data,az=Math.atan2(mouthward.z,mouthward.x)/TAU+.5
  for(let i=0;i<64;i++){let q=Math.abs((i+.5)/64-az);q=Math.min(q,1-q);const k=Math.exp(-q*q*420)*open;for(const [n,c] of [.030+1.0*k,.033+.84*k,.038+.68*k,1].entries())d[i*4+n]=T.DataUtils.toHalfFloat(c)}hazeTex.needsUpdate=true
  quiet();G.gHaze.value=hazeTex;G.gFog.value.set(.0085,.006,0,1)
  G.gScat.value.set(.20,.60,0,0);G.gSun.value.copy(lowSun);G.gSunC.value.setRGB(...sky.color.map(x=>x*1.25*sunk),T.LinearSRGBColorSpace);pass2.environment=envIn;pass2.environmentIntensity=1
  smoke.uni.uSky.value.setRGB(.16,.17,.18);smoke.uni.uLow.value.setRGB(.10,.08,.06)
  wall.visible=false;heavens.mesh.visible=true;TL[0].intensity=700;TL[1].intensity=600;TL[2].intensity=600;TL[5].intensity=TL[6].intensity=520
 }
 function outdoors(){
  quiet();G.gHaze.value=heavens.hazeRT.texture;G.gFog.value.set(.00062,.0022,-60,1);G.gWeather.value.set(0,0,0,.2);G.gScat.value.set(.42,.7,0,0);G.gSun.value.copy(sky.dir);G.gSunC.value.setRGB(...sky.color,T.LinearSRGBColorSpace);G.gAmb.value.set(1,1,1,.8)
  pass2.environment=heavens.env;pass2.environmentIntensity=sky.env;const e=sky.env/Math.PI,low=heavens.uni.uGround.value;smoke.uni.uSky.value.setRGB(1.9*e,2.5*e,3.2*e);smoke.uni.uLow.value.setRGB(low.r*e*2,low.g*e*2,low.b*e*2)
  wall.visible=true;for(const l of TL)l.intensity=0
 }
 const W3=(x,y,z)=>v(x,y,z).applyMatrix4(tg.matrixWorld)
 const lat=(p,t,fov,near=.3,far=900,roll=0)=>at(W3(...p).toArray(),W3(...t).toArray(),fov,near,far,roll)
 // ---- cockpit
 const cab=new T.Scene();cab.fog=new T.FogExp2(0,.001)
 cab.environment=roomLight([[[.9,1.0,1.1],0,9,0,10,.2,10]],[.012,.014,.017],[.012,.012,.013],[.012,.014,.016])
 // With the screens on, their light fills the cabin and stands in the visor.
 const envCab=cab.environment,envLit=roomLight([[[.9,1.0,1.1],0,9,0,10,.2,10],[[2.0,2.9,3.2],0,1.5,-17,9,4.4,.2],[[.9,1.4,1.6],-15,1.5,-9,.2,4.4,9],[[.9,1.4,1.6],15,1.5,-9,.2,4.4,9]],[.012,.014,.017],[.012,.012,.013],[.012,.014,.016])
 const CL=[0xfff0d8,0x9ff0ff,0xff3a1c,0xffc890].map(c=>new Lamp(c,0,8)),[hatchL,screenL,redL,sideL]=CL
 const U={role:0,hp:1,max:1,shield:100,energy:100,heat:0,jam:false,brace:false,cloaked:false,servicing:false,yaw:0,pitch:0,vel:v(),p:v(),recoil:0,forward:0,strafe:0,turn:0,guard:0,jet:false,air:false}
 const panel=(o={})=>{Object.assign(U,{forward:0,strafe:0,energy:100,vel:v(),p:v()},o.me||{});if(!dry)pit.display({film:true,powered:false,shutter:1,boot:-1,time:0,night:false,enemies:[],range:300,gun:weaponFor(ROLE,suits[ROLE].slots[0]),weapon:suits[ROLE].slots[0],...o,me:U},o.force)}
 const glowSeat=()=>{}
 const cabin=(scene,x,y,z,ry=0,lit=false)=>{if(scene===cab)cab.environment=lit?envLit:envCab;if(pit.rig.parent!==scene)scene.add(pit.rig);pit.rig.visible=seat.root.visible=rider.root.visible=true;pit.rig.scale.x=1;pit.rig.position.set(x,y,z);pit.rig.rotation.set(0,ry,0);pit.shell.position.z=-.212;for(const o of [pit.shell,seat.root,rider.root])o.matrixAutoUpdate=true;seat.aft.visible=true;if(!dry)seat.step(U,step)}
 const hands=(rk,lk=0)=>{const S=pit.sticks,mk=(st,to,k)=>({position:st.position.clone().lerp(to,k),quaternion:st.quaternion.clone().slerp(new T.Quaternion().setFromEuler(new T.Euler(-.9,0,0)),k)});return [mk(S[0],v(-.355,-.44,-.52),lk),mk(S[1],v(.60,-.47,-.37),rk)]}
 const inPit=(p,t,fov,near=.03,roll=0)=>{pit.rig.updateMatrixWorld(true);at(v(...p).applyMatrix4(pit.rig.matrixWorld).toArray(),v(...t).applyMatrix4(pit.rig.matrixWorld).toArray(),fov,near,pit.rig.parent===cab?60:900,roll)}
 const lamps=(a,b,c,d)=>{hatchL.intensity=a;screenL.intensity=b;redL.intensity=c;sideL.intensity=d}
 hatchL.position.set(.1,.5,-1.9);screenL.position.set(0,.02,-.85);redL.position.set(.5,-.2,-.45);sideL.position.set(-1.1,.5,.2)
 // ---- shared by the shots
 const look={tint:[1.02,1,.97],lift:[-.002,0,.004],sat:.98,contrast:1.12},lookCab={tint:[.98,1,1.02],lift:[0,.001,.004],sat:1,contrast:1.12}
 const suns=new Map([deck,pass2,cab].map(s=>{const l=new T.DirectionalLight(0xffffff,1);s.add(l,l.target);return [s,l]}))
 const halls=[];deck.traverse(o=>{if(o.isLamp)halls.push(o)});const airs=new Map([deck,pass2].map(s=>[s,aura(s)]))
 let rig=null,rigs=[],step=.016
 // Up to eight lamps burn in a set.
 function burn(scene){
  const all=[...(scene===deck?halls:scene===pass2?TL:[]),...(pit.rig.parent===scene&&pit.rig.visible?CL:[])];let n=0
  for(const l of all){if(l.intensity<.002||n>7)continue;l.updateWorldMatrix(true,false);const e=l.matrixWorld.elements,k=l.intensity;G.gLampP.value[n].set(e[12],e[13],e[14],l.reach);G.gLampC.value[n].set(l.color.r*k,l.color.g*k,l.color.b*k,0);n++}
  G.gLampN.value.x=n
 }
 function draw(scene,t,dt,o={}){
  const d=scene===pass2?smoke:scene===deck?dust:null;if(d)d.update(dt,cam)
  if(dry)return
  const key=suns.get(scene);if(scene===cab){G.gSunC.value.setRGB(0,0,0);quiet();G.gHaze.value=hazeIn;G.gFog.value.set(.010,.012,0,1);G.gScat.value.set(0,.5,0,0)}key.position.copy(G.gSun.value).multiplyScalar(200);key.color.copy(G.gSunC.value)
  d?.shine();burn(scene)
  const air=airs.get(scene);if(air){air.begin(cam.position);if(me.root.parent===scene)air.mech(me,clock);if(hero.root.parent===scene&&hero.root.visible)air.crew(hero,E.suit(),null,clock);air.end(clock)}
  const list=scene===cab?null:rigs;if(list)for(const r of list)if(r.root.parent!==scene)r.body.visible=false;else if(r.body.parent!==scene)scene.add(r.body)
  const {crisp,...more}=o
  pipe.render(scene,cam,{rigs:list?.filter(r=>r.root.parent===scene),local:.2,time:clock,dt,sky:scene===pass2?heavens:null,span:scene===pass2?[20,64,230]:[16,40,110],front:pit.crisp(!!crisp),key:.15,expoMin:.03,expoMax:1.1,motion:.5,grade:scene===cab?lookCab:look,bloom:.06,vignette:1.1,flare:false,sunlit:scene!==cab,...more})
 }
 const drip=(name,rate,dt,f)=>{owed[name]=(owed[name]||0)+rate*dt;while(owed[name]>1){owed[name]--;f()}}
 const J=(a=1)=>(Math.random()*2-1)*a
 const steam=(d,x,y,z,o={})=>{const g=.42+Math.random()*.16;d.puff(x,y,z,{size:.25,grow:2.4,life:1.1+Math.random()*.8,vx:0,vy:1.2,vz:0,drag:1.8,rise:1,a:.42,tone:[g,g,g*1.02],...o})}
 const chest=[12.9,-2.4]
 // The run over the bridge: one unbroken stride through both shots, driven by the
 // ground covered, so the boots grip the grating.
 const RUNWAY=Math.hypot(16.6,15.4),PACE=5.01
 const dash=(u,t)=>walker(hero,deck,mix(-16.6,0,u),mix(-18.7,-3.3,u),11.2,Math.PI+.82,t,'run',true,false,{strideSpeed:PACE,cycle:(4.097+u*RUNWAY/gait(PACE).length)%1})
 const shots={},SH=[];const shot=(name,dur,fn)=>{SH.push([name,dur]);shots[name]=fn};
 // 1. The cage. Crew at work; the pilot is already on the bridge.
 shot('cage',2.4,(t,dt,k)=>{
  indoors();put(deck);eyes(0);stand({open:1,time:3});hall.swing(0);hall.cables.visible=true;nobody()
  dash(.52-(2.4-t)*PACE/RUNWAY,t)
  walker(crew[0],deck,8.6-t*1.75,-23,0,Math.PI/2,t,'walk');walker(crew[1],deck,-3.2,-13.6,0,Math.PI+.5,t+2,'idle',[[.24,.06,-.34],[-.2,.02,-.36]]);walker(crew[2],deck,-10.5,2.2,4,-1.4,t+1,'idle');walker(crew[3],deck,10.9,-3.2,7.8,1.9,t+4,'walk',true,false,{cycle:0,pace:0});walker(crew[4],deck,-12.2+t*1.75,-17,0,-Math.PI/2,t+3,'walk');walker(crew[5],deck,11.4,-20.5,0,.9,t+5,'idle',[[.22,.1,-.3],[-.22,.1,-.3]])
  drip('a',7,dt,()=>steam(dust,-2.6+J(.3),13.4,3.2,{vx:-2.6,vy:.6,vz:-1.2,grow:3}));drip('b',5,dt,()=>steam(dust,7.2,1.0,7+J(.4),{vx:-1.5,vy:1.6,grow:3.4}))
  const e=ease(k*.9+.05);at([mix(12.6,8.8,e),mix(1.4,3.6,e),mix(-34,-31.5,e)],[mix(.6,-3.0,e),mix(8.4,9.9,e),0],mix(40,39,e));draw(deck,t,dt,{expoMax:.7})
 })
 // 2. Behind the pilot, up the bridge towards the open hatch.
 shot('bridge',2.1,(t,dt,k)=>{
  indoors();put(deck);eyes(0);stand({open:1,time:4});hall.swing(0);nobody()
  const u=mix(.52,.985,k),X=u=>mix(-16.6,0,u),Z=u=>mix(-18.7,-3.3,u);dash(u,t+2.4)
  walker(crew[2],deck,-10.4,1.6,11.2,.2,t,'idle',[[.34,.62,-.1,-1.6],[-.22,.0,-.24]]);walker(crew[3],deck,10.4,-3,7.8,1.9,t+4,'idle')
  drip('a',6,dt,()=>steam(dust,-2.4+J(.3),14.6,-.4,{vx:-1.4,vy:1.4,vz:-1}))
  const c=mix(.30,.705,k);at([X(c)-.75+.02*Math.sin(t*17),13.0+.035*Math.sin(t*22),Z(c)-.15],[X(u)+.35,mix(12.9,13.15,k),Z(u)+2.6],mix(46,43,k),.1);draw(deck,t,dt,{expoMax:.75})
 })
 // 3. Inside. The pilot drops into the seat, the light from the hatch narrows and goes.
 shot('seat',1.6,(t,dt,k)=>{
  cabin(cab,0,0,0);panel({shutter:0,time:t});const s=1-ease(t/.55),shut=.52*ease((t-1.0)/.7)
  rider.root.position.set(0,.34*s,-.22*s);rider.root.rotation.set(-.12*s,0,0);U.pitch=-.25*s+.12*ease((t-1.1)/.5);U.turn=.5*Math.sin(t*2.4)*(1-shut);rider.pose(U,t,true,hands(0));U.turn=U.pitch=0
  glowSeat(.05);lamps(26*(1-shut)**1.5+.05,.06,.16+.2*shut,1.6*(1-shut));hatchL.position.set(.1,.75-.5*shut,-1.75)
  inPit([mix(.42,.36,k),mix(.10,.05,k),-1.0],[.02,-.27,-.1],56);draw(cab,t,dt,{expoMax:.75,key:.12})
 })
 // 4. The hatch comes down.
 shot('hatch',1.3,(t,dt,k)=>{
  indoors();put(deck);eyes(0);const c=ease((t-.08)/.78);stand({open:1-c,time:5});hall.swing(.34+ease(t/1.8)*.4);hall.cables.visible=true;nobody()
  if(t>.8&&t<1.05)for(const s of [-1,1])for(let i=0;i<3;i++)steam(dust,s*(ROLE?1.1+Math.random()*.2:.46),(ROLE?12.6:12.3)+J(ROLE?1:.5),ROLE?-2.9:-1.95,{vx:s*(5+J(1.5)),vy:J(.8),vz:-.6+J(.5),size:.07,grow:.7+Math.random()*.5,life:.25+Math.random()*.35,a:.22})
  at([mix(-3.0,-1.9,k),mix(12.1,12.5,k)+(ROLE?0:.9),mix(-10.6,-10.0,k)],[.0,ROLE?13.35:12.95,-1.6],37);if(t>.84&&t<1.05)shake(.02,t);draw(deck,t,dt,{expoMax:.8})
 })
 // 5. The switch.
 shot('power',1.3,(t,dt,k)=>{
  cabin(cab,0,0,0);const on=t>.72;panel({boot:on?t-.72:-1,time:t});rider.root.position.set(0,0,0);rider.root.rotation.set(0,0,0);const r=ease(t/.5),p=on?1-.7*ease((t-.9)/.4):r;U.turn=0;rider.pose(U,t,true,hands(p))
  glowSeat(on?.05+.5*ease((t-.8)/.3):.05);lamps(0,on?1.3*ease((t-.72)/.2)*(t<.8?.4:1):.03,on?.15:.8,.12);redL.position.set(.62,-.30,-.62)
  inPit([mix(.05,.10,k),mix(.06,.02,k),mix(-.16,-.22,k)],[.60,-.42,-.76],50);draw(cab,t,dt,{expoMax:.75,key:.12,focus:.72,aperture:.02,maxBlur:.006})
 })
 // 6. What the pilot sees: the check runs, then the cameras come on.
 shot('boot',3.9,(t,dt,k)=>{
  indoors(.9);put(deck);me.root.visible=false;hall.swing(1);hall.cables.visible=false;nobody()
  walker(crew[0],deck,-6.4,-24,0,Math.PI-.25,t,'idle',guide(t,0),true);walker(crew[5],deck,6.6,-25,0,Math.PI+.25,t+.3,'idle',guide(t,.4),true);walker(crew[4],deck,2.5,-34,0,Math.PI,t,'idle',[[.26,.62,-.12,-1.6],[-.26,.62,-.12,-1.6]],true)
  const b=.30+t*1.36,E=eyeOf(U);cabin(deck,0,E,-1.61);panel({boot:b,time:t,powered:b>5.5});rider.root.visible=seat.root.visible=false;lamps(0,.35+.5*ease((b-1.7)/.3)+.9*ease((b-3.6)/.9),.0,.0)
  const y=mix(-.13,-.03,ease(t/1.6)),fix=lens(66);cam.position.set(0,E,-1.61);cam.rotation.set(y,.012*Math.sin(t*.9),0,'YXZ');fix();draw(deck,t,dt,{expoMax:.9,key:.13,sunlit:b>3.5,crisp:true})
  rider.root.visible=seat.root.visible=true
 })
 function lens(base){ // the cabin keeps its own lens while the picture on the screens is wider, as in the game
  const k=1.36,W=cam.aspect,open=k*Math.tan(base*wide()*Math.PI/360),rise=.15;pit.shell.position.z=-.212;pit.shell.matrixAutoUpdate=false
  cam.up.set(0,1,0);cam.fov=360/Math.PI*Math.atan(open);cam.near=.045;cam.far=900;cam.setViewOffset(1e3*W,1e3,0,500*rise,1e3*W,1e3)
  return ()=>{cam.updateMatrixWorld();pit.rig.updateWorldMatrix(true,false);const a=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,pit.rig.matrixWorld),f=a.clone().invert(),x=new T.Matrix4().set(k,0,0,0,0,k,rise*open,0,0,0,1,0,0,0,0,1);pit.shell.updateMatrix();pit.shell.matrix.premultiply(a).premultiply(x).premultiply(f);pit.shell.matrixWorldNeedsUpdate=true}
 }
 // 7. The pilot, lit by the screens.
 shot('visor',1.1,(t,dt,k)=>{
  cabin(cab,0,0,0,0,true);panel({powered:true,time:t});U.pitch=.05;U.turn=.12*Math.sin(t*3);rider.pose(U,t,true,hands(0));U.pitch=0;const f=ease(t/.3);glowSeat(.3);lamps(0,1.2+3.6*f+.3*Math.sin(t*31),.06,.5);screenL.position.set(.0,.10,-.95)
  inPit([mix(-.30,-.26,k),mix(.02,.04,k),mix(-.86,-.80,k)],[.02,-.02,-.10],42);draw(cab,t,dt,{expoMax:.7,key:.13});U.turn=0
 })
 // 8. The machine wakes.
 shot('eyes',1.7,(t,dt,k)=>{
  indoors(.8);put(deck);const e=t<.42?0:t<.5?1.1:t<.6?.12:t<.68?.9:t<.76?.3:1;eyes(e*1.15);stand({time:7+Math.max(0,t-.5),pitch:mix(-.30,.04,ease((t-.7)/.7))});hall.swing(1);hall.cables.visible=true;nobody()
  drip('a',7,dt,()=>steam(dust,(Math.random()<.5?-1:1)*1.9,13.5,-1.2,{vx:J(3),vy:1.1,vz:-1.2,a:.2,grow:1.4,life:.8}))
  at([mix(-3.7,-2.9,k),mix(14.6,14.9,k),mix(-8.0,-7.4,k)],[.05,15.35,-.2],mix(33,31,k));draw(deck,t,dt,{expoMax:.75,key:.13})
 })
 // 9. Out of the cage, towards the lane.
 shot('walk',2.8,(t,dt,k)=>{
  indoors();const V=3.53,cyc=.30+t*V/plan(V).length,z=2.6-t*V;put(deck,0,0,z);eyes(1);stand({walk:.55+.35*ease(t/.35+.4),cycle:cyc,time:t+9,tread:steps.still({x:0,y:0,z,yaw:0,vx:0,vz:-V,pace:1,ground:true,cycle:cyc%1,dt:0})});hall.swing(1);hall.cables.visible=false;nobody()
  walker(crew[0],deck,-7.6,-11.5,0,Math.PI+.5,t,'idle',guide(t,0),true);walker(crew[5],deck,11.2,-8.5,0,Math.PI-.4,t+.2,'idle',guide(t,1),true);walker(crew[1],deck,-10.6,2,11.2,-Math.PI/2-.3,t,'idle',[[.34,.62,-.1,-1.6],[-.22,.0,-.24]]);walker(crew[4],deck,13,-27.8+t*1.75,0,Math.PI,t,'walk')
  const land=[.5,1,1.5].map(c=>(c-.30)/.43);for(const [i,q] of land.entries())if(t>=q&&t-dt<q){hit=t;const s=i%2?-1:1;for(let n=0;n<16;n++){const a=n/16*TAU;dust.puff(s*1.7+Math.cos(a)*2,.3,z-2+Math.sin(a)*2.6,{size:.5,grow:2.6,life:1.4,vx:Math.cos(a)*5,vz:Math.sin(a)*5,vy:.9,drag:2.6,rise:.4,a:.30,tone:[.33,.32,.30]})}}
  at([mix(6.4,5.6,k),mix(1.7,2.0,k),mix(-25,-26.5,k)],[-.6,mix(7.4,8.5,k),z],mix(50,48,k));shake(.10*Math.exp(-Math.max(0,t-hit)*7),t);draw(deck,t,dt,{expoMax:.8})
 })
 // 10. On the shuttle: the shoes close.
 shot('lock',1.6,(t,dt,k)=>{
  shoes(0); inTunnel(0);nobody();tun.gates.forEach((g,i)=>g.position.x=0);tun.signal(-1);tun.run(t,false);tun.sled.position.z=0;put(tg,0,1.02,0);eyes(1);stand({time:12+t});tun.shoes.forEach((g,i)=>{g.position.set((i?1:-1)*3.32,.0,mix(-7,(i?-.25:.25)-.5,ease((t-.12)/.55)))});tun.heel.position.z=0
  if(t>.66&&t<.82)for(const s of [-1,1])for(let n=0;n<3;n++){const p=W3(s*3.3+J(2),1.3,-1+J(1.6));smoke.spark(p,9,.03,.5,-.1);if(n<2)steam(smoke,p.x,p.y,p.z,{vy:1.1,a:.26,vx:J(4),vz:J(4),grow:1.5,life:.7+Math.random()*.4})}
  drip('c',7,dt,()=>{const p=W3(5.2,.9,3+J(2));steam(smoke,p.x,p.y,p.z,{vy:2,grow:3})})
  lat([mix(-9.4,-8.7,k),mix(1.9,2.3,k),mix(-9.2,-8.4,k)],[.2,2.0,-.2],42);if(t>.66&&t<.9)shake(.05,t);draw(pass2,t,dt,{expoMax:.9})
 })
 const crouch=(t,p=0)=>act({sink:.25+.75*ease(t/.9),brace:0,power:p,bend:.06*ease(t/.9)},{time:14+t})
 // 11. The gates part and the morning comes down the tunnel.
 shot('gates',2.2,(t,dt,k)=>{
  shoes(0); const o=ease((t-.15)/1.75);inTunnel(o*.8);nobody();tun.gates.forEach((g,i)=>g.position.x=(i?1:-1)*13.2*o);tun.signal(-1);tun.run(t,false);tun.sled.position.z=0;put(tg,0,1.02,0);eyes(1);crouch(t);tun.shoes.forEach((g,i)=>g.position.set((i?1:-1)*3.32,0,(i?-.25:.25)-.5));lampLight.intensity=260;lampLight.color.set(0xff3018);for(const l of [0,1,2,5,6])TL[l].intensity*=mix(.42,.75,o);pass2.environmentIntensity=mix(.5,1,o)
  walker(crew[0],tg,-11.2,-10,1.5,-Math.PI/2-.4,t,'idle',[[.30,-.02,-.3,-.4],[-.34,.66,-.1,-1.6]],true);walker(crew[5],tg,11.0,-31,1.5,Math.PI/2+.3,t,'idle',[[.34,.66,-.1,-1.6],[-.3,-.02,-.3,-.4]],true)
  drip('d',9,dt,()=>{const p=W3(J(4.5),.7,3+J(4));steam(smoke,p.x,p.y,p.z,{vy:1.4,grow:3.6,life:1.8,a:.34})})
  lat([mix(-7.4,-6.4,k),mix(2.2,2.8,k),mix(-33,-30,k)],[.6,mix(8.2,8.8,k),0],mix(43,41,k));draw(pass2,t,dt,{expoMax:.9})
 })
 // 12. Lamps go green, throttle forward.
 shot('go',1.4,(t,dt,k)=>{
  inTunnel(1);nobody();tun.gates.forEach((g,i)=>g.position.x=(i?1:-1)*13.2);const g=t>.62?3:t/.62*3-.01;tun.signal(g);tun.run(t,g>=3);me.root.visible=false;tun.sled.position.z=0;lampLight.intensity=260;lampLight.color.set(g>=3?0x2dff8a:0xff3018)
  const E=eyeOf(U)-.3;cabin(tg,0,1.02+E,-1.61);const f=ease((t-.72)/.4);panel({powered:true,time:t,me:{forward:1.6*f},force:false});rider.root.visible=true;rider.pose({...U,forward:1.6*f,pitch:.02},t,true,hands(0));lamps(0,.30,0,.10)
  pit.shell.matrixAutoUpdate=true;inPit([mix(.50,.44,k),mix(.15,.13,k),mix(.30,.20,k)],[-.10,-.10,-1.0],72,.03);draw(pass2,t,dt,{expoMax:.8,key:.15});rider.root.visible=true
 })
 const away=()=>{pit.rig.visible=false}
 const flameSmoke=(t,dt,z,n=1)=>{drip('j',46*n,dt,()=>{const p=W3(J(4),1.4+J(1),z+6+Math.random()*6);smoke.puff(p.x,p.y,p.z,{size:1.2,grow:5.2,life:1.5+Math.random(),vx:J(9),vy:2+Math.random()*4,vz:J(9),drag:1.6,rise:1.4,a:.62,tone:[.46,.45,.44]})})}
 const sparks=(dt,z,n=60)=>drip('s',n,dt,()=>{const p=W3((Math.random()<.5?-1:1)*3.3,.42,z+4);smoke.spark(p,24,.035,.5,.1)})
 // 13. Launch.
 // The shoes let go as the shuttle starts.
 const shoes=k=>{for(const [i,g] of tun.shoes.entries()){g.visible=k<1;g.position.set((i?1:-1)*(3.32+.9*k),-1.5*k,(i?-.25:.25)-.5)}tun.heel.visible=k<1;tun.heel.position.set(0,-1.9*k,1.2*k)}
 // Every shot after the start says for itself that the gates stand open and the lamps are green, so it can be
 // filmed on its own.
 const opened=()=>{tun.gates.forEach((g,i)=>g.position.x=(i?1:-1)*13.2);tun.signal(3);lampLight.intensity=260;lampLight.color.set(0x2dff8a)}
 const run_=t=>-.5*46*Math.max(0,t-.38)**2
 shot('launch',1.75,(t,dt,k)=>{
  away();inTunnel(1);nobody();tun.gates.forEach((g,i)=>g.position.x=(i?1:-1)*13.2);tun.signal(3);tun.run(t,true);lampLight.intensity=260;lampLight.color.set(0x2dff8a);const z=run_(t),b=ease((t-.1)/.25);shoes(clamp((t-.30)/.16));tun.sled.position.z=z;put(tg,0,1.02,z);eyes(1.1);act({sink:1-.35*ease((t-.4)/.4),power:.62*ease((t-.25)/.5),thrust:b,load:1},{time:16+t,jet:b>.1});jetLight.position.set(0,7,z+7);jetLight.intensity=2300*b*(.9+.2*Math.sin(t*90))
  if(b>0)flameSmoke(t,dt,z,1+b);if(t>.4)sparks(dt,z,130)
  const p=[mix(-7.9,-7.4,k),mix(1.5,1.9,k),-31];lat(p,[mix(.5,0,k),mix(8.6,8.2,ease(k)),z-1],mix(50,56,k));shake(.02+.13*b*clamp(1-Math.abs(z+31)/40),t);draw(pass2,t,dt,{expoMax:.8,motion:.7})
 })
 // 14. Down the lane into the light.
 shot('lane',1.15,(t,dt,k)=>{
  away();inTunnel(1);wall.visible=true;nobody();shoes(1);opened();tun.run(t,true);const z=-44-52*t-16*t*t;tun.sled.position.z=z;put(tg,0,1.02,z);eyes(1.1);act({sink:.5,power:.72,thrust:1},{time:18+t,jet:true});jetLight.position.set(0,7,z+7);jetLight.intensity=2200*(.9+.2*Math.sin(t*90));flameSmoke(t,dt,z,.5);sparks(dt,z,150)
  lat([mix(4.4,3.0,k),mix(5.4,6.6,k),z+mix(17,20.5,k)],[0,mix(8.4,9.6,k),z-16],mix(62,76,k));shake(.10,t);draw(pass2,t,dt,{expoMax:.7,motion:.9})
 })
 // 15. Out of the cliff.
 shot('burst',1.8,(t,dt,k)=>{
  shoes(1);away();opened();outdoors();nobody();const z=-101-58*t,stop=Math.max(z,MOUTH-30),lift=Math.max(0,t-.62);tun.sled.position.z=stop;const y=1.02+15*lift*lift+9*lift;put(tg,0,y,z-10*lift*lift);eyes(1.1);act({sink:.5*(1-ease(lift*2)),power:mix(.72,.95,ease(lift*2)),thrust:1,hover:ease(lift*2.4)},{time:20+t,jet:true,air:ease(lift*2.4)})
  jetLight.position.set(0,y+6,z+7);jetLight.intensity=3000
  if(z>-150)flameSmoke(t,dt,z,1.6);else drip('v',130,dt,()=>{const u=Math.random()*dt,p=W3(J(1.6),y+5+J(1),z+7+58*u-10*lift*lift);smoke.puff(p.x,p.y,p.z,{size:.7,grow:3.2,life:1.5,vx:J(1.5),vy:J(1.5),vz:J(1.5),drag:1,a:.16,tone:[.78,.78,.8]})})
  if(stop>z)sparks(dt,stop-4,220*Math.exp(-lift*4));else sparks(dt,z,120)
  drip('g',26,dt,()=>{const p=W3(J(12),1+Math.random()*3,MOUTH-4-Math.random()*8);smoke.puff(p.x,p.y,p.z,{size:1.6,grow:6,life:2.2,vx:J(4),vy:2,vz:-9+J(3),drag:.9,rise:.8,a:.5,tone:[.62,.61,.6]})})
  const m=me.root.position;lat([mix(-25,-24,k),mix(-8,-6,k),mix(-166,-168,k)],[mix(-3,m.x,ease(k*2)),mix(9,y+8.4,ease(k*1.8)),mix(-118,m.z-2,ease(k*1.8))],mix(54,50,k),.5,6000);shake(.05*Math.exp(-Math.max(0,t-.3)*2),t);draw(pass2,t,dt,{expoMax:.75,key:sky.key,motion:.7,grade:{...sky.grade,contrast:1.14},flare:true,span:[30,130,620]})
 })
 // 16. Away.
 shot('away',2.5,(t,dt,k)=>{
  away();opened();outdoors();nobody();tun.sled.position.z=MOUTH-30;const dual=ROLE===1,z=-420-70*t,y=95+9*t,b=.20*Math.sin(t*1.7+.4);put(tg,0,y,z);eyes(1.1);me.root.rotation.z=b*.6;act({power:.62,thrust:1,hover:1,bank:b,side:-.35*Math.sin(t*1.7+.4)},{time:24+t,jet:true,air:1,pitch:.34,weapon:dual?3:WEAPON})
  jetLight.position.set(0,y+6,z+7);jetLight.intensity=1500;drip('v',120,dt,()=>{const u=Math.random()*dt,p=W3(J(1.4),y+7+J(.8),z+10+70*u);smoke.puff(p.x,p.y,p.z,{size:.5,grow:2.2,life:.9,drag:1,a:.13,tone:[.8,.8,.82]})})
  const go=ease((t-1.55)/.95);const a=mix(2.45,.32,ease(k*1.15)),rr=mix(22,25,k)+20*go;const sd=dual?-1:1;lat([sd*Math.sin(a)*rr,y+mix(3.2,7.5,k),z+Math.cos(a)*rr],[-sd*mix(1.8,0,k),y+mix(9.2,10,k),z-8*k],mix(46,54,k),.5,6000);draw(pass2,t,dt,{expoMax:.75,key:sky.key,motion:.6,grade:{...sky.grade,contrast:1.12},flare:true,span:[30,130,620]});fade=ease((t-1.95)/.5)
 })
 // ---- the reel
 const total=SH.reduce((a,q)=>a+q[1],0),starts=[];{let t=0;for(const [,d] of SH){starts.push(t);t+=d}}
 let now=-1
 const run=(name,t,dt)=>{const d=SH[index.get(name)][1];step=dt;if(cam.view?.enabled)cam.clearViewOffset();fade=0;pit.rig.visible=false;shots[name](t,dt,clamp(t/d))}
 const index=new Map(SH.map((q,i)=>[q[0],i]))
 const wipe=()=>{pipe.cut=true;dust.clear();smoke.clear();owed={};hit=-9}
 return {
  total,names:SH,
  // Put the right machine in its cage and let the card see everything once, behind the curtain.
  async ready(role,tick=()=>{},pause=()=>new Promise(r=>setTimeout(r,0)),go=()=>true){
   ROLE=role;WEAPON=[0,0,2,0][role];still={weapon:WEAPON,snipe:false,aim:0};U.role=role;U.hp=U.max=suits[role].hp
   me.shade.visible=false;me.detail(2);base=me.mat.emissiveIntensity||1;hero.root.scale.setScalar(1)
   mates.forEach((m,i)=>{const r=[0,1,2,3].filter(r=>r!==role)[i];m.equip(r);m.detail(3);m.pose({weapon:r===2?2:0,snipe:false,open:i});for(const q of [m.mat,...m.coats])q.emissiveIntensity=0;m.mat.color.set(0xd8dadc)})
   me.pose({...still,time:2});pit.prepare(renderer,role,me,{},true);
   for(const l of CL)pit.rig.add(l);heavens.use(1,renderer.skies[1]);pass2.add(heavens.mesh)
   rig=new Rig(me.root,me.j.pelvis,deck);rigs=[rig,...mates.map(m=>m.rig??=new Rig(m.root,m.j.pelvis,deck))]
   const main=pipe.main,aside=!!renderer.getContext().getExtension('KHR_parallel_shader_compile');now=-1;clock=0
   try{
    for(const [i,s] of [deck,pass2,cab].entries()){deck.add(me.root,hero.root);pass2.environment=envIn;cab.add(pit.rig);await (aside?renderer.compileAsync(s,cam):renderer.compile(s,cam));tick(.12+.16*i);await pause();if(!go())return false}
    for(const [i,[name,d]] of SH.entries()){for(const k of [.06,.55,.94]){pipe.cut=true;main.scissor.set(0,0,24,24);main.scissorTest=true;run(name,d*k,1/60)}tick(.6+.4*(i+1)/SH.length);await pause();if(!go())return false}
   }finally{main.scissorTest=false;main.scissor.set(0,0,main.width,main.height)}
   wipe();return true
  },
  shape(aspect){cam.aspect=aspect;cam.updateProjectionMatrix()},
  // The picture at `t` seconds. Returns how much of it is lost in white.
  frame(t,dt){
   t=Math.min(total-1e-3,t);let i=SH.length-1;while(i&&t<starts[i])i--
   const name=SH[i][0],local=t-starts[i];clock=t
   // A new shot: what hangs in the air has been there for a while, and the eye is used to the light.
   if(i!==now){now=i;wipe();dry=true;for(let k=0;k<9;k++)run(name,0,1/24);dry=false;for(let k=0;k<2;k++)run(name,local,1/60)}
   run(name,local,dt);return fade
  },
  // Hand back what was borrowed, and the memory of the sets with it.
  leave(){
   G.gLampN.value.x=0;for(const m of glowing())m.emissiveIntensity=base;me.root.rotation.set(0,0,0)
   for(const l of CL)l.removeFromParent();rider.root.position.set(0,0,0);rider.root.rotation.set(0,0,0);for(const o of [pit.shell,seat.root,rider.root])o.matrixAutoUpdate=true
   for(const r of rigs)r.drop();rigs=[];rig=null;wipe();nobody()
   const gone=new Set(),lent=new Set([me.root,hero.root,pit.rig,heavens.mesh,...crew.map(p=>p.root),...mates.map(m=>m.root)]);for(const s of [deck,pass2])s.traverse(o=>{if(!o.isMesh||under(o,lent))return;gone.add(o.geometry);for(const m of [o.material].flat()){if(m.map?.isCanvasTexture)gone.add(m.map)}})
   for(const q of gone)q.dispose()
  }
 }
}
const under=(o,roots)=>{for(;o;o=o.parent)if(roots.has(o))return true;return false}
