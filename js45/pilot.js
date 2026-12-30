import {bodyPose} from './gait.js'
import {footOn} from './cabin.js'
import {arm,whole,reach,LEFT,MUZZLE,SIGHT} from './arms.js'
import {sew,pin} from './finery.js'
import {finish as enamel,average,livery} from './skins.js'
import {binary,T,v,up,TAU,clamp,ease,mix,group,mesh,flat,metal,face,radial,sheet,seed,Batch,gfx} from './parts.js'
// Rigid pads conceal the adjoining soft sections. Limb lengths are in metres.
const down=v(0,-1,0)
function limb(upper,lower,root,end,pole,a,b){
 const direction=end.clone().sub(root),d=clamp(direction.length(),Math.abs(a-b)+.00001,a+b-.00001)
 direction.normalize()
 const offset=(d*d+a*a-b*b)/(2*d)
 const hinge=pole.addScaledVector(direction,-direction.dot(pole)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-offset*offset))).addScaledVector(direction,offset).add(root)
 upper.position.copy(root);lower.position.copy(hinge)
 upper.quaternion.setFromUnitVectors(down,hinge.clone().sub(root).normalize())
 lower.quaternion.setFromUnitVectors(down,end.clone().sub(hinge).normalize())
}
// Knees keep their own hinge: the axis follows the leg's heading, so pads and
// calves stay in line even when the shin folds up behind the thigh.
const X=v(),Y=v(),Z=v(),M=new T.Matrix4()
function hinge(part,from,to,right){
 Y.copy(from).sub(to).normalize();X.copy(right).addScaledVector(Y,-Y.dot(right)).normalize();Z.crossVectors(X,Y)
 part.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z))
}
const Q=new T.Quaternion(),E=new T.Euler(),elbowAxis=v()
const turned=(x,y,z)=>new T.Quaternion().setFromEuler(E.set(x,y,z,'YXZ'))
function flightFabric(){
 const {g,map}=sheet(256,256,true),random=seed(183)
 g.fillStyle='#f8f8f8';g.fillRect(0,0,256,256)
 g.fillStyle='#18223212'
 for(let i=0;i<256;i+=4){g.fillRect(0,i,256,1);g.fillRect(i,0,1,256)}
 for(let j=0;j<6500;j++)g.fillRect(random()*256,random()*256,1+random(),1)
 return map
}
// On a distant runner a boot can cover fewer than four pixels. Group
// nearby vertices per joint, leaving the same bone pivots and weapon grip.
// The result is shared by every runner, including on the CPU renderer.
function distantPart(g,name){
 const cell=name==='carbine'||name==='launcher'||name.startsWith('hand')?.036:.061
 const a=g.attributes,points=[],colors=[],uv=[],grade=[],ids=new Map(),weights=[]
 const links=new Uint16Array(a.position.count)
 for(let i=0;i<a.position.count;i++){
  const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i)
  const key=Math.floor(x/cell)*16384+Math.floor(y/cell)*128+Math.floor(z/cell)
  let j=ids.get(key)
  if(j===undefined){
   j=ids.size;ids.set(key,j);weights.push(0)
   points.push(0,0,0);colors.push(0,0,0)
   uv.push(a.uv.getX(i),a.uv.getY(i));grade.push(a.grade?a.grade.getX(i):0)
  }
  links[i]=j;weights[j]++
  for(let k=0;k<3;k++){
   points[j*3+k]+=a.position.array[i*3+k]
   colors[j*3+k]+=a.color.array[i*3+k]
  }
 }
 for(let i=0;i<points.length;i++){
  points[i]/=weights[Math.floor(i/3)]
  colors[i]/=weights[Math.floor(i/3)]
 }
 const indices=[],seen=new Set(),source=g.index.array
 for(let i=0;i<source.length;i+=3){
  const x=links[source[i]],y=links[source[i+1]],z=links[source[i+2]]
  if(x===y||x===z||y===z)continue
  const key=(x*65536+y)*65536+z
  if(!seen.has(key)){seen.add(key);indices.push(x,y,z)}
 }
 if(!indices.length)return g
 const low=new T.BufferGeometry()
 for(const [key,data,n] of [['position',points,3],['color',colors,3],['uv',uv,2]])low.setAttribute(key,new T.Float32BufferAttribute(data,n))
 if(a.grade)low.setAttribute('grade',new T.Float32BufferAttribute(grade,1))
 low.setIndex(indices);low.computeVertexNormals();low.computeBoundingSphere()
 return low
}
// The pilot was modelled by hand-written tools: a draped suit, plates in layers, hardware. Each joint is there
// twice, for a close look and for a few steps away; the rest is made from the second. A corner is 12 bytes:
// place, normal, which dye, how much light reaches it, and what it is made of.
export async function loadPilot(){
 const [info,bytes]=await Promise.all([fetch('crew1.json?v=41').then(r=>r.json()),binary('crew1')])
 const data=new DataView(bytes),shapes={},plain={},ids={},rich=gfx.on
 for(const section of info.layout){
  const light=section.name.endsWith('_'),name=light?section.name.slice(0,-1):section.name
  if(!light&&!rich)continue
  const g=new T.BufferGeometry(),n=section.end-section.start,pos=new Float32Array(n*3),nrm=new Float32Array(n*3),uv=new Float32Array(n*2),grade=new Float32Array(n),id=new Uint8Array(n),lit=new Uint8Array(n)
  for(let e=0,i=section.start*12;e<n;e++,i+=12){
   for(let k=0;k<3;k++){pos[e*3+k]=data.getInt16(i+k*2,true)/20000;nrm[e*3+k]=data.getInt8(i+6+k)/127}
   id[e]=data.getUint8(i+9);lit[e]=data.getUint8(i+10);grade[e]=data.getUint8(i+11)
   if(!rich){const nx=nrm[e*3],ny=nrm[e*3+1];uv[e*2]=(Math.abs(nx)>.64?pos[e*3+2]:pos[e*3])*3.8;uv[e*2+1]=(Math.abs(ny)>.71?pos[e*3+2]:pos[e*3+1])*3.8}
  }
  for(const [key,arr,size] of [['position',pos,3],['normal',nrm,3],['uv',uv,2],['grade',grade,1]])g.setAttribute(key,new T.BufferAttribute(arr,size))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,info.indexOffset+section.offset*2,section.count),1))
  g.computeBoundingSphere();g.userData={id,lit};(light?plain:shapes)[name]=g
 }
 if(!rich)Object.assign(shapes,plain)
 const VISOR=['0b0f14','23170b','5a3a16','b56a22','e2a24c','5b4a36','2c3942','0f1820']
 const glass=[1e9,-1e9,1];{const p=shapes.head.attributes.position,id=shapes.head.userData.id;for(let i=0;i<p.count;i++)if(id[i]===12){glass[0]=Math.min(glass[0],p.getY(i));glass[1]=Math.max(glass[1],p.getY(i))}}
 // The colours of one suit, corner by corner. `soft` stands in for a woven pattern where there is none.
 function dye(g,look,soft){
  const {id,lit}=g.userData,at=g.attributes.position,grade=g.attributes.grade,ink=info.colors.map((h,i)=>{const c=new T.Color('#'+(look?.pal[i]??h));return soft&&look.cloth.includes(i)?c.multiply(soft):c}),bands=(look?.visor||VISOR).map(h=>new T.Color('#'+h)),out=new Float32Array(at.count*3),q=new T.Color()
  for(let n=0;n<at.count;n++){
   const index=id[n];let c=ink[index],light=lit[n]/200
   if(index===12){
    // A coated shield: the metal in it takes the colours of the sky below, the seat and the horizon.
    const a=Math.abs(at.getX(n)),k=clamp((at.getY(n)-glass[0])/(glass[1]-glass[0])),tone=clamp(k*6.1+a*2.6,0,6.99),e=Math.floor(tone)
    c=q.copy(bands[e]).lerp(bands[e+1],tone-e);if(a>.10)c.multiplyScalar(mix(1,.5,clamp((a-.10)/.03)))
   }else if(grade.getX(n)===6)light*=rich?1:2.6
   out[n*3]=c.r*light;out[n*3+1]=c.g*light;out[n*3+2]=c.b*light
  }
  return new T.BufferAttribute(out,3)
 }
 const GUNS=['carbine','launcher']
 const cloth=metal(0xffffff,{...(rich?{}:{map:flightFabric()}),vertexColors:true,specular:0x242b31,shininess:24,pbr:{nrm:'cloth',space:'object',scale:8.5,metal:0,bump:.9,rough:1,defines:{G_CREW:1}}})
 // A suit in one of its colourings: near, a few steps off and far away, the cloth.
 const wardrobe=new Map(),racks=new Map()
 function suit(look){
  const key=look?.id||'';if(wardrobe.has(key))return wardrobe.get(key)
  const soft=look?.coat?average(look.coat):null,woven=soft&&rich
  const dress=(g,flat)=>{const o=new T.BufferGeometry();o.index=g.index;o.attributes={...g.attributes,color:dye(g,look,rich&&!flat?null:soft)};o.boundingSphere=g.boundingSphere;if(woven&&!flat)o.setAttribute('coat',new T.Float32BufferAttribute(Array.from(g.userData.id,i=>+look.cloth.includes(i)),1));return o}
  // The colours of a level are worked out when it is first shown.
  const make={near:n=>dress(shapes[n]),some:n=>rich?dress(plain[n]):out.near[n],far:n=>{const q=woven?dress(plain[n],true):out.some[n];return distantPart(q,n)}}
  let fabric=cloth;if(woven){fabric=cloth.clone();fabric.defines={...cloth.defines,G_SKIN:1,G_COATED:1,...livery(look)};fabric.userData={coat:enamel(look)}}
  const out={cloth:fabric};for(const k in make){let all=null;Object.defineProperty(out,k,{get(){if(!all){all={};for(const n in shapes)all[n]=make[k](n)}return all}})}wardrobe.set(key,out);return out
 }
 const rack=(i,look)=>{const key=i+(look?.id||'');if(!racks.has(key))racks.set(key,distantPart(whole(i,look),GUNS[i]));return racks.get(key)}
 const bloom=radial(),flame=new T.ConeGeometry(1,1,12).translate(0,.5,0)
 return function createPilot(parent,first=0){ // `first`: the level it starts with
  const root=group(parent),j={},jets=[]
  let set=suit(null)
  for(const [name,geo] of Object.entries(first?set.some:set.near))j[name]=mesh(root,geo,cloth,0,0,0)
  for(const [i,name] of GUNS.entries())j[name]=arm(root,i,rack(i,null))
  for(let s of [-1,1])for(let rear of [false,true]){
   const nozzle=group(j.pack,s*.144,rear?.045:-.17,rear?.19:.094)
   nozzle.rotation.x=rear?Math.PI/2:Math.PI
   for(let k=0;k<2;k++)mesh(nozzle,flame,flat(k?0xe0ffff:0x20aaff,{depthWrite:false,transparent:true,opacity:k?.95:.54,blending:T.AdditiveBlending}),0,0,0,k?.026:.05,k?.26:.56,k?.026:.05)
   jets.push({nozzle,rear,s})
  }
  const core=group(j.pack,0,.055,.21)
  const plate=metal(0x3c2917),light=flat(0xffb62c,{glow:3})
  mesh(core,new T.BoxGeometry(.158,.217,.075),plate,0,0,0)
  for(let z of [-1,1])mesh(core,new T.BoxGeometry(.016,.19,.088),light,.064*z,0,0)
  for(let h of [-1,0,1])mesh(core,new T.BoxGeometry(.077,.022,.019),light,0,h*.041,.038)
  const flash=group(root),api={}
  mesh(flash,flame,flat(0xffdc82,{glow:7}),0,0,0,.048,.28,.048)
  const spark=new T.Sprite(new T.SpriteMaterial({color:0xffaf4c,map:bloom,blending:T.AdditiveBlending,depthWrite:false}))
  spark.scale.setScalar(.53);flash.add(spark)
  const eyeTo=v();let stamp,hold=0,low=0,reduced=first;const level=()=>[set.near,set.some,set.far][reduced]
  function pose(u,t,seated=false,controls=null,first=false,carrying=false){
   const own=first;if(seated)first=false // `own` arms, as whoever wears them sees them
   core.visible=carrying
   const motion=seated?null:bodyPose(u,t)
   const step=Math.sin(u.cycle*TAU),walk=motion?.walk||0
   const drift=Math.sin(3.25*t)*.004,kick=u.recoil||0,turn=u.turn||0
   const hip=seated?v(0,-.69,.043):motion.hip
   j.pelvis.position.copy(hip)
   j.pelvis.rotation.set(seated?0:motion.pitch*.37,motion?.hipYaw||0,seated?0:-.06*motion.weight-.39*motion.bank,'YXZ')
   // Shots, reloads and sidesteps bring the weapon up to the eye. A plain run
   // carries it across the chest, where it rides with the shoulders.
   const dt=clamp(t-(stamp??t),0,.1);stamp=t
   if(!seated){
    if(u.recoil>0||u.flash>0||u.reload>0||u.scope>0)hold=.95
    else hold=Math.max(0,hold-dt)
    const want=u.arms||first?0:motion.run*walk*ease((motion.ahead*(u.moveF??1)-.42)/.34)*(hold>0?0:1)*(1-motion.flight)*(1-motion.thrust)
    low+=(want-low)*(dt?1-Math.exp(-dt*(want<low?19:6.5)):1)
    if(!(low>=0&&low<=1))low=0
    if(!(hold>=0))hold=0
   }
   const loose=u.arms?1:low,swing=motion?motion.lead*(u.arms===true||!u.arms?1:.35):0
   const lean=seated?-.106+.07*kick:motion.pitch+.115*u.pitch*(1-.6*low)+.053*kick
   j.torso.position.copy(hip).y+=.066+drift
   const roll=seated?-.041*(u.strafe||0):-.81*motion.bank+.061*motion.weight
   const twist=seated?.088*turn-.07*(u.strafe||0):-.238*(1-loose)+swing*mix(.045,mix(.10,.21,motion.run),loose)-.118*turn
   j.torso.rotation.set(lean,twist,roll,'YXZ')
   const chest=(x,y,z)=>v(x,y,z).applyQuaternion(j.torso.quaternion).add(j.torso.position)
   const cheek=!first&&!seated&&!u.arms?ease(u.scope||0):0 // the head goes down to the stock
   j.head.position.copy(chest(.014*cheek,.577-.026*cheek,-.048*cheek))
   j.head.rotation.set((seated?.28:.64)*u.pitch-.076+.016*Math.sin(t*1.84)+kick*.064+(motion?.pitch||0)*.16*(1-loose),
    turn*.31+(seated?.067:.041)*Math.sin(t*1.46)-.09*(u.strafe||0),.28*roll,'YXZ')
   if(cheek){j.head.rotation.x-=.10*cheek;j.head.rotation.z-=.17*cheek}
   j.pack.visible=!seated&&!first
   j.pack.position.copy(chest(0,.315,.113));j.pack.quaternion.copy(j.torso.quaternion)
   if(j.pack.visible){
    const inverse=j.pack.quaternion.clone().invert()
    const thrust=motion.thrust,f=u.moveF??1,x=u.moveX||0
    for(const {nozzle,rear,s} of jets){
     const power=rear?thrust:Math.max(thrust*.6,u.air?.74+.23*motion.climb:0)
     nozzle.visible=power>.027
     if(!nozzle.visible)continue
     const exhaust=rear?v(-x*.78+s*.125,-.32-.22*motion.climb,f*.84+.22):v(s*.091-x*.27,-1,.18+f*.32*thrust)
     nozzle.quaternion.setFromUnitVectors(up,exhaust.normalize().applyQuaternion(inverse))
     nozzle.scale.y=power*(rear?2.04:1.37)*(.91+.105*Math.sin(86*t+s))*(1+s*x*.126)
    }
   }
   const heavy=u.weapon===1,gun=heavy?j.launcher:j.carbine,peer=seated||u.arms?0:ease((u.scope||0)/(first?.8:1))
   j.carbine.visible=!seated&&!heavy&&!u.arms;j.launcher.visible=!seated&&heavy&&!u.arms
   const pitch=clamp(u.pitch,-1.2,1.25)
   const shoulderAt=s=>chest(.205*s,.448,0)
   const gripAt=s=>s>0?v():reach(u,+heavy,LEFT[+heavy].clone())
   const wristOffset=v(0,-.01,.061)
   if(!seated){
    let reloading=Math.max(0,u.reload||0),dip=Math.sin(Math.PI*clamp(reloading/(heavy?2.2:1.25)))
    const carry=first?0:clamp(1-(u.recoil||0)*2)*(.135*walk+.11*motion.run*walk+.096*motion.thrust)
    gun.scale.z=1
    gun.rotation.set(pitch+kick*(heavy?.119:.056)-.59*dip-carry,.012+walk*step*.027,-.36*dip-.036+(first?0:.39*roll),'YXZ')
    gun.position.set(heavy?.172:.146,heavy?-.062:-.103,-.306+kick*.062)
    gun.position.applyQuaternion(gun.quaternion).add(chest(0,.416,-.006))
    // The long tubes swing clear of the shoulder and the pack when they point up, and of the helmet when they point down.
    if(heavy){const p=clamp(pitch,-1,1);gun.position.add(v(p>0?.085*p:-.050*p,p>0?.075*p:0,p>0?-.045*p:0).applyQuaternion(j.torso.quaternion))}
    const beat=Math.cos(motion.phase*2)*walk*motion.run
    gun.position.y-=.011*beat*(1-low);gun.position.x+=.012*motion.lead*motion.run*(1-low)
    if(low>.001){
     const port=j.torso.quaternion.clone().multiply(heavy?turned(.20+.03*beat,.62-.07*motion.lead,-.10):turned(.34+.045*beat,1.02-.10*motion.lead,-.16))
     const place=heavy?chest(.215+.012*motion.lead,.085-.016*beat,-.235):chest(.185+.018*motion.lead,.115-.020*beat,-.255-.012*motion.lead)
     gun.position.lerp(place,low);gun.quaternion.slerp(port,low)
    }
    if(first){
      const bob=walk*mix(.35,1,motion.run)*(1-clamp(hold*3)*.7),side=Math.sin(motion.phase)
      gun.position.set((heavy?.200:.148)+.010*side*bob,(heavy?-.330:-.203)-.009*Math.cos(motion.phase*2)*bob,-.35+kick*.062)
      gun.rotation.z+=.022*side*bob;gun.rotation.x-=.012*Math.cos(motion.phase*2)*bob
      if(peer>0){
       // Up to the eye: the eyepiece ends where the eye is, square to it.
       // The carbine is never quite still there: step, turn and shot move the tube round the lit mark, not the mark.
       // So close to the eye the deep hood would be a tunnel: for the one who looks through it the gun is drawn shorter.
       if(!heavy)gun.scale.z=1-.66*peer
       eyeTo.copy(SIGHT[+heavy]).negate();eyeTo.z=eyeTo.z*gun.scale.z-(heavy?.150:.078)
       if(!heavy){eyeTo.x+=.0020*side*walk-.0026*(u.leanX||0);eyeTo.y+=-.0014*Math.cos(motion.phase*2)*walk+.0022*(u.leanY||0)+.0022*kick;eyeTo.z+=.005*kick;gun.rotation.x-=kick*.036*peer}
       gun.position.lerp(eyeTo,peer);gun.position.y-=.05*Math.sin(Math.PI*peer);gun.rotation.y*=1-peer;gun.rotation.z*=1-peer;gun.rotation.z+=.10*Math.sin(Math.PI*peer)
      }
      gun.position.applyAxisAngle(v(1,0,0),pitch).add(v(0,1.64-.03*peer,0))
    }else if(peer>0){
     // The same for whoever watches: the gun rises until its sight stands before the visor.
     gun.position.lerp(eyeTo.copy(SIGHT[+heavy]).negate().add(v(0,0,heavy?-.205:-.299)).applyQuaternion(gun.quaternion).add(v(0,.085,-.015).applyQuaternion(j.head.quaternion)).add(j.head.position),peer)
    }
    // Keep both grips in the reach envelopes of the shoulders, even at high elevation.
    // Translate the held prop as one rigid piece before solving the two elbows.
    if(!first)for(let s of [-1,1,-1,1,-1,1]){
     const arm=gripAt(s).add(wristOffset).applyQuaternion(gun.quaternion).add(gun.position).sub(shoulderAt(s))
     const reach=arm.length()
     if(reach>.576)gun.position.addScaledVector(arm,.576/reach-1)
    }
    gun.act(u,first)
    flash.visible=u.flash>0;const hue=armed?.flash||'#ffdc82';if(flash.hue!==hue){flash.hue=hue;flash.children[0].material.color.set(hue);spark.material.color.set(armed?.flash||'#ffaf4c')}
    flash.position.copy(MUZZLE[+heavy].clone().applyQuaternion(gun.quaternion).add(gun.position))
    flash.rotation.copy(gun.rotation);flash.rotateX(-Math.PI/2);
    // Where the bore is, for whoever draws the shot.
    api.bore??=v();api.bore.copy(flash.position);root.updateWorldMatrix(true,false);root.localToWorld(api.bore)
    if(gfx.on)flash.visible=false
    if(u.flash>0&&u.flash>(api.lit||0)&&api.onshot)api.onshot(api.bore,v(0,0,-1).applyQuaternion(gun.quaternion).transformDirection(root.matrixWorld),+heavy,root.localToWorld(v(.030,.085,first&&gun.scale.z<1?-.46:-.09).multiply(gun.scale).applyQuaternion(gun.quaternion).add(gun.position)),armed?.flash,first&&(u.scope||0)>.6)
    api.lit=u.flash
   }else flash.visible=false
   for(let s of [-1,1]){
    const side=s<0?'L':'R',hand=j['hand'+side],upper=j['upper'+side],fore=j['fore'+side],boot=j['boot'+side]
    const shoulder=shoulderAt(s)
    let pole=null
    if(u.arms===true){
     // Empty hands pump opposite the legs, elbows bent more in front than behind.
     const run=motion.run,k=-s*motion.lead,front=(k+1)/2
     const a=walk*mix(mix(-.36,.30,front),mix(-1.02,.50,front),run)+.05*(1-walk),bend=mix(mix(.16,mix(.22,.55,front),walk),mix(1.42,1.95,front),run*walk)
     const out=mix(.10,mix(.36,.17,front),run*walk)*s,inward=s*mix(.02,mix(.02,-.40,front),run*walk)
     const tq=j.torso.quaternion,dir=(a,x)=>v(x,-Math.cos(a),-Math.sin(a)).normalize().applyQuaternion(tq)
     const arm=dir(a,out),low=dir(a+bend,inward),elbow=shoulder.clone().addScaledVector(arm,.312)
     const wrist=elbow.clone().addScaledVector(low,.274)
     Y.copy(low).negate();X.set(1,0,0).applyQuaternion(tq);X.addScaledVector(Y,-Y.dot(X)).normalize();Z.crossVectors(X,Y)
     // The hand's own axis runs along the forearm: -z forward, y toward the thumb.
     hand.quaternion.setFromRotationMatrix(M.makeBasis(X,Z.clone().negate(),Y.clone()))
     hand.position.copy(wrist).sub(wristOffset.clone().applyQuaternion(hand.quaternion))
     pole=elbow.sub(shoulder.clone().lerp(wrist,.5))
    }else if(u.arms){ // [right, left] wrist targets in body space
     const p=u.arms[s>0?0:1]
     hand.position.set(p[0],p[1],p[2]).applyQuaternion(j.torso.quaternion).add(j.torso.position)
     hand.quaternion.copy(j.torso.quaternion).multiply(p[3]===undefined?turned(.5,0,0):turned(p[3],p[4]||0,p[5]||0))
    }else if(seated){
     const stick=controls[s<0?0:1]
     hand.quaternion.copy(stick.quaternion)
     hand.position.set(0,.118,0).applyQuaternion(hand.quaternion).add(stick.position)
     hand.position.z-=.212
    }else{
     hand.position.copy(gripAt(s))
     hand.position.applyQuaternion(gun.quaternion).add(gun.position)
     hand.quaternion.copy(gun.quaternion)
     // Across the chest the left hand holds the fore-end from underneath.
     if(low>.001)hand.quaternion.multiply(Q.identity().slerp(s<0?turned(.55,-1.35,0):turned(.15,-.35,0),low))
    }
    const wrist=wristOffset.clone().applyQuaternion(hand.quaternion).add(hand.position)
    limb(upper,fore,shoulder,wrist,pole||v(s*(.32+(motion?.thrust||0)*.16+.25*low),-1,.31+(motion?.run||0)*walk*.13),.312,.274)
    // The forearm turns on the hinge of the elbow, so that its guards stay on the outside of the bend.
    elbowAxis.copy(fore.position).sub(shoulder).normalize().cross(X.copy(wrist).sub(fore.position).normalize());if(elbowAxis.lengthSq()>1e-7)hinge(fore,fore.position,wrist,elbowAxis.normalize())
    // The guard hangs from the shoulder and follows the arm half way. Seen from inside the helmet it would fill the view.
    const guard=j['guard'+side];guard.visible=!own;guard.position.copy(shoulder);guard.quaternion.copy(j.torso.quaternion).slerp(upper.quaternion,.52)
    if(pins['upper'+side])pins['upper'+side].visible=!!dressed?.rare_&&reduced<2&&!own
    const foot=motion?.feet[+(s>0)]
    const thigh=hip.clone().add(foot?.anchor||v(s*.095,0,0))
    const pedal=seated&&(u.chair?{at:v(s*.115,u.chair,-.385),pitch:0}:0||footOn(u.tread?.[+(s>0)]||0,s)),end=pedal?pedal.at:foot.ankle
    const yaw=foot?.yaw??-s*.09
    const knee=v(.085*s*(1-(motion?.run||0)*walk*.7),0,-1).applyAxisAngle(up,yaw),upperLeg=j['thigh'+side],shin=j['shin'+side]
    limb(upperLeg,shin,thigh,end,knee,.43,.41)
    if(!seated){const right=v(1,0,0).applyAxisAngle(up,yaw);hinge(upperLeg,thigh,shin.position,right);hinge(shin,shin.position,end,right)}
    boot.position.copy(end)
    boot.rotation.set(foot?.pitch??pedal.pitch,yaw,foot?.roll||0,'YXZ')
    for(const name of ['thigh','shin','boot'])j[name+side].visible=!first
   }
   for(const k of ['head','torso','pelvis'])j[k].visible=!first
  }
  // 0 close by, 1 a few steps away, 2 (or true) far off.
  function detail(k){
   k=k===true?2:+k
   if(reduced===k)return
   reduced=k
   {const L=level();for(const e in shapes)j[e].geometry=L[e]}
   for(const e of GUNS)j[e].detail(k>1)
   for(const e in pins)pins[e].visible=!!dressed?.rare_&&k<2
  }
  // Another suit, another finish on the guns. Nothing about the pilot changes but the colours.
  let dressed=null,armed=null;const pins={}
  function wear(look,guns){
   look||=null;guns||=null
   if(look!==dressed){dressed=look;set=suit(look);{const L=level();for(const k in shapes){j[k].geometry=L[k];j[k].material=set.cloth}}
    if(look?.rare_)for(const [k,q] of sew(shapes))pins[k]??=pin(j[k],q);for(const k in pins)pins[k].visible=!!look?.rare_&&reduced<2}
   if(guns!==armed){armed=guns;for(const [i,name] of GUNS.entries())j[name].wear(guns,rack(i,guns))}
  }
  return Object.assign(api,{root,j,pose,detail,wear})
 }
}


