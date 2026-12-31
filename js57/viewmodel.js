import {cutPose} from './grip.js'
import {T,v,group,mesh,flat,radial,clamp,mix} from './parts.js'
// The same weapon geometry is mounted in the stabilised camera rig in pilot view.
export function equipment(rig,actor){
 // The camera eye is in the head, so the weapon hangs well below the line of sight.
 const frame=group(rig,.95,-1.15,-1.9),arm=group(frame),latch=group(frame)
 const parts=['rifle','pod','rail','blade'].map(name=>{
   const ref=actor.j[name]
   return mesh(arm,ref.geometry,ref.material,0,0,0)
 })
 // The cannon's barrel slides, so it is a part of its own.
 const run=mesh(parts[1],actor.ordnance.slide[0].geometry,actor.ordnance.slide[0].material,0,0,0)
 const off=group(frame);frame.visible=false // until the pilot has a machine under way
 const second=mesh(off,actor.j.rifle.geometry,actor.mat,0,0,0)
 const shield=mesh(latch,actor.j.shield.geometry,actor.mat,0,0,0)
 shield.rotation.y=-Math.PI*.5
 // The left arm that carries it: the outside of the forearm sits on the box at the back of the shield, just as
 // on the machine seen from outside; the upper arm comes in from the lower left.
 const limb=group(latch),names=['armL','elbowL','handL'],sleeve=names.map(n=>mesh(limb,actor.j[n].geometry,actor.mat,0,0,0))
 const fingers=actor.j.handL.children.filter(o=>o.isMesh&&o.geometry).map(o=>[mesh(sleeve[2],o.geometry,o.material,0,0,0),o])
 const along=(m,d,out)=>{const y=d.normalize().negate(),x=out.addScaledVector(y,-out.dot(y)).normalize();m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,v().crossVectors(x,y)))}
 function carry(){
  const [upper,fore,hand]=sleeve,j=actor.j,HUG=actor.hug
  if(fore.geometry!==j.elbowL.geometry||!limb.userData.set){
   limb.userData.set=true
   along(fore,v(.98,.18,0),v(0,0,1));fore.position.set(-HUG.clip[2],1.75,HUG.clip[0]).sub(v().fromArray(HUG.at).applyQuaternion(fore.quaternion))
   along(upper,v(.26,.74,-.62),v(.2,0,1));upper.position.copy(fore.position).sub(j.elbowL.position.clone().applyQuaternion(upper.quaternion))
   hand.quaternion.copy(fore.quaternion);hand.position.copy(j.handL.position).applyQuaternion(fore.quaternion).add(fore.position)
  }
  sleeve.forEach((o,i)=>{const a=j[names[i]];o.geometry=a.geometry;o.material=a.material})
  for(const [f,o] of fingers){f.geometry=o.geometry;f.material=o.material;f.position.copy(o.position);f.quaternion.copy(o.quaternion);f.visible=o.visible}
 }
 const glare=new T.Sprite(new T.SpriteMaterial({map:radial(),color:0xffbf65,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}))
 arm.add(glare)
 const shieldFlash=mesh(latch,new T.PlaneGeometry(4.6,7.65),flat(0x69faff,{transparent:true,opacity:0,depthWrite:false}),0,-.4,.2)
 const streak=mesh(frame,new T.BoxGeometry(),flat(0xffb659,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0)
 let tip=null
 const p=v(),end=v(),mid=v(),axis=v(0,0,1)
 let last=-1,drop=0
 return function update(c,active,dt,move,armed=false){
  frame.visible=active
  if(!active)return
  arm.visible=!armed
  let m=c.me,w=c.weapon
  if(last!==w){drop=last<0?0:1;last=w}
  drop=Math.max(0,drop-dt*6.6)
  let kick=m.recoil,step=move?Math.sin(m.cycle*6.283)*m.pace:0
  const cut=cutPose(w===3?m.slash:0),slash=cut.follow
  const dual=m.role===2&&w===0
  arm.position.set((w===0?2.18:2.42)+step*.09-.55*slash,[-2.154,-2.916,-2.563,-1.56][w]-drop*2.3+(move?m.pace*.076*Math.sin(12.566*m.cycle):0)-.18*m.jet,-1.43+kick*.48)
  arm.rotation.set((w===3?-1.09:.016)+kick*.045+slash*.18,.072+step*.012+slash*.97+(w===3?.08:0),-.08+slash*.65,'YXZ')
  if(w===3){
   arm.position.set(2.43+cut.draw*.76-4.72*slash,-1.93+.86*cut.draw-.375*slash,-1.62-2.05*cut.drive)
   arm.rotation.set(-1.24+.532*cut.draw-.79*slash,-.896*cut.draw+1.02*slash,.066-.417*cut.draw+.669*slash,'YXZ')
  }
  const cannon=m.role===0&&w===1;run.visible=cannon
  if(cannon){run.geometry=actor.ordnance.slide[0].geometry;run.rotation.set(0,0,0);if(actor.kit){run.position.copy(actor.ordnance.slide[0].position);run.rotation.x=actor.ordnance.slide[0].rotation.x}else run.position.set(0,0,kick*1.1);arm.position.x+=.49;arm.position.y+=2.07;arm.position.z-=.6}
  const barrel=m.role===2&&actor.extra?.barrel
  if(barrel){
   // The rifle rises into view as it leaves the back, and its barrel folds out.
   tip??=mesh(parts[2],barrel.geometry,barrel.material,...barrel.position.toArray())
   tip.geometry=barrel.geometry;tip.position.copy(barrel.position);tip.rotation.copy(barrel.rotation)
   if(w===2){const k=1-(m.drawn??1);arm.position.y-=4.6*k*k*(3-2*k);arm.position.z+=1.4*k}
  }
  if(tip)tip.visible=!!barrel
  if(barrel&&w===0){arm.position.y+=.52;arm.position.x+=.1;arm.position.z-=1.7}
  off.visible=dual&&!armed
  if(dual){
   second.geometry=actor.j.rifle.geometry
   off.position.copy(arm.position);off.position.x*=-1
   off.rotation.set(.05+(m.leftShot?kick*.178:0),-.106,.051,'YXZ')
   arm.rotation.x=.05+(m.leftShot?0:kick*.178)
   if(m.leftShot)arm.position.z-=kick*.48
   else off.position.z-=kick*.48
  }
  const mount=dual&&m.leftShot?off:arm
  if(glare.parent!==mount)mount.add(glare)
  parts.forEach((o,i)=>o.visible=i===w&&!(armed&&w===3)&&!(barrel&&w===2&&(m.drawn??1)<.04))
  parts[w].material=actor.j[['rifle','pod','rail','blade'][w]].material;run.material=actor.ordnance.slide[0].material;if(tip)tip.material=actor.extra.barrel.material;second.material=actor.j.rifle.material;shield.material=actor.j.shield.material;parts[w].geometry=actor.j[['rifle','pod','rail','blade'][w]].geometry
  shield.geometry=actor.j.shield.geometry
  limb.visible=m.role===0;if(limb.visible&&m.guard>.025)carry()
  glare.visible=c.muzzleFlash>0&&w!==3
  streak.visible=glare.visible&&!armed&&c.muzzleFlash>.04
  if(glare.visible){
   actor.tip(glare.position,w,c.tracer)
   glare.material.opacity=clamp(c.muzzleFlash*11)
   glare.material.color.set(0xffb65e);glare.scale.setScalar((w===2?5:3.1)*Math.max(.06,c.muzzleFlash*8.7))
   if(streak.visible){
    mount.updateMatrix();p.copy(glare.position).applyMatrix4(mount.matrix)
    end.set(0,0,-Math.max(4,c.sight().distance)).sub(frame.position)
    const k=clamp((.115-c.muzzleFlash)/.075)
    if(w!==2){mid.lerpVectors(p,end,k*.65);end.lerpVectors(p,end,k*.65+.26);p.copy(mid)}
    streak.position.lerpVectors(p,end,.5);streak.quaternion.setFromUnitVectors(axis,mid.subVectors(end,p).normalize())
    let r=w===2?.19:.065;streak.scale.set(r,r,p.distanceTo(end));streak.material.color.copy(glare.material.color);streak.material.opacity=glare.material.opacity*.94
   }
  }
  latch.visible=m.guard>.025
  if(latch.visible){
   latch.position.set(mix(-6.6,-3.24,m.guard),mix(-6.4,-2.85,m.guard),-6.5+c.blocked*.92)
   latch.rotation.set(.04,.22,-.11+.08*c.blocked)
   shieldFlash.material.opacity=c.blocked*.76;shieldFlash.visible=c.blocked>0
  }
 }
}
