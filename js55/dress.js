// Building dress shared by the rebuilt fields: office fronts, flats, mills,
// ruins, parked cars and rubble. Callers pass a batch that knows its height.
import {T} from './parts.js'
import {world as offset} from './terrain.js'
const dark=0x29343b,steel=0x50606a,alum=0xaeb9b9,amber=0xffad37
const half=Math.PI/2
function local(b,o){
 const yaw=o.yaw
 return (color,x,y,z,w,h,d,k='steel',u=1,v=1,rx=0,ry=0,rz=0)=>{
  const p=offset(o,x,z)
  b.box(color,p.x,y,p.z,w,h,d,rx,yaw+ry,rz,k,u,v)
 }
}
function facade(b,o,key,color,lo,hi){
 const {x,z,w,d,yaw}=o
 const y=(lo+hi)*.5,h=hi-lo
 const pitch=key==='glazing'?21:key==='balcony'?19.6:20
 for(const s of [-1,1]){
  let p=offset(o,0,s*(d*.5+.025))
  b.plane(color,p.x,y,p.z,w,h,0,yaw+(s<0?Math.PI:0),0,key,w/pitch,h/pitch)
  p=offset(o,s*(w*.5+.025),0)
  b.plane(color,p.x,y,p.z,d,h,0,yaw+s*half,0,key,d/pitch,h/pitch)
 }
}
export function tower(b,o,n,r,far){
 const {kind,w,d,h}=o,box=local(b,o)
 const office=kind==='tower',decay=kind==='ruin',brick=kind==='mill',flat=kind==='flat'
 const key=decay?'worn':brick?'brick':flat?'balcony':'glazing'
 const tint=[0xf9f5ef,0xd7e1df,0xe0ebfa,0xf1e2ce,0xc9d3da,0xe4ded5][n%6]
 const floor=Math.min(4.4,h*.24)
 if(far){
  box(tint,0,h/2,0,w,h,d,key,w/21,h/21)
  box(steel,0,h,0,w+.37,.62,d+.37)
  if(h>39)box(0x77858c,0,h+1.6,0,w*.38,3.3,d*.33,'cement')
  return
 }
 // Recess a lit retail floor behind the irregular curtain wall.
 box(dark,0,h/2,0,w-.18,h,d-.18)
 facade(b,o,key,tint,floor,h)
 facade(b,o,brick||decay?'worn':'glazing',decay?0x72777a:0x9aafbb,0,floor)
 box(steel,0,floor,0,w+.48,.38,d+.48)
 for(const s of [-1,1]){
  for(const t of [-1,1])box(0x929792,s*(w*.5-.18),h*.5,t*(d*.5-.21),.61,h,.74,'cement',.29,h/9)
  if(flat||brick){
   // Retain small windowless firewalls and service chases on the gable ends.
   const chase=flat?Math.min(4.3,d*.25):1.25
   box(0x898884,s*(w*.5-.06),h*.5,d*.16,.46,h,chase,'cement',chase/9,h/9)
   if(!brick)box(0x515759,s*(w*.5+.17),h*.5,d*.16-chase*.4,.24,h,.21)
  }
  box(decay?0x595553:alum,0,h-.22,s*d*.5,w+.33,.57,.43)
  box(steel,s*w*.5,h-.22,0,.41,.55,d)
  const cols=Math.max(2,Math.round(w/5))
  for(let i=0;i<=cols;i++){
   const x=(i/cols-.5)*(w-.9)
   box(0xb2b2a9,x,floor*.49,s*(d*.5+.03),.44,floor,.6,'cement',.23,.61)
  }
  if(!decay){
   box(brick?dark:0x7b8587,0,floor-.23,s*(d*.5+.56),w*.93,.37,1.23)
   box(n%3===0?0xf4ad58:0xd4eeed,0,floor-.48,s*(d*.5+.68),w*.74,.084,.28,'light')
  }
  if(flat)for(let y=floor+3.92;y<h-.3;y+=3.92)box(0x918e87,0,y,d*.5*s,w*.985,.21,1.55)
  if(office){
   for(let y=floor+10.5;y<h-1;y+=10.5)box(0x5d717c,0,y,0,w+.43,.28,d+.43)
   for(let u of [-.32,.32])box(n%2?steel:alum,w*u,h*.5,s*d*.5,.35,h,.48)
  }
 }
 box(0x959693,0,h-.125,0,w-.4,.36,d-.4,'cement',w/7,d/7)
 if(decay){
  for(let j=0;j<5;j++){
   const x=(r()-.5)*w*.7,z=d*(r()-.5)*.86
   box(0x6b6863,x,h+.22,z,w*.23,.48,3.3,'gravel',1,1,.16,r()*2,r()-.5)
   box(dark,x+.5,h+.9,z,.078,2.6,.09,'steel',1,1,r()*.6,0,r()-.66)
  }
 }else{
  box(0x919c9c,w*.16,h+1.38,d*.14,w*.32,2.78,d*.3,'cement',1.4,1)
  box(steel,w*.16,h+2.8,d*.14,w*.33,.18,d*.32)
  for(let i=0;i<(w>18?3:1);i++){
   const k=(i-1)*2.65
   box(alum,-w*.254,h+.73,k,2.32,1.43,2.27,'panel')
   box(dark,-w*.254,h+1.48,k,1.75,.08,1.77,'steel',1,1,0,.28)
  }
  box(steel,0,h+.26,0,w*.58,.35,.36)
  if(h>40||brick&&n%2){
   const z=d*.19,x=w*.18,top=brick?7:11
   box(steel,x,h+top*.5,z,.28,top,.28)
   box(0xff4a28,x,h+top,z,.41,.5,.41,'light')
   if(brick)box(0x944539,x,h+3,z,1.24,6,1.24,'brick',.23,.83)
   else for(let k=0;k<3;k++)box(alum,x,h+top*.5+k*1.3,z,2-.31*k,.14,.18)
  }
 }
}
export function motor(b,q,tyre){
 const box=local(b,q),tone=[0xb6bcb7,0xdedcd2,0x365067,0x613c33,0x636f78][q.tone]
 box(tone,0,.66,0,2.01,.72,4.57)
 box(0x293b47,0,1.27,.25,1.85,.62,2.38)
 box(tone,0,1.58,.22,1.89,.13,2.23)
 for(let s of [-1,1]){
  box(0x293b47,0,1.27,-1.02,1.84,.7,.35,'steel',1,1,.79)
  box(0xd3e6eb,s*.67,.79,-2.31,.51,.16,.09)
  box(0x973627,s*.64,.87,2.32,.56,.18,.09)
  box(steel,s*.93,1.19,.35,.07,.7,.09)
  for(let k of [-1,1]){
   const pt=offset(q,s*.97,k*1.46)
   b.add(tyre,0x181e22,pt.x,.398,pt.z,.39,.25,.39,0,q.yaw,half)
  }
 }
}
