import {previewPilot,compression} from './gait.js'
import {Tread} from './tread.js'
import {formOf,joinedOf,feel,LIST} from './forms.js'
import {edges as heat} from './edge.js'
import {bay} from './studio.js'
import {loadPilot,scout} from './pilot.js'
import {crewStation} from './cabin.js'
import {arm as pilotArm} from './arms.js'
import {skin} from './skins.js'
import {aura} from './aura.js'
import {equipment} from './viewmodel.js'
import {T,gfx,clamp,TAU,up,v,group,mesh,box,face,flat,metal,radial,mix,ease,loadModel} from './parts.js'
import {landscape} from './world.js'
import {cockpit} from './pit.js'
import {eyeOf,weaponFor,LOOK,TOSS} from './roles.js'
import {G} from './gfx.js'
import {blast} from './blast.js'
import {ballistics} from './rounds.js'
import {charge} from './charge.js'
import {SKIES} from './sky.js'
import {TIERS} from './pipeline.js'
import {hold} from './sketch.js'
import {Rig,arm} from './rig.js'
import {scenery} from './scenery.js'
import {Combat} from './combat.js'
const halfPi=Math.PI/2
// One picture on every device: WebGL 2 drives the whole frame (pipeline.js). Browsers without
// a graphics card fall back to the drawing routine in software.js.
async function rendererForGame(){
 const opts={antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'},canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',opts)
 // Light is kept in half floats all the way through, so the card has to be able to draw to them.
 if(!gl||!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){
   const {CPU}=await import('./software.js')
   return new CPU()
 }
 const module=await import('../vendor/three.module.min.js'),{WebGLRenderer,PMREMGenerator}=module
 const {install}=await import('./gfx.js');install(module)
 const renderer=new WebGLRenderer({...opts,canvas,context:gl});renderer.outputColorSpace=T.LinearSRGBColorSpace
 const [{begin},{Pipeline},{Heavens,loadSky}]=await Promise.all([import('./surfaces.js'),import('./pipeline.js'),import('./sky.js')])
 begin(renderer);hold(renderer)
 arm(renderer.getContext());renderer.pipe=new Pipeline(renderer);renderer.heavens=new Heavens(renderer,new PMREMGenerator(renderer));renderer.skies=await Promise.all([0,1,2].map(loadSky))
 return renderer
}
function effects(scene){
 const plasma=flat(0x91fffe,{glow:9}),orange=flat(0xff6a21,{glow:9}),smoke=flat(0x454444),gold=flat(0xffdb83,{glow:9})
 const pellet=new T.IcosahedronGeometry(1,0),cube=new T.BoxGeometry(),glow=radial()
 const pool=[],trails=[],rings=[],scans=[]
 // Sample the ejection port with the same world transform as the bore.
 // The bolt takes longer than the case's flight, so one shell is enough.
 const shell=group(scene),caseVel=v(),caseAxis=v(),brass=gfx.on?metal(0xa87838,{pbr:{nrm:'rubber',space:'object',scale:1.4,metal:.9,rough:.34}}):flat(0xd49844)
 mesh(shell,new T.CylinderGeometry(.18,.24,1.25,10),brass,0,0,0)
 mesh(shell,new T.CylinderGeometry(.257,.257,.103,10),brass,0,-.605,0)
 mesh(shell,new T.CylinderGeometry(.158,.158,.048,10),smoke,0,.62,0)
 shell.visible=false
 let shellLife=0,shellSize=1
 function eject(receiver,big=false){
  shell.position.copy(receiver.localToWorld(big?v(.82,-1.72,1.3):v(.57,1.27,-1.58)));shellSize=big?1.35:1
  receiver.getWorldQuaternion(shell.quaternion)
  caseVel.set(big?9:13.6,big?4:5.85,3.54).applyQuaternion(shell.quaternion)
  caseAxis.set(.58,.27,.87).normalize()
  shell.rotateX(-Math.PI/2)
  shellLife=1.33;shell.visible=true
 }
 const scanGeometry=new T.RingGeometry(.96,1,52).rotateX(-Math.PI/2)
 const rich=gfx.on?blast(scene):null,rounds=rich?ballistics(scene,rich):null,drums=[]
 let cursor=0
 for(let i=0;i<100&&!rich;i++){let o=mesh(scene,pellet,gold,0,0,0);o.visible=false;pool.push({o,life:0,vel:v()})}
 for(let i=0;i<64;i++){let o=mesh(scene,cube,plasma,0,0,0);o.visible=false;trails.push(o)}
 function particles(pos,scale,big=false){
   if(rich){rich.burst(pos,scale,big);flash(pos,big?15*scale:3.4*scale,big?.1:.13,0xff973f);return}
   let count=big?34:7
   for(let j=0;j<count;j++){
    let q=pool[cursor++%pool.length]
    q.o.position.copy(pos);q.o.visible=true;q.o.material=j%3==0?orange:gold
    q.vel.set(Math.random()-.5,Math.random()-.18,Math.random()-.5).normalize().multiplyScalar((12+Math.random()*20)*scale)
    q.life=q.max=big?.55+Math.random():.28+Math.random()*.24;q.size=scale*(big?1.2+Math.random()*2.9:.18+Math.random()*.39)
    q.big=big
   }
   flash(pos,big?39*scale:7*scale,.28,0xff973f)
 }
 function flash(pos,size,duration,color){
  let o=new T.Sprite(new T.SpriteMaterial({color,map:glow,blending:T.AdditiveBlending,depthWrite:false}));if(rich)o.material.color.multiplyScalar(2.2)
  scene.add(o);o.position.copy(pos);o.scale.setScalar(size);rings.push({o,life:duration,max:duration})
 }
 // The cannon: a ball of fire at the brake, gas thrown out of its ports, dust off the ground.
 function cannon(p,dir){
  flash(p,11,.13,0xffa851);flash(p,4.6,.2,0xffe2b0)
  if(rich)rich.cannon(p,dir);else particles(p,1.1)
 }
 const course=v()
 function beam(a,b,small=false,scoped=false){
   if(rounds){ // the round flies, and a rifle this strong draws a line of vapour through the air
    rounds.dart(a,b,small?LOOK.K9:LOOK.RAIL,small?1500:4200)
    // Seen through its own scope the shot must not wrap the target in fire and smoke.
    if(!small){rounds.bore(a,course.subVectors(b,a).normalize(),scoped?.7:2.9,scoped?0:1.15,scoped?[.4,.4,.4]:undefined);rich.muzzle(a,scoped?1.4:5,0xffc07a,scoped)}
    return
   }
   let mat=flat(small?0xffec9a:0xffde99,{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   let o=mesh(scene,cube,mat,0,0,0,small?.016:.81,small?.016:.81,a.distanceTo(b));o.position.lerpVectors(a,b,.5);o.lookAt(b)
   let life=small?.082:.14
   rings.push({o,life,max:life});flash(b,small?.47:15,.28,small?0xffb356:0x43e7ff)
 }
 // Two tapered ribbons sweep right to left, then their tail catches up to
 // the cutting edge. Build once per effect pool, not once per strike.
 const edges=[]
 const geometry=new T.BufferGeometry(),xyz=[],colors=[],indices=[]
 for(let i=0;i<=40;i++){
   const t=i/40,a=1.63*(1-t),width=Math.sin(t*Math.PI)**.75
   for(let k=0;k<3;k++){
     const r=14-(k===0?3.75:k===1?.261:0)*width
     xyz.push(Math.sin(a)*r,0,-Math.cos(a)*r)
     colors.push(...(k===0?[.008,.001,0]:k===1?[1,.25,.031]:[1,.97,.65]))
     if(i&&k>0){let j=i*3+k;indices.push(j-4,j-1,j,j-4,j,j-3)}
   }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices)
 function swing(p,yaw,duration=.22){
   let q=edges.find(e=>e.life<=0)
   if(!q){
    const mount=group(scene),o=mesh(mount,geometry,flat(0xffffff,{vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),0,0,0)
    edges.push(q={mount,o})
   }
   q.mount.position.copy(p);q.mount.rotation.set(.025,yaw,.344,'YXZ')
   q.o.rotation.y=-.96;q.mount.visible=true;q.max=q.life=duration
 }
 let elapsed=0
 // `near`: in an enlarged picture a shot is shown only once it is this far away.
 function update(dt,shots,cam,near=0){
   elapsed+=dt;rich?.update(dt,cam);rounds?.update(dt,shots,cam,near)
   if(shellLife>0){
    shellLife-=dt;shell.visible=shellLife>0
    shell.position.addScaledVector(caseVel,dt);caseVel.y-=dt*19.5
    shell.rotateOnAxis(caseAxis,dt*14.6)
    shell.scale.setScalar(clamp(shellLife*5)*shellSize)
   }
   for(const q of edges)if(q.life>0){
     q.life-=dt;q.mount.visible=q.life>0
     const t=1-clamp(q.life/q.max)
     q.o.rotation.y=-.959+3.441*ease(t*1.3)
     q.o.material.opacity=.94*Math.sin(Math.PI*t)**.57
     q.o.scale.setScalar(.89+.21*t)
   }
   for(let q of pool){
    if(!q.o.visible)continue
    q.life-=dt
    if(q.life<=0){q.o.visible=false;continue}
    q.o.position.addScaledVector(q.vel,dt);q.vel.y-=17*dt;q.vel.multiplyScalar(Math.exp(-2*dt));q.o.scale.setScalar(q.size*Math.min(1,q.life*3))
    if(q.big&&q.life<q.max*.69){q.o.material=smoke;q.vel.y+=dt*26}
   }
   let n=0,drum=0
   for(let i=0;i<trails.length;i++){
    let a=shots[i],o=trails[i];o.visible=!!a&&a.type!==6&&!rounds;if(!a)continue
    if(a.type===6){
      // The sensor charge tumbles on its way and stands up where it has landed.
      const still=a.vel.lengthSq()===0,o=drums[drum]??=charge(scene);drum++
      o.visible=true;o.position.copy(a.p);o.set(still,a.hostile,(elapsed*(still?2.6:5))%1<.5)
      if(still){o.position.y+=.87;o.rotation.set(0,a.p.x*7.3,0)}else o.rotation.set(-elapsed*11,Math.atan2(-a.vel.x,-a.vel.z),elapsed*2.3,'YXZ')
      if(still){
        const wave=scans[n]||(scans[n]=mesh(scene,scanGeometry,flat(0xffffff,{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),0,0,0))
        const t=(elapsed*.83+n++*.34)%1
        wave.visible=true;wave.position.copy(a.p);wave.position.y+=.18
        wave.material.color.set(a.hostile?0xff4a2a:0x7dffd8)
        wave.material.opacity=.36*(1-t*t);wave.scale.setScalar(.54+15.46*t)
      }
      continue
    }
    if(rounds)continue
    if(near&&a.p.distanceTo(cam.position)<near){o.visible=false;continue}
    let w=a.type===7?.045:a.type===5?.12:a.type===0?.16:.26;o.material=a.hostile?orange:gold
    if(a.type===1&&a.vel.lengthSq()>180**2)w=.36
    o.position.copy(a.p);o.scale.set(w,w,a.type===7?.61:a.type===5?1.31:a.type==1?w<.5?7.5:4:6);o.lookAt(a.p.clone().add(a.vel))
   }
   for(let i=drum;i<drums.length;i++)drums[i].visible=false
   for(let i=n;i<scans.length;i++)scans[i].visible=false
   for(let i=rings.length-1;i>=0;i--){
     let q=rings[i];q.life-=dt;q.o.material.opacity=clamp(q.life/q.max)
     if(q.grow)q.o.scale.setScalar(q.grow*(.25+1.2*(1-q.life/q.max)))
     if(q.life<=0){q.o.removeFromParent();q.o.material.dispose();if(q.unique)q.o.geometry.dispose();rings.splice(i,1)}
   }
 }
 // White water thrown up where a hull breaks the surface.
 const foam=flat(0xe8fbff),wake=[]
 function splash(p,size=1){
  if(rich)rich.water(p,size)
  else for(let j=0;j<18;j++){
   const q=pool[cursor++%pool.length],a=Math.random()*TAU,r=Math.random()
   q.o.position.copy(p).add(v(Math.cos(a)*3*size,0,Math.sin(a)*3*size));q.o.visible=true;q.o.material=foam
   q.vel.set(Math.cos(a)*(4+r*7),11+Math.random()*13,Math.sin(a)*(4+r*7)).multiplyScalar(.45+size*.4)
   q.life=q.max=.55+Math.random()*.5;q.size=size*(.3+Math.random()*.55);q.big=false
  }
  const o=mesh(scene,scanGeometry,flat(0xe8fbff,{transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}),p.x,p.y+.12,p.z)
  rings.push({o,life:.9,max:.9,grow:9*size})
 }
 // A round that bites into a machine. A charge of shot lands as one flare, not seven.
 let bite=-1
 const struck=(p,k)=>{
  if(!rich){particles(p,k);return}
  const first=elapsed-bite>.03||elapsed<bite;rich.struck(p,k,first);if(first){bite=elapsed;flash(p,4.6*k,.12,0xffb35c)}
 }
  // One shot of a machine: flame at the bore in the size of the gun, gas, and the case out of the breech.
 const side=v()
 function shot(p,d,look,hue=null,port=null,less=1){
  const [size,ports,smoke_,hot]={[LOOK.RIFLE]:[1.15,.38,2.6,[1,1,1]],[LOOK.SHOT]:[1.8,.5,4.2,[1,.92,.8]],[LOOK.PISTOL]:[.85,0,1.7,[1,1,1]],[LOOK.PULSE]:[.95,.2,1.5,[.55,.86,1.7]],[LOOK.SALVO]:[1.5,0,4.4,[1,.95,.85]],[LOOK.SHELL]:[2.7,1.1,0,[1,1,1]],[LOOK.K9]:[.14,.6,.32,[1,1,1]],[LOOK.DART]:[.30,0,.9,[1,1,1]]}[look]||[1,0,2,[1,1,1]]
  if(!rounds){flash(p,size*2.6,.119,0xffbb67);return}
  const c=hue==null?hot:new T.Color(hue).multiplyScalar(1.6).toArray()
  rounds.bore(p,d,size*less,ports,less<1?c.map(q=>q*.5):c)
  if(smoke_)rich.muzzle(p,smoke_*less,look===LOOK.PULSE?0x9cc4ff:0xffb668,look!==LOOK.SHOT&&look!==LOOK.SALVO&&look!==LOOK.DART)
  if(port&&look!==LOOK.PULSE&&look!==LOOK.SALVO&&look!==LOOK.SHELL&&look!==LOOK.DART){side.set(-d.z,0,d.x).normalize();rounds.brass(port,side,0,look===LOOK.K9?.10:look===LOOK.PISTOL?.72:look===LOOK.SHOT?1.05:1,+(look===LOOK.SHOT))}
 }
 return {particles,struck,beam,swing,flash,eject,cannon,shot,splash,update,rich,rounds,clear(){update(5,[]);rich?.clear();rounds?.clear()}}
}
export async function createEngine(parent,progress,emit){
 const renderer=await rendererForGame(),pipe=renderer.pipe,heavens=renderer.heavens;progress(.35)
 const photos=['kagami-facades.webp','kagami-ground.webp'].map(file=>new T.TextureLoader().loadAsync(file).then(t=>t.image).catch(()=>null))
 const [assemble,sky,makePilot,cityPictures]=await Promise.all([loadModel().then(m=>(progress(.53),m)),pipe?null:new T.TextureLoader().loadAsync('horizon.png'),loadPilot(),Promise.all(photos)])
 const backend=renderer.isSoftware?'CPU':'WebGL 2'
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.045,1400)
 parent.replaceChildren(renderer.domElement)
 const world=landscape(scene,assemble,sky),player=assemble(scene),pit=cockpit(scene),fx=effects(scene)
 // Sun, sky light, haze and backdrop of a place all come from one of the three HDR skies.
 let climate=null,surface=null
 function weather(i,murk=null){
  if(!pipe)return
  climate=SKIES[i];heavens.use(i,renderer.skies[i%3]);const night=climate.dim||[1,1,1],place=i%3;if(murk&&climate.dim)murk=[murk[0]*.4,murk[1]*.4,murk[2]*.5,murk[3]]
  world.hemi.visible=world.rim.visible=false;world.key.position.copy(climate.dir).multiplyScalar(200);world.key.color.copy(G.gSunC.value);world.key.intensity=1;if(murk)world.key.color.multiply(new T.Color(.16,.52,.50))
  if(heavens.mesh.parent!==scene)scene.add(heavens.mesh)
  G.gAmb.value.set(...(murk?[.30,.80,.86,.5]:[1,1,1,place===2?.5:.8]));scene.environment=heavens.env;scene.environmentIntensity=climate.env*(murk?.95:1);scene.background=null;scene.fog??=new T.FogExp2(0,.001)
  G.gFog.value.set(...climate.fog,1);G.gMurk.value.set(...(murk||[0,0,0,0]))
  // Smoke takes its light from the same sky, and dust its colour from the ground of the place.
  const e=climate.env/Math.PI,low=heavens.uni.uGround.value
  fx.rounds.place((x,z,y)=>combat.battle?combat.battle.site.floor(x,z,y):0)
  fx.rich.place((x,z,y)=>combat.battle?combat.battle.site.floor(x,z,y):0,[[.36,.34,.27],[.46,.41,.34],[.80,.84,.90]][place],new T.Color(1.9*e*night[0],2.5*e*night[1],3.2*e*night[2]),new T.Color(low.r*e*2,low.g*e*2,low.b*e*2))
 }
 // Widen the outside frustum while keeping the original cabin projection.
 // Conjugate the XY correction into the shell's parent space so head turns,
 // recoil and portrait scaling also leave the panel hit targets aligned.
 const cabinView=new T.Matrix4(),fromView=new T.Matrix4(),expand=new T.Matrix4()
 // The picture also sits a little higher on the screens than the cabin does, so that
 // whoever stands on the ground ahead is not hidden behind the instruments.
 // Behind a sight the line of the shot is the very middle of the screen, so the raised picture sinks back as the gun comes up.
 function level(phase,sight){
  const u=cam.userData,k=phase==='walk'?sight.k:0
  if(!k&&u.base===undefined)return
  u.base??=u.rise||0
  const rise=k?u.base*(sight.tele?0:1-ease(k/.8)):u.base
  if(rise!==u.rise||rise&&u.aspect!==cam.aspect){u.rise=rise;u.aspect=cam.aspect;if(rise)cam.setViewOffset(1e3*cam.aspect,1e3,0,500*rise,1e3*cam.aspect,1e3);else cam.clearViewOffset()}
  if(!k)u.base=undefined
 }
 function cabinLens(base,wide){
   const shell=pit.shell,rise=wide&&!renderer.isSoftware?.15:0
   const rest=[seat.root,rider.root]
   shell.matrixAutoUpdate=!wide;for(const o of rest)o.matrixAutoUpdate=!wide
   if((cam.userData.rise||0)!==rise||rise&&cam.userData.aspect!==cam.aspect){
    cam.userData.rise=rise;cam.userData.aspect=cam.aspect
    if(rise)cam.setViewOffset(1e3*cam.aspect,1e3,0,500*rise,1e3*cam.aspect,1e3)
    else cam.clearViewOffset()
   }
   if(!wide)return base
   const k=1.36,open=k*Math.tan(base*Math.PI/360)
   cam.updateMatrixWorld()
   pit.rig.updateWorldMatrix(true,false)
   cabinView.multiplyMatrices(cam.matrixWorldInverse,pit.rig.matrixWorld)
   fromView.copy(cabinView).invert()
   expand.set(k,0,0,0, 0,k,rise*open,0, 0,0,1,0, 0,0,0,1)
   fromView.multiply(expand).multiply(cabinView)
   for(const o of [shell,...rest]){o.updateMatrix();o.matrix.premultiply(fromView);o.matrixWorldNeedsUpdate=true}
   return 360/Math.PI*Math.atan(open)
 }
 const viewRig=equipment(pit.rig,player),trails=heat(scene)
 // The camera eye sees the machine's own arms and weapons, not a prop in front of the lens.
 const HELD=[2.3,1.35,.9],BOX=[2.3,2.3,.9],HIP=[1.0,-1.65,0],SIDE=[1.05,-1.15,0],LOWER=[[HELD,HIP],[[.12,1,-.2]],[[.13,1.1,-.22],0,[.3,2.5,-.5]],[HELD,BOX]]
 let bare=false,lifted=false
 // The cannon at the hip would be hidden behind the instruments: the picture lifts it, and its fire with it.
 const raised=()=>player.kit==='ordis'?SIDE:HIP,shown=p=>lifted?p.clone().add(v(raised()[0],-raised()[1],raised()[2]).applyAxisAngle(up,combat.me.yaw)):p
 function sleeves(on){
  if(on===bare)return
  bare=on
  // Bit 3 marks what casts a shadow and is left alone.
  const put=(o,n)=>o.layers.mask=o.layers.mask&8|1<<n
  player.root.traverse(o=>put(o,on?1:0))
  if(!on)return
  for(const name of ['armR','armL'])player.j[name].traverse(o=>put(o,0))
  for(const o of [player.j.shield,player.extra?.screen])o?.traverse(q=>put(q,1))
 }
 // Behind the shield the pilot sees the arm that is drawn with it (viewmodel.js), not the one on the body.
 // With a cannon shut under the arm the shoulder stands forward: only the hands, the forearms and the gun stay in the picture.
 let away=0
 function offhand(how){
  if(!bare){away=0;return}
  if(how===away)return
  away=how;player.j.armL.traverse(o=>{if(o!==player.j.shield)o.layers.mask=o.layers.mask&8|1<<(how===1?1:0)});player.j.shield.traverse(o=>o.layers.mask=o.layers.mask&8|2)
  if(how===2)for(const n of ['armL','pauldronL'])player.j[n].layers.mask=player.j[n].layers.mask&8|2
 }
 const seat=crewStation(pit.rig),rider=makePilot(pit.rig),peer=v(),soldier=makePilot(scene),drone=scout(scene)
 // A pilot's gun: the same fire, small. The tube of the rocket launcher blows as much gas out behind.
 const onshot=(p,d,heavy,port,hue,aimed)=>{
  if(p.distanceToSquared(cam.position)>170**2)return
  fx.shot(p,d,heavy?LOOK.DART:LOOK.K9,hue,heavy?null:port,aimed?.22:1) // behind the sight the flame must not hide what is aimed at
  if(heavy)for(let i=0;i<7;i++){const s=9+Math.random()*13,q=.95+i*.05;fx.rich?.puff(p.x-d.x*q,p.y-d.y*q,p.z-d.z*q,{size:.10,grow:.5+Math.random()*.7,life:.5+Math.random()*.8,vx:-d.x*s+Math.random()*2-1,vy:-d.y*s+Math.random()*1.4,vz:-d.z*s+Math.random()*2-1,drag:4.5,rise:.5,a:.4,tone:[.6,.59,.57]})}
 }
 soldier.onshot=onshot
 const rack=seat.stow(place=>pilotArm(place,0))
 // While the wardrobe is open the subject stands in the part of the screen that is left free.
 function aside(s,fov,far){
  if(!s.pan)return fov
  const [x,y,k]=s.pan,h=Math.tan(fov*Math.PI/360)*k;cam.translateX(-x*h*cam.aspect*far);cam.translateY(-y*h*far);return 360/Math.PI*Math.atan(h)
 }
 // What the player has chosen to wear. Only colours; the battle never asks for it.
 let outfit={mech:[],arms:[]},room=null
 function dressed(role){
  repaintIf(player,skin(outfit.mech[role],'mech',role),skin(outfit.arms[role],'arms',role))
  const suit=skin(outfit.suit,'suit'),gun=skin(outfit.gun,'gun'),cabin=skin(outfit.cabin,'cabin')
  for(const p of [rider,soldier])p.wear(suit,gun)
  rack.wear(gun)
  if(cabin!==room){room=cabin;seat.wear(cabin);pit.wear(cabin)}
 }
 // A skin that is a machine of its own has weapons of its own. When its shape arrives later, the joined plates are told.
 const fresh_=r=>{if(r.rig){r.rig.skins.clear();r.rig.stale=true}if(r===player)bare=null}
 function repaintIf(r,body,guns){if(body?.body)guns=null;if(r.plate===body&&r.arsenal===guns)return;r.plate=body;r.arsenal=guns;r.changed=()=>fresh_(r);r.wear(body,guns);fresh_(r)}
 const shadow=face(scene,flat(0x091018,{map:radial(),transparent:true,opacity:.67,depthWrite:false}),0,.092,0,1.38,1.08)
 shadow.rotation.x=-halfPi
 const foes=Array.from({length:3},()=>assemble(scene,true))
 // Keep parked robots as one draw each, with the raised hatches baked in.
 for(let ally of world.allies){
  ally.detail(true)
  const merged=new T.BufferGeometry(),p=[],n=[],c=[],uv=[]
  ally.root.updateWorldMatrix(true,true)
  let inverse=ally.root.matrixWorld.clone().invert()
  ally.root.traverseVisible(obj=>{
   if(!obj.isMesh)return
   let local=new T.Matrix4().multiplyMatrices(inverse,obj.matrixWorld)
   let geo=(obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()).applyMatrix4(local)
   let a=geo.attributes
   for(let [field,arr] of [[a.position,p],[a.normal,n],[a.color,c],[a.uv,uv]])for(let val of field.array)arr.push(val)
   geo.dispose()
  })
  for(let [name,arr,stride] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])merged.setAttribute(name,new T.Float32BufferAttribute(arr,stride))
  ally.root.clear();mesh(ally.root,merged,ally.mat,0,0,0).userData.scenery=true
 }
 // The carrier over the last battle of the story. It is built only when that is due.
 let vessel=null
 async function summon(){if(!pipe||vessel)return;const {carrier}=await import('./carrier.js');const v=await carrier(scene);v.root.visible=false;vessel=v}
 const remotePilots=[],friendly=[],fields=[],normalFog=scene.fog,daylight=world.key.color.clone()
 let deck,benchFx,benchTrails,benchAir,now=0,activeMap=-1;const air=renderer.isSoftware?null:aura(scene)
 function theatre(battle){
   const key=battle?.map.id??-1,late=battle?.tale?.dark?3:0
   if(battle){
    // Also needed for a rematch on the same field with more pilots.
    while(foes.length<battle.rivals.length)foes.push(assemble(scene,true))
    while(friendly.length<battle.friends.length)friendly.push(assemble(scene,false,true))
   }
   if(key===activeMap&&!(pipe&&!climate)&&late===hour)return
   hour=late
   if(activeMap>=0){
    fields[activeMap].dispose()
    fields[activeMap]=null
   }
   if(drowned)submerge(false,{haze:0x99bed7,fog:.0036,tint:0xfff2d9,index:0})
   if(pipe)pipe.cut=true
   activeMap=key;world.root.visible=key<0
   if(battle){
    const map=battle.map
    if(!fields[key])fields[key]=scenery(scene,world,map,renderer.isSoftware===true,cityPictures)
    fields[key].root.visible=true
    if(pipe){weather(map.index+hour);return}
    scene.fog=new T.FogExp2(map.haze,map.fog);scene.background.setHex(map.haze)
    world.key.color.setHex(map.tint);world.key.intensity=2.43;world.hemi.intensity=1.64
    world.sky.children[0].material.color.setHex(map.sky)

   }else if(pipe)weather(0)
   else{
    scene.fog=normalFog;scene.background.setHex(0x99bed7);world.key.color.copy(daylight);world.sky.visible=true;world.sky.scale.setScalar(1);world.sky.children[0].material.color.setHex(0xffffff)
    world.hemi.color.setHex(0xe2f3ff)
   }
 }
 // Below the surface: short sight, green light and no sky.
 let drowned=false,lean=false,hour=0
 function submerge(on,map){
  if(on===drowned)return
  drowned=on
  if(pipe){pipe.cut=true;weather(map.index+hour,on?[.050,.200,.210,.0125]:null);return}
  scene.fog.color.setHex(on?0x1c5661:map.haze);scene.fog.density=on?.0125:map.fog
  scene.background.setHex(on?0x1c5661:map.haze)
  world.key.intensity=on?1.25:2.43;world.key.color.setHex(on?0x9fe6e6:map.tint)
  world.hemi.intensity=on?1.15:1.64;world.hemi.color.setHex(on?0x86d3d6:0xe2f3ff)
 }
 let ratio=1,width=0,height=0,inspection=false
 // Hand the finished scene to the pipeline with the look of the moment.
 let lastPhase='',lastCam=0,lastScene=null;const warm=new Set();let known=null
 const benchGrade={tint:[1,1,1.01],lift:[-.004,0,.004],sat:1.02,contrast:1.1},benchSun=v(14,25,-16).normalize()
 // Joining a machine takes a long list of places; the weakest cards have no room for it.
 let staged=null;const rigs=[],joint=!pipe||renderer.capabilities.maxVertexUniforms>=420
 const mood={down:{tint:[1.07,.965,.90],lift:[.012,.002,-.002],sat:.52,contrast:1.16},lost:{tint:[.97,1,1.04],lift:[0,.002,.008],sat:.36,contrast:1.12},win:{tint:[1.05,1.01,.94],lift:[0,0,.002],sat:1.16,contrast:1.14}}
 // Slide from the look of the place to the look of the moment.
 function graded(base,act){
  if(!act)return base
  const to=mood[act.kind],k=act.t>=act.cut?1:clamp(act.t/act.cut)*.55,q=(a,b)=>a+(b-a)*k
  return {...base,tint:to.tint.map((x,i)=>q(base.tint[i],x)),lift:to.lift.map((x,i)=>q(base.lift[i],x)),sat:q(base.sat,to.sat),contrast:q(base.contrast,to.contrast)}
 }
 const peeping=s=>s.scope?-1:s.glass?.tele?s.glass.mag:s.glass?.near?-2:0
 const thermal={tint:[.54,.54,.54],lift:[.010,.030,.027],sat:.001,contrast:1.16}
 function present(view,s,dt,battle,phase,inside,pilotView,review){
  const bay=view!==scene,act=s.stage&&s.stage.t>=s.stage.cut?s.stage:null
  if(act!==staged){pipe.cut=true;staged=act}
  if(view!==lastScene||phase!==lastPhase&&(phase==='walk'||lastPhase==='walk'||phase==='inspect')||s.cam!==lastCam||peeping(s)!==pipe.scoped)pipe.cut=true
  lastScene=view;lastPhase=phase;lastCam=s.cam;pipe.scoped=peeping(s);const warmth=s.glass?.tele&&phase==='walk'&&!act;G.gScat.value.z=warmth?1:0
  rigs.length=0;for(const list of [bay?null:foes,bay?null:friendly,[player]])if(list)for(const r of list){r.shade.visible=false;rigs.push(r.rig??=new Rig(r.root,r.j.pelvis,scene))}
  shadow.visible=false
  if(bay){G.gSun.value.copy(benchSun);G.gSunC.value.setRGB(9.5,8.6,7.3,T.LinearSRGBColorSpace);view.userData.key.color.copy(G.gSunC.value);G.gMurk.value.w=0;G.gHallC.value.w=0;G.gWeather.value.set(0,0,0,0);G.gAmb.value.set(1,1,1,1);for(const q of G.gDimB.value)q.w=-1e9}
  else if(climate){if(lastScene!==view||!battle)G.gAmb.value.set(...(drowned?[.30,.80,.86,.5]:[1,1,1,climate===SKIES[2]||climate===SKIES[5]?.5:.8]));if(!battle)for(const q of G.gDimB.value)q.w=-1e9;G.gSun.value.copy(climate.dir);G.gSunC.value.setRGB(...climate.color,T.LinearSRGBColorSpace);G.gWeather.value.set(...climate.weather);G.gScat.value.x=climate.glare
   if(!battle){const k=world.indoors;G.gHall.value.set(0,-8,52.6,27.4);G.gHallR.value.set(1,0,0,30.4);G.gHallC.value.set(1.5,1.62,1.75,world.hangar.visible?28:0);G.gFog.value.x=climate.fog[0]*1.5}
   else{const h=fields[activeMap].hall;if(h){G.gHall.value.set(h.x,h.z,h.w/2,h.d/2);G.gHallR.value.set(h.c,h.s,h.y-.3,h.kind==='vault'?h.y+8.8:h.y+h.h);if(h.kind==='vault')G.gHallC.value.set(1.9,2.02,2.1,h.fh);else G.gHallC.value.set(2.5,2.3,1.95,h.fh||4.2)}else G.gHallC.value.w=0}
  }
  const place=bay?-2:activeMap;const first=!warm.has(place)||battle&&(battle!==known||battle.fresh);if(first){if(battle)battle.fresh=false;warm.add(place);known=battle;renderer.compile(view,cam)}
  // The air round whoever wears the highest rank.
  const glow=bay?benchAir:air;now=s.time
  if(glow){
   glow.begin(cam.position);const suit=skin(outfit.suit,'suit'),gun=skin(outfit.gun,'gun')
   if(!s.scope){glow.mech(player,s.time,inside);if(soldier.root.visible)glow.crew(soldier,suit,gun,s.time,bay?9.35:1,phase==='walk'&&(s.cam===1||s.glass.near))}
   if(!bay){for(const list of [foes,friendly])for(const q of list)glow.mech(q,s.time);for(const q of remotePilots)if(q.root.visible)glow.crew(q,q.suit,q.gun,s.time)}
   glow.end(s.time)
  }
  const close=review||phase==='inspect';(bay?benchFx:fx).rich.shine()
  pipe.render(view,cam,{rigs:joint?rigs:null,still:bay?null:battle?fields[activeMap]?.still:null,local:bay?.12:.26,time:s.time,dt,sky:bay?null:heavens,span:bay?[12,24,60]:phase==='walk'&&!s.glass.tele?[13,75,520]:[30,130,620],
   front:bay?null:pit.crisp(inside&&!pilotView&&!s.scope),key:(bay?.17:climate?.key||.17)*(inside&&!s.scope?.62:1),expoMin:.07,expoMax:climate?.dim&&!bay?2.1:battle?.75:.8,motion:s.motion&&!bay&&(!inside||phase==='live')?.45:0,grade:bay?benchGrade:warmth?thermal:climate&&graded(climate.grade,s.stage),bloom:bay?.05:.06,vignette:act&&act.kind!=='win'?1.5:inside?.7:1,flare:!bay&&!inside&&!drowned,
   focus:close&&bay?Math.max(1,Math.hypot(cam.position.x,cam.position.z)-(review?.9:2)):0,aperture:.0085,maxBlur:.007})
  if(first&&!bay)rehearse(battle)
 }
 // A phone prepares a shader, a picture or a mesh the first time it is drawn, and the game stands still
 // for that moment. So everything a battle can show is drawn once behind the loading picture: every
 // room, every class in both versions, smoke, fire and shells. A corner of the picture is enough.
 function rehearse(battle){
  const p=combat.actor.p.clone().add(v(0,14,-30)),d=v(0,0,-1),undo=[],all=[player,...foes,...friendly],plain=player.coats,was=G.gMurk.value.w
  while(battle&&remotePilots.length<2)remotePilots.push(Object.assign(makePilot(scene,1),{onshot}))
  if(battle){const ready=(r,u)=>{if(!r)return;r.equip(u.role);const w=u.wear;if(w)repaintIf(r,skin(w.mech?.[u.role],'mech',u.role),skin(w.arms?.[u.role],'arms',u.role))};battle.rivals.forEach((u,i)=>ready(foes[i],u));battle.friends.forEach((u,i)=>ready(friendly[i],u))}
  trails.warm();air?.warm()
  fx.particles(p,1,true);fx.cannon(p,d);fx.beam(p,p.clone().add(d));fx.beam(p,p.clone().add(d),true);fx.splash(p);fx.swing(p,0);fx.eject(player.j.rifle);if(fx.rounds){fx.shot(p,d,LOOK.RIFLE,null,p);fx.shot(p,d,LOOK.SHOT,null,p)}
  fx.update(.03,[{type:1,look:LOOK.SHELL,p,vel:v(0,0,-90)},{type:1,look:LOOK.SALVO,p,vel:v(0,0,-90)},{type:5,look:LOOK.DART,p,vel:v(0,0,-90)},{type:6,p,vel:v(0,0,-1)},{type:6,p,vel:v()}],cam)
  const show=o=>{if(o.isLight||battle&&o===world.root)return;undo.push(o,o.visible,o.frustumCulled,o.layers.mask);o.visible=true;o.frustumCulled=false;o.layers.mask|=1;for(const c of o.children)show(c)}
  show(scene)
  const main=pipe.main,look={rigs:joint?rigs:null,still:battle?fields[activeMap]?.still:null,time:0,dt:.016,sky:heavens,motion:.45,flare:true,focus:20,maxBlur:.007,front:pit.front}
  const free=on=>{for(const o of [...(look.still?[...look.still.near,...look.still.far].map(e=>e.mesh):[]),...rigs.flatMap(e=>[e.fine,e.light])])o.frustumCulled=on}
  free(false);main.scissor.set(0,0,24,24);main.scissorTest=true
  for(const low of [0,2,3,true]){
   for(const r of all)r.detail(low)
   for(const c of pipe.lamps)c.userData.age=99
   if(low===true)for(const m of plain){m.transparent=true;m.needsUpdate=true}
   pipe.cut=true;pipe.render(scene,cam,look)
  }
  for(const m of plain){m.transparent=false;m.needsUpdate=true}
  free(true);main.scissor.set(0,0,main.width,main.height);main.scissorTest=false
  for(const r of all)r.detail(false)
  for(let i=0;i<undo.length;i+=4){undo[i].visible=undo[i+1];undo[i].frustumCulled=undo[i+2];undo[i].layers.mask=undo[i+3]}
  fx.clear();for(const c of pipe.lamps)c.userData.age=99
  pipe.rehearse([...new Set([0,1,2,3,...steps.map(e=>e[0])])]);pipe.cut=true
 }
 // Which gun it was says how the shot looks and where the empty case comes out.
 const gunLook=(role,w)=>w===1?role===3?LOOK.SALVO:LOOK.SHELL:[LOOK.RIFLE,LOOK.SHOT,LOOK.PISTOL,LOOK.PULSE][role]
 function fire(r,u,w,p,d,hue=null){
  const second=u.role===2&&w===0&&u.leftShot,o=second?r.extra?.secondary||r.j.rifle:r.j.rifle
  fx.shot(p,d,gunLook(u.role,w),hue,w===0?o.localToWorld(u.role===2?v(.24,1.02,-.62):v(.40,1.08,-1.15)):null)
 }
 const combat=new Combat(world.obstacles,(a,b,c)=>{
  if(a=='block')fx.particles(b,.71)
  if(a=='spark')fx.particles(b,combat.foot?.22:1)
  // Metal that is struck flares up, more for a heavier blow, and far off enough to be seen at all.
  if(a==='struck'){const far=clamp(cam.position.distanceTo(b)/110,.8,2.1);fx.struck(b,clamp(.75+(c||10)/42,.85,2)*far)}
  if(a==='trace')fx.beam(combat.foot&&soldier.bore&&b.distanceToSquared(combat.pilot.p)<9?soldier.bore:b,c,true)
  if(a=='explode')fx.particles(b,c??1,true)
  if(a=='beam'){if(player.due?.w===2&&!player.due.to&&player.due.p.distanceToSquared(b)<1)player.due.to=c.clone();else fx.beam(b,c);if(!fx.rounds)fx.flash(b,16,.137,0xffd38d);fx.rich?.light(b,300,62,.16,0xffc27a)}
  if(a==='discharge'&&c===2)fx.eject(player.j.rail)
  if(a==='discharge'&&c===1&&weaponFor(combat.me.role,c)?.heavy)fx.eject(player.j.pod,true)
  // The flame is drawn where the gun is seen, as soon as the machine has taken its pose for this picture.
  if(a==='discharge'&&fx.rounds)player.due={w:c,p:b.clone(),to:null}
  else if(a==='discharge')fx.flash(b,3.35,.119,0xffbb67)
  if(a=='swing'&&renderer.isSoftware)fx.swing(b,c)
  if(a==='slam'){fx.particles(b,1.5);fx.flash(b,13,.16,0xffa04a);for(let i=0;i<3;i++)fx.particles(v(b.x+(i-1)*3.4,b.y,b.z),.8)}
  if(a==='splash')fx.splash(b,c)
  if(a==='cleave'){fx.particles(b,1.92);fx.flash(b,17,.147,0xffbd69)}
  emit(a,b,c)
 })
 // Where a shot begins is a matter of the battle: it is read off the standard machine, whatever shape is worn.
 let gauge=null;combat.muzzle=(...a)=>player.kit?(gauge??=assemble(new T.Group(),false,true)).muzzle(...a):player.muzzle(...a)
 progress(.75)
 // The steps of quality that a setting can use, the lightest first: the effects (see TIERS), how many
 // pixels are gathered and shown, and the size `at` which the step draws its usual share. Within a step
 // the drawn size moves freely; only when it stays low or high for a while does the step change.
 const ladder=(setting,small)=>setting==='low'?[[0,7e5,7e5,.55]]
  :setting==='max'?small?[[5,13e5,3e6,1.15]]:[[3,3e6,3e6,1.25],[4,3e6,3e6,1.6]]
  :small?[[0,9e5,9e5,.55],[1,15e5,15e5,.75],[2,15e5,15e5,.95]]:[[0,9e5,9e5,.55],[1,21e5,21e5,.75],[2,21e5,21e5,.95],[3,21e5,21e5,1.12]]
 let steps=ladder('auto',true),step=2,plan='',low=0,high=0
 const wide=1.12
 let blank=false,box=null
 function arrange(){
  const [tier,gather,show,at]=steps[step],part=n=>Math.min(devicePixelRatio,Math.sqrt(n/(width*height))),a=part(show),b=Math.min(a,part(gather)),W=Math.round(width*a),H=Math.round(height*a)
  if(renderer.domElement.width!==W||renderer.domElement.height!==H){renderer.setSize(W,H,false);blank=true}
  pipe.setTier(tier);pipe.resize(Math.round(width*b),Math.round(height*b),share(at),wide)
 }
 const share=at=>plan.startsWith('low')?1:clamp(ratio/at,.72,wide)
 function climb(dt){
  const next=steps[step+1]
  low=step&&ratio<steps[step][3]*.76?low+dt:0;high=next&&ratio>next[3]*.88?high+dt:0
  if(low>1.2)step--;else if(high>6)step++;else return
  low=high=0;arrange()
 }
 // `start` is asked for a size when the setting is a new one: it gets the usual size and the largest. The
 // finest setting also names the least it may settle at, so that it always deserves its name: every effect
 // stays, and the figures on the instruments stay sharp.
 function resize(setting='auto',scale=ratio,start=null){
   width=box?box.w:innerWidth;height=box?box.h:innerHeight;ratio=clamp(scale,pipe?.4:.46,pipe?2:1.35)
   lean=setting==='low'||setting==='auto'&&ratio<.66
   if(pipe){
    const small=Math.min(width,height)<560,key=setting+small;pipe.lean=small
    if(key!==plan){plan=key;steps=ladder(setting,small);low=high=0;step=steps.length-1;const top=steps[step][3],end=steps[0][3];if(start)ratio=setting==='max'?start(top,top*wide,end*.87,end*.74):start(top,top*wide);while(step&&ratio<steps[step][3]*.8)step--}
    arrange();cam.aspect=width/height;cam.updateProjectionMatrix();return
   }
   let pixels=setting=='max'?2520000:setting=='low'?480000:1250000*ratio*ratio
   if(renderer.isSoftware)pixels=setting=='max'?700000:setting=='low'?117600:Math.max(132000,Math.min(384000,631000*ratio*ratio))
   if(renderer.isSoftware&&combat.battle&&setting!=='max'){
    pixels=setting==='low'?92800:clamp(230400*ratio*ratio,96000,250000)
   }
   if(inspection&&renderer.isSoftware&&setting!=='low')pixels=setting==='max'?1260000:Math.max(356000,pixels)
   let density=Math.min(inspection&&setting==='max'?Math.max(1.8,devicePixelRatio):devicePixelRatio,Math.sqrt(pixels/(width*height)))
   const W=Math.round(width*density),H=Math.round(height*density)
   if(renderer.domElement.width!==W||renderer.domElement.height!==H||!renderer.img&&renderer.isSoftware)renderer.setSize(W,H,false)
   cam.aspect=width/height;cam.updateProjectionMatrix()
 }
 resize()
 function setVeil(r,ghost,enemy,time){
   const clear=ghost?(enemy?.055:.235)+.024*Math.sin(19*time):1
   for(const m of r.coats){
    if(m.transparent!==ghost){m.transparent=ghost;m.depthWrite=!ghost;m.needsUpdate=true}
    m.opacity=clear
   }
   if(ghost){r.shade.visible=false;r.mat.color.set(0xa9faff)}
 }
 // Hands need a moment: the gun comes up and goes down at a finite speed, and a change of
 // weapon lowers the old one before the new one is raised.
 function settle(r,u,aim,weapon,dt){
   if(r.unit!==u||u.dead){r.unit=u;r.aim=aim;r.gun=weapon;r.swap=0;r.knee=0}
   if(!(u.role===0||u.role===3)){r.aim=aim;r.gun=weapon;r.swap=0;return}
   if(u.slash>0){r.gun=weapon;r.swap=0}
   else if(weapon!==r.gun&&!r.swap)r.swap=.3
   if(r.swap){r.swap=Math.max(0,r.swap-dt);if(r.swap<=.15)r.gun=weapon}
   r.aim+=clamp((r.swap>.15?0:aim)-r.aim,-dt*8,dt*10)
 }
 // Whatever the pose asks for, a joint this heavy cannot turn further than this in one frame.
 const HEAVY=['armR','elbowR','handR','indexR','rifle','pod','blade','armL','elbowL','handL','shield','nozzleR','nozzleL','vaneL'],turned=new T.Quaternion()
 function slew(r,who,role,slash,t,dt){
   if(!(role===0||role===3)){r.slewAt=-9;return}
   const fresh=!(t-r.slewAt<.2&&t>=r.slewAt)||r.slewOf!==who,most=(slash>0?30:13)*dt,far=(slash>0?40:16)*dt
   r.slewAt=t;r.slewOf=who;r.held??={}
   for(const k of HEAVY){
    const o=r.j[k],h=r.held[k]??={q:new T.Quaternion(),p:v()}
    if(!o)continue
    if(!fresh&&h.on===o.visible){
     const a=h.q.angleTo(o.quaternion);if(a>most)o.quaternion.copy(turned.copy(h.q).slerp(o.quaternion,most/a))
     if(k==='shield'){const d=h.p.distanceTo(o.position);if(d>far)o.position.lerpVectors(h.p,o.position,far/d)}
    }
    h.on=o.visible;h.q.copy(o.quaternion);h.p.copy(o.position)
   }
 }
 // The feet of a machine, one picture after the other. The footfalls stir up the ground.
 function walkOn(r,u,s,t,dt){
  const T_=r.tread??=new Tread(),site=combat.battle?.site,a=u.drive,ground=u.ground!==false&&!u.air
  const near=u.p.distanceToSquared(cam.position)<150**2,o={who:u.who||u,x:u.p.x,y:u.p.y,z:u.p.z,yaw:u.yaw,vx:u.vel.x,vy:u.vel.y,vz:u.vel.z,jet:!!u.jet,ground,still:u.cloaked,cycle:u.cycle,pace:u.pace,role:u.role||0,dt,guard:u.guard||0,slow:(a?.af||0)*(a?.gaitF||1)+(a?.ax||0)*(a?.gaitX||0)<-.35,
   cut:!(t-r.trodAt<.25&&t>=r.trodAt),soles:r.soles,floor:near&&site?(x,z,y)=>site.floor(x,z,y):null}
  r.trodAt=t;if(u.slash>0||r.knee>.05)T_.follow(o,r.soles)
  T_.step(o)
  if(fx.rich&&site&&near&&!u.cloaked&&u.p.y>(site.sea??-1e4))for(const q of T_.falls)if(q.plant)fx.rich.stir(q,2.1,4,15);else if(q.force>.55)fx.rich.stir(q,1.5,1,3)
  return T_
 }
 function showRobot(r,u,hostile,s,t,dt,lens=false){
   const wreck=!hostile&&u===combat.me&&stage?.dead&&stage.who==='mech'?stage:null,gone=wreck?0:u?.dead
   if(!u||gone>1.45||(hostile&&combat.battle&&u.side!==combat.me.side&&u.p.distanceToSquared(combat.actor.p)>680**2)){r.root.visible=r.shade.visible=false;return}
   r.equip(u.role)
   r.root.visible=true
   if(hostile){
    const w=u.wear;repaintIf(r,w?skin(w.mech?.[u.role],'mech',u.role):null,w?skin(w.arms?.[u.role],'arms',u.role):null)
    const near=renderer.isSoftware?(combat.battle||s.quality!=='max'?0:64)
     :combat.battle?(s.quality==='low'?34:pipe&&pipe.tier<1?48:80):(s.quality==='low'?87:148)
    const d=u.p.distanceTo(cam.position);r.detail(d>near||(renderer.isSoftware||!combat.battle?false:d>16?3:2))
   }
   r.root.position.copy(u.p);r.root.rotation.set(0,u.yaw,gone?Math.min(1.5,gone*gone*2):0,'YXZ')
   r.root.position.y-=Math.min(3,(gone||0)*2)
   // Our own machine does not vanish: it drops to its knee where it was hit and burns there.
   if(wreck){r.root.position.y=wreck.y;r.root.rotation.x=.13*wreck.fold;r.root.rotation.z=.10*wreck.fold}
   const left=hostile&&u.hp>0&&!!combat.battle?.controllers[u.id]?.foot
   const aloft=u.air||u.ground===false
   settle(r,u,hostile?left||u.role===2&&u.weapon===2?0:1:s.mode=='live'?(u.ready||0):0,hostile?(u.weapon??0):combat.weapon,dt)
   // A machine whose pilot has climbed out waits on one knee with the hatch up.
   r.knee=wreck?wreck.fold:hostile?clamp(r.knee+(left?dt/1.05:-dt/.6)):s.kneel
   const open=wreck?0:hostile?ease(r.knee*1.4):s.hatch
   if(r.knee>0&&combat.battle&&!u.dead){
    // Foot and knee are nine metres apart: lean the whole machine with the ground under them.
    const at=(x,z)=>{const q=v(x,0,z).applyAxisAngle(up,u.yaw).add(u.p);return clamp(combat.battle.site.floor(q.x,q.z,u.p.y+2.2)-u.p.y,-2.2,2.2)}
    const front=at(-1.5,-3.6),back=at(1.4,3.7),k=ease(r.knee)
    r.root.rotation.x=k*clamp(Math.atan2(front-back,7.3),-.28,.28);r.root.position.y+=k*(front+back)/2
   }
   const stand={drive:u.drive,cloaked:u.cloaked,cycle:u.cycle,walk:u.pace,open,run:+u.jet,jet:u.jet,stride:u.forward??1,strafe:u.strafe??0,air:+aloft,
    aim:hostile&&u.role===2&&u.weapon===2?(u.ready||0):r.aim,stance:u.drawn,recoil:u.recoil,attack:u.slash,leftShot:u.leftShot,look:0,pitch:u.pitch,weapon:r.gun,guard:u.guard||0,time:t,crouch:r.knee,form:formOf(u),joined:joinedOf(u)}
   if(wreck)Object.assign(stand,{walk:0,run:0,jet:false,air:0,aim:0,attack:0,recoil:0,pitch:.5*wreck.fold,guard:0,cycle:wreck.cycle??=u.cycle})
   stand.headcam=lens
   if(!wreck&&!u.dead)stand.tread=walkOn(r,u,s,t,dt)
   if(u.role===2&&!wreck){stand.toss=u.dead?0:u.toss||0;stand.charges=u.sensorDelay>0&&!(u.toss>0&&u.toss<TOSS.grab)?u.toss>0?3:2:3}
   r.pose(stand)
   // Guns flash where they are seen. Others' shots, and a guest's own, are known by the kick.
   const kick=(hostile||combat.battle?.guest)&&u.recoil>(r.kick||0)+.3&&!u.dead&&r.gun!==3,due=r.due||(kick?{w:r.gun}:null);r.due=null
   if(due&&fx.rounds&&due.w!==3){
    const w=due.w,o=w===1?r.j.pod:w===2?r.j.rail:u.role===2&&u.leftShot?r.extra?.secondary||r.j.rifle:r.j.rifle
    r.root.updateMatrixWorld(true);let p=o.localToWorld(r.tip(v(),w,0));if(due.p&&p.distanceToSquared(due.p)>36)p=due.p
    const d=due.p?combat.direction():v(0,0,-1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion())),g=r.arsenal
    // From the cockpit a rifle's flourish would sit on the sight, so only the cannon at the hip shows one.
    if(air&&g?.rare_&&due.p&&(!lens||w===1&&u.role===0))air.flare(p,d,g.rare_.way,w===2?4.5:w===1&&u.role===0?5.5:2.2,now)
    if(w===1&&u.role===0){fx.cannon(p,d);fx.rounds.bore(p,d,2.7,1.1)}
    else if(w===2){if(due.to)fx.beam(p,due.to,false,r===player&&s.scope)}
    else if(p.distanceToSquared(cam.position)<420**2)fire(r,u,w,p,d,g?.flash)
   }
   r.kick=u.recoil
   if(!wreck&&u.slash>0&&!u.dead&&!u.cloaked&&stand.weapon===3&&!renderer.isSoftware){
    const d=u.p.distanceTo(cam.position)
    if(d<320)trails.draw(r,u,stand.form,k=>r.pose({...stand,attack:k}),hostile&&u.side!==combat.me.side,d,r.arsenal?.trail||r.plate?.trail)
   }
   slew(r,u,u.role,u.slash,t,dt)
   const ghost=!!(u.cloaked&&u.hp&&s.mode!=='inspect')
   // Jets near the ground and heavy landings raise dust.
   if(fx.rich&&combat.battle&&!u.dead&&s.mode!=='inspect'){
    const site=combat.battle.site,h=u.p.y-site.floor(u.p.x,u.p.z,u.p.y+1),dry=u.p.y-h>(site.sea??-1e4)
    if(dry&&r.lift>2.4&&h<.7&&!ghost)fx.rich.stir(u.p,3.2,11,24)
    r.lift=h<.7?0:Math.max(r.lift||0,h)
    if(dry&&u.drive?.skim&&!ghost){r.dust=(r.dust||0)+dt*17;while(r.dust>1){r.dust--;const q=u.drive,c=Math.cos(u.yaw),e=Math.sin(u.yaw),x=q.brakeX*4.6,z=-q.brakeF*4.6;fx.rich.stir(v(u.p.x+x*c+z*e,u.p.y,u.p.z-x*e+z*c),2.1,1,16)}}
    if(dry&&u.jet&&h<8&&!ghost){r.dust=(r.dust||0)+dt*13;while(r.dust>1){r.dust--;fx.rich.stir(u.p,2.2,1,13)}}
   }
   setVeil(r,ghost,hostile&&u.side!==combat.me.side,t)
   if(combat.battle&&r.shade.visible!==undefined){
    const g=combat.battle.site.floor(u.p.x,u.p.z,u.p.y+1),h=u.p.y-g
    r.shade.visible=r.root.visible&&h<14&&!ghost;r.shade.position.set(u.p.x,g+.17,u.p.z+.7);r.shade.scale.set(17+h,12+h,1)
   }
   if(ghost)return
   if(u.dead>0||wreck)r.mat.color.set(wreck?0x9c8d85:0x433c39)
   else if(u.recoil>.58&&hostile)r.mat.color.set(0xffc488)
   else r.mat.color.set(s.mode==='inspect'?0xffffff:0xf4f4f8)
 }
 // The view from outside: over the wreck, or up at whoever is left standing.
 let stage=null
 function direct(q,battle,portrait){
  const mech=q.who==='mech',high=q.kind!=='win',c=q.p.clone();c.y=(q.y??q.p.y)+(mech?high?6.2:10.4:high?.5:1.25)
  if(!mech&&q.dead)c.addScaledVector(v(0,0,-1).applyAxisAngle(up,q.yaw+(q.turn||0)),.85)
  const far=(mech?high?33:27:high?3.5:3.1)*(portrait?mech?1.5:1.25:1),tilt=high?mech?.33:.78:mech?-.13:-.02
  const arm=a=>v(-Math.sin(a)*Math.cos(tilt),Math.sin(tilt),-Math.cos(a)*Math.cos(tilt))
  if(q.az===undefined){ // take the side with the clearest line of sight
   const trees=(battle?.map.trees||[]).filter(o=>Math.abs(o.x-c.x)<far+6&&Math.abs(o.z-c.z)<far+6),light=battle&&climate?climate.dir:null
   let best=-1e9
   for(const a of high?[2.5,-2.5,.7,-.7,1.6,-1.6,3.1,0]:[.55,-.55,.95,-.95,.15,1.5,-1.5,2.4,-2.4]){
    const d=arm(q.yaw+a),flat_=Math.hypot(d.x,d.z)
    let score=Math.min(far,combat.wall(c,d,far+2))
    for(const turn of [0,.13,.26]){const e=turn?arm(q.yaw+a+turn):d;for(const o of trees){const x=o.x-c.x,z=o.z-c.z,k=(x*e.x+z*e.z)/flat_;if(k>2&&k<far+3&&Math.abs(x*e.z-z*e.x)/flat_<o.r+1.6&&o.y>c.y+k*e.y/flat_-1.5)score-=7}}
    if(!mech&&battle?.raid)for(const {vault:{core:o}} of battle.zones){const x=o.x-c.x,z=o.z-c.z,k=Math.hypot(x,z);if(k<5&&k>.1&&Math.abs(o.y-c.y)<3)score-=9*(x*d.x+z*d.z)/(k*flat_)} // not across the data console
    if(light)score+=5*(d.x*light.x+d.z*light.z) // and the one with the sun on it
    if(score>best+2){best=score;q.az=q.yaw+a}
   }
  }
  const t=q.t-q.cut,a=q.az+t*(high?.055:.075),d=arm(a),reach=far*(high?1-.05*Math.min(1,t/7):1-.09*Math.min(1,t/4))
  cam.position.copy(c).addScaledVector(d,Math.max(mech?7:1.1,Math.min(reach,combat.wall(c,d,reach+1.5)-1.2)))
  const floor=battle?battle.site.floor(cam.position.x,cam.position.z,cam.position.y+2):0
  cam.position.y=Math.max(cam.position.y,floor+(mech?1.5:.3))
  // The words stand on the left, so the subject keeps to the right of them.
  const side=portrait?0:high?.17:.235,at=c.clone();if(!portrait)at.addScaledVector(v(Math.cos(a),0,-Math.sin(a)),far*side*(cam.aspect/1.78))
  else at.y-=mech?high?6:2.2:.55
  if(high&&!portrait)at.y+=mech?1.4:.42
  cam.up.set(0,1,0);cam.lookAt(at);return portrait?64:mech?46:50
 }
 function draw(s,dt){
  stage=s.stage||null
  const act=stage&&stage.t>=stage.cut?stage:null
  cam.userData.stage=act
  if(stage?.dead){ // whoever was hit falls to the ground; a hull then folds up and burns
   const hull=stage.who==='mech',land=combat.battle?combat.battle.site.floor(stage.p.x,stage.p.z,stage.p.y+(hull?2:.6)):Math.min(stage.p.y,0)
   stage.y=Math.max(land,stage.p.y-13*stage.t*stage.t)
   if(!hull&&stage.turn===undefined){ // the pilot falls to whichever side has room for it
    stage.turn=0;const cores=combat.battle?.raid?combat.battle.zones.map(z=>z.vault.core).filter(o=>Math.abs(o.y-stage.p.y)<2):[]
    for(const k of [0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6,3.14]){
     const d=v(0,0,-1).applyAxisAngle(up,stage.yaw+k),blocked=cores.some(o=>{const x=o.x-stage.p.x,z=o.z-stage.p.z,l=clamp((x*d.x+z*d.z)/2)*2;return Math.hypot(x-d.x*l,z-d.z*l)<1.5})
     if(!blocked&&combat.wall(v(stage.p.x,stage.p.y+.4,stage.p.z),d,2.4)>2.2){stage.turn=k;break}
    }
   }
   if(stage.y<=land+.01)stage.fold=clamp((stage.fold||0)+dt/.95);else stage.fold=0
   if(hull&&fx.rich&&dt>0){stage.smoke=(stage.smoke||0)+dt*13;while(stage.smoke>1){ // from the far side of the hull, so that the hull stays in sight
    stage.smoke--;const away=v(stage.p.x-cam.position.x,0,stage.p.z-cam.position.z);if(away.lengthSq()>1)away.normalize().multiplyScalar(2.6)
    fx.rich.smoulder(away.add(v(stage.p.x,stage.y+10.4-3*stage.fold,stage.p.z)))
   }}
  }
   const changed=inspection!==(s.mode==='inspect')
   inspection=s.mode==='inspect'
   if(changed||activeMap!==(combat.battle?.map.id??-1)||width!==innerWidth||height!==innerHeight)resize(s.quality)
   let m=combat.me,time=s.time,ratio=cam.aspect,portrait=ratio<1
   // In the hangar one can also take the seat, to look at the paint of the cockpit.
   const sit=s.mode==='inspect'&&!!s.inspectCabin,live=s.mode==='live'||sit
   let phase=s.mode,pilotView=phase==='live'&&s.cam>=3,review=phase==='inspect'&&s.inspectPilot&&!sit,inside=!act&&(sit||pilotView||phase==='off'||phase==='boot'||phase==='live'&&s.cam===0||phase==='board'&&s.elapsed>2.13||phase==='unload'&&s.elapsed<.55)
   if(act)pilotView=false
   const battle=combat.battle
   theatre(battle)
   if(vessel){const q=battle?.tale?.ship,warm=!q&&battle?.tale&&s.time<.4;vessel.root.visible=!!(q||warm);if(q)vessel.place(q,s.time);else if(warm)vessel.root.position.set(0,-500,0)}
   // Only our CPU renderer defines isSoftware. GPU renderers omit it.
   player.equip(m.role);dressed(m.role)
   // The monitors show a drawing of this very machine while it wakes up.
   if(pipe&&(phase!=='inspect'||sit)){const key=[m.role,outfit.mech[m.role],outfit.arms[m.role]].join(),waking=phase==='board'||phase==='off'||phase==='boot';if(pit.stale(key,waking)){player.pose({weapon:0,aim:0,time:2});pit.prepare(renderer,m.role,player,key,waking)}}
   // Preserve the high-detail hangar. When GPU acceleration is unavailable,
   // use the baked lighter rig during combat, even in single-player.
   player.detail(renderer.isSoftware===true&&!inspection&&s.quality!=='max'||(renderer.isSoftware||inspection||inside?0:2))
   const showroom=phase==='inspect'&&!review&&!sit
   if(inspection&&!deck){deck=bay();benchFx=effects(deck);benchTrails=heat(deck);benchAir=air&&aura(deck);if(pipe){deck.environment=heavens.bench;deck.environmentIntensity=1.5}}
   const frameScene=inspection?deck:scene
   if(review&&soldier.root.scale.x===1)benchFx.clear()
   if(soldier.root.parent!==frameScene)frameScene.add(soldier.root,shadow)
   const ratioPilot=review?9.35:1
   soldier.root.scale.setScalar(ratioPilot)
   shadow.scale.set(1.38*ratioPilot,1.08*ratioPilot,1)
   if(player.root.parent!==frameScene)frameScene.add(player.root,player.shade)
   let fov=portrait?88:65
   pit.rig.visible=inside
   if(pit.rig.parent!==frameScene)frameScene.add(pit.rig)
   world.bridge.visible=phase==='board'&&s.elapsed<2.13&&s.first
   world.bridge.position.y=0
   const armed=inside&&(phase==='live'||phase==='boot'&&s.elapsed>3)&&s.cam!==3&&m.hp>0&&!renderer.isSoftware
   trails.begin()
   sleeves(armed);offhand(!armed||m.role!==0?0:m.guard>.025?1:player.kit==='ordis'&&combat.weapon===1?2:0);lifted=armed&&m.role===0&&combat.weapon===1
   if(!inspection&&(!inside||armed)){
    showRobot(player,m,false,s,time,dt,armed)
    // Seen from this close a raised gun would fill half a screen, so the picture lets it hang
    // lower, and to the right of the instruments.
    if(armed){let o=LOWER[m.role]?.[player.gun];if(o===HIP)o=raised();const k=m.role===2&&player.gun===2?(m.drawn??1):player.aim||0;if(o)player.root.position.add(v(o[0]*k,-o[1]*k,o[2]*k).applyAxisAngle(up,m.yaw))}
   }
   else{
    // Cockpit weapons and the inspection model share the exterior material.
    player.mat.color.set(0xffffff)
    setVeil(player,!!(inside&&m.cloaked&&m.hp),false,time)
   }
   if(showroom){player.mat.color.set(0xffffff);player.root.position.set(0,0,0);player.root.rotation.set(0,0,0)}
   viewRig(combat,inside&&(phase==='live'||phase==='boot'&&s.elapsed>3)&&s.cam!==3,dt,s.motion,armed)
   for(let i=0;i<foes.length;i++)showRobot(foes[i],combat.enemies[i],true,s,time,dt)
   for(let i=0;i<friendly.length;i++)showRobot(friendly[i],battle?.friends[i],true,s,time,dt)
   trails.end()
   player.root.visible=(!inside||armed)&&!review&&(!battle||!!m.hp||act?.dead&&act.who==='mech')
   player.shade.visible=player.root.visible&&!armed&&!m.cloaked&&(battle?m.p.y-battle.site.floor(m.p.x,m.p.z,m.p.y+1)<14:m.p.y<12)
   seat.root.visible=inside;rider.root.visible=pilotView||inside&&(sit||phase==='live'&&!!s.look)
   let count=0
   if(battle)for(const c of battle.controllers){
    if(c===combat||!c.foot||c.pilot.p.distanceToSquared(combat.actor.p)>battle.range**2)continue
    if(c.me.side!==m.side&&!battle.visible.has(c.pilot))continue
    const rig=remotePilots[count]??(remotePilots[count]=Object.assign(makePilot(scene,1),{onshot}))
    const lens=s.scope?4:s.glass?.tele?s.glass.mag:1,detailsAt=(renderer.isSoftware?34:s.quality==='low'?58:92)*lens
    {const d=c.pilot.p.distanceToSquared(combat.actor.p);rig.detail(d>detailsAt**2?2:d>(9*lens)**2?1:0)}
    {const u=c.pilot,k=(u.scope||0)+((u.aiming?1:0)-(u.scope||0))*(1-Math.exp(-dt*11));u.scope=k<.004?0:k}
    rig.root.visible=true;rig.root.position.copy(c.pilot.p);rig.root.rotation.y=c.pilot.yaw
    rig.wear(rig.suit=skin(c.me.wear?.suit,'suit'),rig.gun=skin(c.me.wear?.gun,'gun'));rig.pose(c.pilot,time,false,null,false,false);count++
   }
   for(let i=count;i<remotePilots.length;i++)remotePilots[i].root.visible=false
   const lying=act?.dead&&act.who==='pilot'
   soldier.root.visible=(act?act.who==='pilot':phase==='walk')||review
   shadow.visible=soldier.root.visible&&(combat.pilot.ground||review)
   drone(combat.foot?combat.drone:null,time)
   if(soldier.root.visible){
    let u=combat.pilot
    soldier.root.position.copy(u.p);soldier.root.rotation.set(0,u.yaw,0,'YXZ')
    if(lying){const k=ease(act.t/.6);soldier.root.position.copy(act.p).y=act.y+.16*k;soldier.root.rotation.set(-1.5*k,act.yaw+act.turn,0,'YXZ')}
    shadow.position.copy(u.p).y=u.p.y+.024
    if(review){
     time=s.bench.time
     const float=s.pilotMode==='dash'||s.pilotMode==='fly'
     soldier.root.position.set(0,float?4.06+.48*Math.sin(time*3):.028,0)
     shadow.position.set(0,.04,0)
    }
    soldier.pose(review?previewPilot(u,time,s.pilotMode,s.previewGun%2):u,time,false,null,!review&&!act&&(s.cam===1||s.glass.near),false)
   }
   let fade=0
   const at=(p,yaw,pitch,roll=0)=>{cam.position.copy(p);cam.rotation.set(pitch,yaw,roll,'YXZ')}
   if(act){
    fov=direct(act,battle,portrait)
   }else if(review){
    const flying=s.pilotMode==='fly'||s.pilotMode==='dash'
    // Keep the muzzle, boots and pack inside narrow screens even on a bank.
    const widthNeeded=s.pilotMode==='dash'?2.86:flying?2.35:2.19
    const held=s.focus===4,d=(held?(s.previewGun%2?1.75:1.25)*Math.max(1,1.35/ratio)*s.zoom:(portrait?Math.max(3.7,widthNeeded/ratio):Math.max(2.67,widthNeeded/ratio))*s.zoom)*ratioPilot
    const focus=held?soldier.j[s.previewGun%2?'launcher':'carbine'].position.clone().add(s.previewGun%2?v(.05,.20,-.10):v(0,.06,-.18)):s.focus===2?soldier.j.head.position.clone().add(v(0,.052,-.015)):v(0,s.focus===1?1.23:.905,0)
    let center=focus.multiplyScalar(ratioPilot).add(soldier.root.position)
    if(flying&&s.focus!==2)center.y-=1.12
    if(!s.focus)center.z-=ratioPilot*(s.pilotMode==='dash'?.157:.084)
    let arm=v(Math.sin(s.orbit)*Math.cos(s.elevation),Math.sin(s.elevation),-Math.cos(s.orbit)*Math.cos(s.elevation))
    cam.position.copy(center).addScaledVector(arm,d);cam.position.y=Math.max(.39,cam.position.y);cam.lookAt(center);fov=aside(s,50,d)
   }else if(phase==='inspect'&&!sit){
    const q=s.bench
    const tread=walkOn(player,{who:q,role:m.role,p:q.way,vel:q.vel,yaw:0,drive:q.drive,cycle:q.cycle,pace:q.walk,jet:q.jet,ground:q.ground,guard:q.guard,slash:q.attack},s,q.time,s.frozen?0:dt*(q.pose==='hit'?.46:q.pose==='boost'?.76:1))
    player.pose({...q,tread,open:s.hatch,weapon:s.previewGun,snipe:q.pose==='aim',form:formOf(q),joined:joinedOf(q)})
    const a=s.orbit,close=clamp((1-s.zoom)/.7)
    const center=(portrait?7.53:7.49)*(1-close)+close*(15.85-q.drive.power*1.177-q.drive.sink*.7)
    const distance=portrait?Math.max(34.95,(17.28-1.73*close)/ratio):Math.max(26.96,20/ratio)
    // Use a longer focal length for the overall stance, without changing
    // the repeatable close-ups of the fingers and maintenance marks.
    const lens=1.29-.29*close
    const d=distance*s.zoom*lens*(s.focus===3&&portrait?1.29:1)
    // The rifle on the back stands a little taller than the other machines.
    const muzzleHigh=m.role===0&&s.previewGun===1,longCarry=m.role===2||muzzleHigh
    let target=v(0,center+.42*close+(longCarry?(muzzleHigh?1.5:.9)*(1-close):0),0)
    if(s.note){
      const mark=player.j[s.note.part].localToWorld(v(...s.note.at))
      target.lerp(mark,clamp((1-s.zoom)/Math.max(.01,1-s.note.zoom)))
    }else if(s.focus===3){
      player.root.updateMatrixWorld(true)
      const gun=player.j[['rifle','pod','rail','blade'][s.previewGun]]
      target.setFromMatrixPosition(gun.matrixWorld)
      if(s.previewGun!==3&&!(m.role===0&&s.previewGun===1)&&q.guard<.5&&q.aim>.7)target.lerp(v().setFromMatrixPosition(player.j.handL.matrixWorld),.53)
    }
    const framing=d*(longCarry?1+(muzzleHigh?.2:.082)*(1-close):1),dist=framing*Math.cos(s.elevation)
    cam.position.set(target.x+Math.sin(a)*dist,Math.max(.53,target.y+framing*Math.sin(s.elevation)),target.z-Math.cos(a)*dist)
    cam.lookAt(target);fov=aside(s,360/Math.PI*Math.atan(Math.tan(49.5*Math.PI/360)/lens),framing)
    if(s.burst){benchFx.particles(s.burst,.743);s.burst=null}
    if(!renderer.isSoftware){const u={slash:q.attack,role:m.role,vel:q.vel0??=v()};benchTrails.begin();if(q.attack>0&&s.previewGun===3)benchTrails.draw(player,u,formOf(q),k=>player.pose({...q,attack:k,open:s.hatch,weapon:3,form:formOf(q),joined:joinedOf(q)}),false,0,player.arsenal?.trail||player.plate?.trail);benchTrails.end()}
    slew(player,s.bench,m.role,q.attack,time,dt)
    if(!s.frozen)benchFx.update(dt*(q.pose==='hit'?.46:1),[])
   }else if(phase==='walk'){
     const u=combat.pilot,eye=u.p.clone().add(v(0,1.64,0))
     const dip=s.motion?.095*compression(u):0
     if(s.cam===1||s.glass.near){
       // With the carbine at the eye the view keeps its width. The middle of the picture is the line of the shot.
       const k=ease(s.glass.k/.8),light=u.weapon===0
       eye.y+=(s.motion?Math.sin(u.cycle*TAU*2)*.019*u.pace-dip:0)*(1-k)+(eyeOf(u)-1.64)*k
       at(eye,u.yaw,u.pitch+.018*u.recoil*(light?1-.85*k:1));fov=(portrait?88:69)*(1-(light?0:.26*k))
     }else{
       const dir=combat.direction(),orbit=s.cam===2
       const arm=orbit?v(Math.sin(s.orbit)*Math.cos(s.elevation),Math.sin(s.elevation),-Math.cos(s.orbit)*Math.cos(s.elevation)).multiplyScalar(portrait?4.2:2.87)
        :dir.clone().multiplyScalar(portrait?-4.62:-3.73).add(v(portrait?.564:1.02,.42,0).applyAxisAngle(up,u.yaw))
       if(orbit)eye.y-=.55
       else eye.y-=dip
       let span=combat.wall(eye,arm.clone().normalize(),arm.length())
       cam.position.copy(eye).add(arm.setLength(Math.max(.08,span-.13)))
       cam.position.y=Math.max(u.p.y+.25,cam.position.y)
       if(span<.65)soldier.root.visible=false
       if(!orbit)eye.addScaledVector(dir,32).add(v(0,portrait?0:-1.96,0))
       cam.lookAt(eye);fov=(portrait?72:53)*(1-.30*ease(s.glass.k/.8))
     }
     if(s.motion&&s.cam!==2&&!s.glass.near)fov+=u.thrust*6-u.brake
     if(s.glass.tele){
      // Through the glass: the eye of the pilot, exactly along the line of the shot, and a narrow angle.
      soldier.root.visible=shadow.visible=false
      at(u.p.clone().add(v(0,eyeOf(u),0)),u.yaw,u.pitch+(s.motion?.005*u.recoil:0));fov=360/Math.PI*Math.atan(Math.tan((portrait?88:69)*Math.PI/360)/s.glass.mag)
     }
   }else if(phase==='board'&&!inside||phase==='unload'&&!inside){
     let enter=phase==='board',k=enter?ease(s.elapsed/2.13):1-ease((s.elapsed-.55)/1.85)
     let a=enter&&s.first?v(1.65,13.24,-11.7):s.from.clone().sub(m.p).applyAxisAngle(up,-m.yaw)
     const hips=player.j.pelvis.position;let end=v(0,12.66+Math.min(0,hips.y-9.873),-2.98+hips.z-.039),q=a.clone().lerp(end,k)
     q.y+=Math.sin(k*Math.PI)*(enter&&s.first?.11:1.25)
     let dir=enter&&!s.first||!enter?Math.atan2(q.x,q.z):Math.PI-.14*(1-k)
     at(q.clone().applyAxisAngle(up,m.yaw).add(m.p),m.yaw+dir,Math.atan2(end.y-q.y,Math.max(1,Math.hypot(q.x,q.z))))
     fade=enter?ease((s.elapsed-1.86)/.26):1-ease((s.elapsed-.48)/.4)
     fov=portrait?79:59
   }else if(inside){
     if(phase==='board')fade=1-ease((s.elapsed-2.13)/.4)
     if(phase==='unload')fade=ease(s.elapsed/.53)
     let shake=combat.shake*(s.motion?1:0)
     let r=()=>Math.random()-.5
     const response=s.motion?m.drive:null,heave=response?.35*response.squat+.22*response.retro:0
     const sway=s.motion?m.pace:0
     let p=(sit?v():m.p.clone()).add(v(0,(live||phase==='boot'?eyeOf(m):13.15)-(response?.sink||0)*.55-heave+sway*.112*Math.cos(m.cycle*TAU*2)+shake*r(),-1.61).applyAxisAngle(up,sit?0:m.yaw))
     let pitch=m.pitch+.03*m.recoil+shake*r()*.107+(response?.bend||0)*.22+(response?.028*response.retro*response.brakeF:0)
     let yaw=m.yaw+shake*r()*.08+(response?.twist||0)*.17
     let roll=s.motion?-.038*m.vel.clone().applyAxisAngle(up,-m.yaw).x/18+sway*.012*Math.sin(m.cycle*TAU)+response.roll*.35+response.bank*.042:0
     if(sit){pitch=yaw=roll=0}
     pit.shell.position.z=-.212;pit.rig.position.copy(p);pit.rig.rotation.set(pitch,yaw,roll,'YXZ')
     // The physical console follows the gimbal. Head scanning remains independent.
     let x=s.headX,y=s.headY-.032;const lookout=sit||s.look&&phase==='live'
     if(phase==='off') {x=-.14;y=-.196}
     if(phase==='board'){let k=ease((s.elapsed-2.13)/1.14);x=mix(.31,-.117,k);y=mix(.07,-.196,k)}
     if(phase==='boot'){x=-.14*(1-ease(s.elapsed/.75));y=-.196+.24*ease(s.elapsed/.92)-.076*ease((s.elapsed-3.1)/1.68)}
     // On a wide screen the instruments hide all of it from whoever looks ahead.
     if(phase==='live'&&s.cam===0&&!s.look&&ratio>1.7)seat.root.visible=false
     seat.step(m,dt);seat.aft.visible=pilotView||Math.abs(x)>.45||y>.3||y<(portrait?-.1:-.3)
     // Whoever looks round leans out past the head rest, and forward to see the pedals.
     peer.set(0,0,0);if(lookout){const back=ease((Math.abs(x)-.8)/1.1),low=ease((-.3-y)/.7);peer.set(-Math.sign(x)*.215*back*(1-.5*low),-.02*back,-.10*back-.25*low*(1-.7*back));peer.applyQuaternion(pit.rig.quaternion)}
     cam.position.copy(p).add(peer);cam.quaternion.copy(pit.rig.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(y,x,0,'YXZ')))
     if(!renderer.isSoftware){cam.translateX(.018*Math.sin(m.cycle*TAU)*sway);cam.translateZ(.008*m.recoil)}
     fov=portrait?106:Math.max(64,2*Math.atan(.88/ratio)*180/Math.PI)
     pit.rig.scale.x=portrait&&!pilotView?clamp(ratio*1.19,.59,.99):1
     pit.display({film:!renderer.isSoftware,rest:live&&!sit,powered:live,shutter:phase==='board'?ease((s.elapsed-2.35)/.95):1,boot:phase==='boot'?s.elapsed:-1,time,me:m,night:s.night,enemies:battle?[...battle.seen]:combat.enemies,friends:battle?battle.friends:null,range:s.range,gun:combat.gun,weapon:combat.weapon},s.force)
     if(rider.root.visible){rider.pose(m,time,true,pit.sticks,!pilotView);for(const k of ['head','torso'])rider.j[k].visible=pilotView;}
     if(pilotView){
       const front=s.cam===3
       const offset=front?(portrait?v(.133,.014,-1.15):v(.31,-.009,-1.053)):v(.514,.118,.172)
       const target=front?v(.049,-.288,-.148):v(-.141,-.156,-.748)
       cam.position.copy(offset.applyQuaternion(pit.rig.quaternion).add(p))
       cam.lookAt(target.applyQuaternion(pit.rig.quaternion).add(p))
       fov=front?(portrait?111:60):(portrait?106:78)
     }
   }else if(s.cam===1){
     fov=chaseCamera(cam,combat,s.motion,ratio,dt)
   }else{
     let center=m.p.clone().add(v(0,9.4,0))
     let arm=v(Math.sin(s.orbit)*24*Math.cos(s.elevation),Math.sin(s.elevation)*24,-Math.cos(s.orbit)*24*Math.cos(s.elevation))
     const len=combat.wall(center,arm.clone().normalize(),arm.length())
     cam.position.copy(center).add(arm.setLength(Math.max(3,len-.75)));cam.position.y=Math.max(m.p.y+1.25,cam.position.y);cam.lookAt(center)
     fov=portrait?84:56
   }
   s.scope=!!(s.scope&&!act&&phase==='live'&&m.hp&&!combat.foot&&m.role===2&&combat.weapon===2)
   if(s.scope){
     pit.rig.visible=player.root.visible=player.shade.visible=rider.root.visible=false
     cam.position.copy(m.p).add(v(0,eyeOf(m),0))
     cam.rotation.set(m.pitch,m.yaw,0,'YXZ')
     // 4x angular magnification of the normal primary view, independent of distance.
     fov=360/Math.PI*Math.atan(Math.tan((portrait?88:65)*Math.PI/360)/4)
   }else if(!act&&s.motion&&phase==='live'&&s.cam<=1&&combat.weapon===3&&m.slash>0){
     const cut=feel(m)
     cam.rotateZ(-.05*cut.turn);cam.rotateX(.05*cut.lean)
     fov+=6.4*cut.drive-3.4*cut.draw
     cam.translateZ(-cut.drive*.4)
     if(!inside)cam.translateY(-.16*cut.sink)
   }
   if(s.glass){
    level(phase,s.glass);const lens=phase==='walk'&&s.glass.tele?s.glass.mag:1
    if(lens!==(cam.userData.lens||1)){cam.userData.lens=lens;if(renderer.isSoftware)renderer.domElement.style.filter=lens>1?'grayscale(1)':''}
   }
   if(inside)fov=cabinLens(fov,sit||phase==='boot'||phase==='live'&&s.cam===0&&!s.scope)
   const nearest=inside||inspection||!battle?.045:phase==='walk'?.07:.35,furthest=battle?2400:1400
   if(cam.fov!==fov||cam.near!==nearest||cam.far!==furthest){cam.fov=fov;cam.near=nearest;cam.far=furthest;cam.updateProjectionMatrix()}
   if(battle){
    submerge(fields[activeMap].update(battle,cam,lean),battle.map)
   }else if(!inspection)world.update(cam)
   for(let a of world.allies)a.root.visible=cam.position.z>-72
   fx.update(dt,battle?battle.missiles:combat.shots,cam,s.glass?.tele&&phase==='walk'?16:0)
   if(pipe)present(frameScene,s,dt,battle,phase,inside,pilotView,review)
   else renderer.render(frameScene,cam)
   return fade
 }
 function bodies(role=null,battle=null){
  const ids=[...(role===null?outfit.mech:[outfit.mech[role]]),...(battle?.controllers||[]).map(c=>c.me?.wear?.mech?.[c.me.role])].map(id=>skin(id,'mech')?.body).filter(Boolean)
  return Promise.race([Promise.all([...new Set(ids)].map(id=>assemble.body(id).catch(()=>{}))),new Promise(r=>setTimeout(r,20000))])
 }
 // The launch film borrows the player's own machine, pilot and cockpit, and puts everything back afterwards.
 let reel=null,kept=null
 const film=pipe&&{
  get total(){return reel?.total||0},
  async open(role,quality,tick,go){
   const [{cinema}]=await Promise.all([import('./film.js'),bodies(role)]);if(!go())return false
   sleeves(false);viewRig(combat,false,0,false);setVeil(player,false,false,0);player.equip(role);dressed(role);player.root.visible=true;for(const r of [...foes,...friendly])r.root.visible=false
   reel??=cinema({renderer,pipe,heavens,assemble,makePilot,player,pit,seat,rider,hero:soldier,skin,suit:()=>skin(outfit.suit,'suit')})
   const was={sky:heavens.index,haze:G.gHaze.value,dims:G.gDimB.value.map(q=>q.w)};for(const k of ['gFog','gScat','gMurk','gHallC','gWeather','gAmb','gSun','gSunC'])was[k]=G[k].value.clone();kept??=was
   this.fit(quality);return reel.ready(role,tick,undefined,go)
  },
  // The film keeps its shape on a phone held upright: a band across the middle.
  fit(quality){
   const least=1.45,tall=innerWidth/innerHeight<least;box=tall?{w:innerWidth,h:Math.round(innerWidth/least),iw:innerWidth,ih:innerHeight}:{w:innerWidth,h:innerHeight,iw:innerWidth,ih:innerHeight}
   parent.style.cssText=tall?`top:${Math.round((innerHeight-box.h)/2)}px;bottom:auto;height:${box.h}px`:'';resize(quality);reel.shape(box.w/box.h)
  },
  frame(t,dt,quality){if(box.iw!==innerWidth||box.ih!==innerHeight)this.fit(quality);pipe.ahead=false;return reel.frame(t,dt)},
  close(quality){
   if(!kept)return
   box=null;parent.style.cssText='';reel.leave();G.gHaze.value=kept.haze;kept.dims.forEach((w,i)=>{G.gDimB.value[i].w=w});for(const k in kept)if(k[0]==='g')G[k].value.copy(kept[k])
   if(kept.sky>=0)heavens.use(kept.sky,renderer.skies[kept.sky%3]);heavens.mesh.removeFromParent();if(climate)scene.add(heavens.mesh);kept=null
   scene.add(player.root,player.shade,soldier.root,shadow,pit.rig);player.root.visible=pit.rig.visible=soldier.root.visible=false;lastScene=null;resize(quality)
  }
 }
 // The walk through the carrier borrows the same things.
 let ship=null
 const tour=pipe&&{
  async open(role,quality,tick,go,more){
   const [{voyage}]=await Promise.all([import('./tour.js'),bodies()]);if(!go())return null
   sleeves(false);viewRig(combat,false,0,false);setVeil(player,false,false,0);dressed(role);player.root.visible=false;pit.rig.visible=false;for(const r of [...foes,...friendly])r.root.visible=false
   const was={sky:heavens.index,haze:G.gHaze.value,dims:G.gDimB.value.map(q=>q.w)};for(const k of ['gFog','gScat','gMurk','gHallC','gWeather','gAmb','gSun','gSunC'])was[k]=G[k].value.clone();kept??=was
   ship??=voyage({renderer,pipe,heavens,assemble,makePilot,hero:soldier,skin,dressUp:(m,role)=>repaintIf(m,skin(outfit.mech[role],'mech',role),skin(outfit.arms[role],'arms',role))})
   this.fit(quality);pipe.ahead=false;return await ship.open(role,tick,go,more)?ship:null
  },
  fit(quality){box=null;resize(quality);ship.shape(innerWidth/innerHeight)},
  close(quality){
   if(!kept)return
   ship.leave();G.gHaze.value=kept.haze;kept.dims.forEach((w,i)=>{G.gDimB.value[i].w=w});for(const k in kept)if(k[0]==='g')G[k].value.copy(kept[k])
   if(kept.sky>=0)heavens.use(kept.sky,renderer.skies[kept.sky%3]);heavens.mesh.removeFromParent();if(climate)scene.add(heavens.mesh);kept=null
   scene.add(player.root,player.shade,soldier.root,shadow,pit.rig);player.root.visible=pit.rig.visible=soldier.root.visible=false;lastScene=null;resize(quality)
  }
 }
 return {renderer,backend,draw,pit,combat,cam,resize,fx,film,tour,summon,wear(o){outfit=o},
  // Skins that are machines of their own: have their shapes at hand before the curtain goes up. No role: all four.
  bodies,
  still:pipe?24:0,get ratio(){return ratio},get fine(){return pipe?Math.round(ratio/steps[steps.length-1][3]*100):0},
  // From one frame to the next: only the drawn share changes.
  size(q){ratio=q;pipe.fit(share(steps[step][3]))},climb,
  // Drawing ahead: `ahead(true)` leaves the last step of the next picture to show(). `empty` tells, once,
  // that the canvas was made anew and has to be filled in this very beat.
  get canLead(){return !!pipe&&pipe.lean},ahead(on){pipe.ahead=on},show(){return pipe?pipe.show():false},get empty(){const b=blank;blank=false;return b}}
}