// Cockpit structure behind the normal forward-facing camera.
export function scout(scene){
 const root=group(scene),b=new Batch(),rotors=[]
 b.box(0x2d3942,0,0,0,1.04,.54,.92)
 b.box(0xb9321e,0,.28,0,1.14,.152,.999)
 b.box(0x111923,0,-.061,-.536,.66,.27,.24)
 b.box(0xff501d,0,-.02,-.668,.497,.126,.061,0,0,0,'light')
 for(let s of [-1,1]){
  b.box(0x646977,s*.704,.034,0,.51,.17,.21)
  b.add(new T.TorusGeometry(.52,.089,6,16),0x1a232b,s*1.255,.081,0,1,1,1,Math.PI/2)
  const rotor=group(root,s*1.255,.08,0)
  for(let i=0;i<2;i++)mesh(rotor,new T.BoxGeometry(.86,.027,.093),flat(0x657480),0,0,0).rotation.y=i*1.57
  rotors.push(rotor)
  b.box(0xff5922,s*.324,-.349,0,.142,.143,.61)
 }
 b.finish(root)
 return function show(d,t){
  root.visible=!!d&&d.hp>0
  if(!root.visible)return
  root.position.copy(d.p);root.rotation.set(.064,d.yaw,.17*Math.sin(t*2))
  rotors.forEach((o,i)=>o.rotation.y=t*(i?28:-28))
 }
}
