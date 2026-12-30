// Capture ring and standing light of each objective, and the moving parts of a data vault.
import {T,v,group,mesh,flat,metal,Batch,sheet,clamp} from './parts.js'
import {STAGES,lift} from './raid.js'
import {RADIUS} from './fields.js'
const TAU=Math.PI*2,half=Math.PI/2
const steel=0x526879,ice=0xe9f3fc,ink=0x263b50
export function zoneModel(root,z){
 const node=group(root,z.x,z.y,z.z)
 const mat=flat(0xffffff,{side:T.DoubleSide})
 const shell=group(node)
 mesh(shell,new T.RingGeometry(RADIUS-.77,RADIUS,72),mat,0,.22,0).rotation.x=-half
 const inner=mesh(shell,new T.RingGeometry(6.2,6.54,48),mat,0,.225,0)
 inner.rotation.x=-half
 const b=new Batch()
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=Math.sin(a),s=Math.cos(a)
  b.box(ice,x*29.8,.209,s*29.8,.41,.026,i%3===0?2.46:1,0,a,0)
  if(i%3===0){
   b.box(ink,x*31.7,.77,s*31.7,1.72,1.44,1.38,0,a,0)
   b.box(0xffefcc,x*31.7,1.58,s*31.7,1.46,.29,1.25,0,a,0,'light')
  }
 }
 b.finish(shell)
 const {g,map}=sheet(256,256)
 g.translate(128,128);g.rotate(.7854);g.fillStyle='#03121c';g.fillRect(-83,-83,166,166)
 g.strokeStyle='#ffffff';g.lineWidth=8;g.strokeRect(-79,-79,158,158)
 g.rotate(-.7854);g.font='bold 138px Arial';g.textAlign='center';g.fillStyle='white';g.fillText(z.key,0,48)
 const top=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,alphaTest:.12}))
 top.position.y=23;top.scale.setScalar(11);node.add(top)
 const beam=mesh(node,new T.CylinderGeometry(.9,1.6,46,8,1,true),flat(ice,{transparent:true,opacity:.25,depthWrite:false}),0,23,0)
 return (q,time,side,cam,off)=>{
  if(off){node.visible=false;return}
  node.visible=node.position.distanceToSquared(cam.position)<900**2
  const d=node.position.distanceTo(cam.position)
  const color=q.contested?0xff802f:q.owner===-1?0xf6f3db:q.owner===side?0x49ffea:0xff5438
  mat.color.setHex(color);beam.material.color.copy(mat.color);top.material.color.copy(mat.color)
  top.scale.setScalar(11*clamp(d/78,.32,2.4)/shrink(cam))
  top.position.y=24+Math.sin(time*2)*.44
  beam.visible=top.visible=!(cam.userData.stage&&d<70) // out of the way of the picture after a hit or at the end
  beam.material.opacity=.18+.1*Math.sin(time*3)
 }
}
// Through an enlarging sight the signs would grow with the picture; they stay about as big as they were.
const shrink=cam=>(cam.userData.lens||1)**.8
function plate(text){
 const {g,map}=sheet(256,96);g.font='bold 58px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='#03121ccc';g.fillRect(6,8,244,80);g.strokeStyle='#ffffff';g.lineWidth=5;g.strokeRect(8.5,10.5,239,75);g.fillStyle='white';g.fillText(text,128,51)
 return map
}
// Shutters, ceiling guns, the floating data and the light on the roof.
export function vaultModel(root,q){
 const names=[plate('奪取'),plate('防衛')],glow=flat(0xffffff),rail=metal(0x3b464c)
 const top=new T.Sprite(new T.SpriteMaterial({map:names[0],transparent:true,depthWrite:false,alphaTest:.1}));top.position.set(q.x,q.top+16,q.z);root.add(top)
 const beam=mesh(root,new T.CylinderGeometry(1.2,2.4,60,8,1,true),flat(ice,{transparent:true,opacity:.2,depthWrite:false}),q.x,q.top+30,q.z)
 // Roller shutters: slats on one sheet, shortened from below as they rise.
 const gates=q.gates.map(o=>{
  const node=group(root,o.x,q.y+2.9,o.z);node.rotation.y=o.yaw
  const flatways=o.w>o.d,b=new Batch();b.box(0x6d777b,0,-1.45,0,flatways?2.6:.16,2.9,flatways?.16:2.6)
  for(let n=0;n<9;n++)b.box(n%4===1?0xd99a3a:0x8c969a,0,-.17-n*.32,0,flatways?2.58:.24,.2,flatways?.24:2.58)
  b.finish(node);return node
 })
 const guns=q.posts.map(o=>{
  const node=group(root,o.x,o.y,o.z);mesh(node,new T.CylinderGeometry(.34,.42,.3,10),rail,0,.42,0)
  const head=group(node),b=new Batch()
  b.box(0x515d63,0,.02,.04,.62,.44,.66);b.box(0x2a3338,0,-.02,-.5,.13,.13,.62);b.box(0x2a3338,.2,-.02,-.42,.09,.09,.46);b.box(0x2a3338,-.2,-.02,-.42,.09,.09,.46);b.box(q.trim,0,.26,.06,.5,.06,.5);b.finish(head)
  const eye=mesh(head,new T.SphereGeometry(.1,10,8),flat(0xff3a22),0,.1,-.34)
  const laser=mesh(root,new T.CylinderGeometry(.012,.012,1,5,1,true),flat(0xff3a22,{transparent:true,opacity:.75,depthWrite:false}),0,0,0);laser.visible=false
  return {node,head,eye,laser}
 })
 const core=group(root,q.core.x,q.core.y,q.core.z),chip=group(core),block=new Batch()
 block.box(0x22384e,0,0,0,.62,.62,.62)
 for(let i=-1;i<=1;i++)for(const s of [-1,1]){block.box(0xffdf9a,i*.16,.077,s*.315,.077,.23,.02,0,0,0,'light');block.box(0xffdf9a,s*.315,-.077,i*.16,.02,.23,.077,0,0,0,'light')}
 block.finish(chip)
 const veil=mesh(chip,new T.OctahedronGeometry(1),flat(0xffcc60,{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}),0,0,0)
 // Three arcs fill as the data is read; each full arc is kept.
 const arcs=Array.from({length:STAGES},(_,n)=>{
  const at=k=>new T.RingGeometry(1.72,1.98,14,1,Math.PI/2-(n+k)*TAU/STAGES+.05,k*TAU/STAGES-.1)
  const base=mesh(core,at(1),flat(0x32464f,{side:T.DoubleSide}),0,.33,0),fill=mesh(core,at(1),flat(0xffd27a,{side:T.DoubleSide}),0,.345,0)
  base.rotation.x=fill.rotation.x=-half;return {base,fill,at,k:1}
 })
 const ring=mesh(core,new T.TorusGeometry(1.05,.03,5,32),glow,0,2.1,0);ring.rotation.x=half
 const a=v(),b=v(),line=v(),upward=v(0,1,0)
 return (z,time,side,cam,battle)=>{
  const d=Math.hypot(q.x-cam.position.x,q.z-cam.position.z),mine=q.side===side,inside=d<34&&cam.position.y<q.top,close=d<95&&cam.position.y<q.top+40
  const color=mine?z.alarm>time?0xff4a2a:0x49ffea:0xffc24a
  top.visible=beam.visible=!inside&&d<1100&&!(cam.userData.stage&&d<90);beam.material.color.setHex(color);top.material.color.setHex(color);top.material.map=names[+mine]
  beam.material.opacity=.15+.08*Math.sin(time*(mine&&z.alarm>time?9:3));const k=clamp(d/11,9,70)/shrink(cam);top.scale.set(k,k*.375,1);top.position.y=q.top+8+k*.35
  const open=lift(battle);for(const g of gates){g.visible=close&&open<.99;g.scale.y=Math.max(.01,1-open)}
  core.visible=close
  for(const [n,o] of guns.entries()){
   const g=z.guns[n];o.node.visible=close;o.laser.visible=false;if(!close)continue
   o.head.rotation.set(g.hp?g.pitch:-.75,g.yaw,0,'YXZ');o.eye.visible=g.hp>0
   if(!g.hp||!(g.lock>0)||!(g.mark>=0))continue
   const u=battle.controllers[g.mark];if(!u?.foot)continue
   a.copy(g.p);b.copy(u.pilot.p);b.y+=1.05;line.copy(b).sub(a);const L=line.length()
   o.laser.visible=true;o.laser.position.copy(a).addScaledVector(line,.5);o.laser.scale.set(1,L,1);o.laser.quaternion.setFromUnitVectors(upward,line.normalize())
  }
  if(!close)return
  const clear=!(cam.userData.stage&&cam.position.distanceTo(core.position)<11);chip.visible=ring.visible=clear
  const taking=z.loader>=0;chip.position.y=2.1+.1*Math.sin(time*2.4);chip.rotation.set(.68,time*(taking?3.4:.9),.785);veil.scale.setScalar(1-.35*z.meter)
  glow.color.setHex(z.contested?0xff802f:taking?0xffffff:0xffd27a);ring.scale.setScalar(taking?1.1+.35*Math.sin(time*7)**2:1)
  for(const [n,o] of arcs.entries()){
   const k=clamp(z.meter*STAGES-n);o.base.visible=clear;o.fill.visible=clear&&k>.02
   if(k>.02&&Math.abs(k-o.k)>.03){o.fill.geometry.dispose();o.fill.geometry=o.at(k);o.k=k}
  }
 }
}