// Keep the over-shoulder sight line clear of the gun arm. Back walls shorten
// the boom, so widen the lens near cover instead of clipping into the hull.
export function chaseCamera(cam,combat,motion,aspect,dt){
 const m=combat.me,portrait=aspect<1
 const center=m.p.clone().add(v(0,12.45,0)),dir=combat.direction()
 const offset=portrait?clamp(16*aspect,6.4,10.3):clamp(7.36*aspect,10.25,15.6)
 const side=v(offset,0,0).applyAxisAngle(up,m.yaw)
 // Rise for close combat. Use actual distance to avoid abrupt changes.
 let distance=55
 for(const e of combat.enemies)if(e.hp>0){
   const delta=e.p.clone().sub(m.p),d=delta.length()
   if(d<distance)distance=Math.min(distance,mix(55,d,ease((delta.normalize().dot(dir)-.17)/.52)))
 }
 // Ease out more slowly after passing an enemy and when the target is destroyed.
 const memory=cam.userData
 if(memory.subject===m&&dt>0)distance=mix(memory.range,distance,1-Math.exp(-dt*(distance<memory.range?10:3.6)))
 memory.range=distance;memory.subject=m
 const near=1-ease((distance-9)/46)
 const close=motion?1-ease((distance-10)/(portrait?38:23)):0
 const reachBack=mix(portrait?36:30,14,close)
 const boom=dir.clone().multiplyScalar(-reachBack).add(v(0,6+near*7+close*21+(portrait?9*(1-close):0),0)).add(side)
 const reach=combat.wall(center,boom.clone().normalize(),boom.length())
 const span=Math.max(.25,reach-.91)
 cam.position.copy(center).add(boom.setLength(span))
 const look=center.clone().addScaledVector(dir,(portrait?43:58)*(1-close)**2+distance*.76*close).add(v(0,-6.18+close*4.3-(portrait?1.5*(1-close):0),0))
 // The boom can slip under a lintel that then hangs in front of the lens. Come in
 // past anything that stands between the lens and the machine.
 let pull=0
 if(combat.battle&&span>9){
  const rise=center.clone().addScaledVector(dir,200)
  for(const to of [look,rise]){
   const sight=to.clone().sub(cam.position),far=Math.min(sight.length(),span)
   const hit=combat.wall(cam.position,sight.normalize(),far)
   if(hit<far-.05)pull=Math.max(pull,clamp((hit+1.6)/Math.max(.35,-sight.dot(boom)/span),0,span-7))
  }
 }
 if(dt>0&&memory.pull!==undefined)pull=mix(memory.pull,pull,1-Math.exp(-dt*(pull>memory.pull?16:5)))
 memory.pull=pull
 const held=Math.max(Math.min(span,7),span-pull)
 if(held<span)cam.position.copy(center).add(boom.setLength(held))
 cam.lookAt(look)
 const tight=1-ease((held-9)/21)
 return (portrait?71:58)+(portrait?21:30)*tight+(motion?m.drive.power*7.1:0)
}
