// What stands in the rooms of the carrier, below the officers' deck: hangar, workshop, stores, engines,
// the crew's quarters, the mess. The upper decks follow in upper.js.
import {ROOMS,LOOKS,TONE,DB,DA,shell,strip,spot,rail,sign,hang,extinguisher,vent,phone,duct,pipes,desk,seat,seed,DAY,COOL,WARM,CYAN,AMBER,RED,wallFrame} from './ship.js'
import {frame} from './yard.js'
const PI=Math.PI,H=PI/2
export const BAYS=[-32,-14,4].flatMap(z=>[-1,1].map(s=>({x:s*12.6,z,ry:s>0?H:-H,s})))
// The four machines, by role, and the bays they stand in. Two bays are free.
export const BERTH=[2,3,0,5]
const mount=(Y,name,side,fn)=>{const m=Y.m;Y.m=frame();Y.at(wallFrame(ROOMS[name],side),fn);Y.m=m} // on a wall, wherever the hand is just now
export function crateBox(Y,x,y,z,w,h,d,col,o={}){Y.at({x,y,z,ry:o.ry||0},()=>{Y.box('paint',col,0,h/2,0,w,h,d,{b:.03});for(const s of [-1,1]){Y.box('metal',0x4c5458,s*w*.34,h/2,0,.06,h+.02,d+.02,{s:0,b:.006,dull:1});}Y.box('dark',0x1d2226,0,h*.55,d/2+.012,w*.3,.05,.03,{s:0});if(o.art)Y.pic(o.art,0,h*.3,d/2+.006,Math.min(w*.5,.8),Math.min(w*.25,.4))})}
export function drum(Y,x,y,z,col=0x37648a){Y.lathe('paint',col,x,y,z,[[0,0],[.28,0],[.29,.015],[.29,.28],[.305,.29],[.305,.31],[.29,.32],[.29,.57],[.305,.58],[.305,.6],[.29,.61],[.29,.87],[.3,.885],[.28,.89],[.27,.87],[0,.87]],{seg:18,s:1})}
export function toolCart(Y,x,y,z,ry,col=0xa8301f){Y.at({x,y,z,ry},()=>{Y.box('paint',col,0,.56,0,.9,.76,.48,{b:.02});for(let i=0;i<5;i++){Y.box('paint',col,0,.27+i*.145,.245,.84,.125,.02,{s:0,b:.006});Y.box('metal',0xb4babb,0,.30+i*.145,.262,.5,.018,.018,{s:0,b:0})}Y.box('dark',0x1a1e20,0,.955,0,.92,.03,.5,{s:0});for(const a of [-.38,.38])for(const b of [-.18,.18])Y.cyl('dark',0x101214,a,.09,b,.085,.05,{seg:12,rz:H});
 Y.box('metal',0x9aa1a2,-.2,.985,.05,.3,.02,.05,{s:0,b:.004,ry:.4});Y.cyl('metal',0x9aa1a2,.18,.99,-.06,.02,.32,{seg:8,rz:H,ry:.3});Y.box('paint',0x2c5f8f,.28,1.02,.1,.14,.1,.2,{s:0,b:.02})})}
const chevron=(Y,sheetless,x,y,z,w,d)=>Y.pic('chevron',x,y,z,w,d,{rx:-H})

export function hangar(Y){
 Y.room('hangar',3,()=>{
  const L={hi:0x59666d,mid:0x6b7779,low:0x80877f,trim:TONE.y,ceil:0x3f4a50,floor:0x535a59,seam:0x101416,rib:0x4d5a61}
  const {R}=shell(Y,'hangar',{look:L,wall:{pitch:4.4,low:2.4,top:8.8,big:1},ceil:{pitch:4.6},floor:'floor'})
  // Frames of the hull: a pillar on either side and a truss across, between the bays.
  for(const z of [-41,-23,-5,13]){
   for(const s of [-1,1]){Y.box('paint',0x56646b,s*19.3,12.5,z,1.3,25,.9,{b:.05,no:'ud'});for(const k of [-1,1])Y.box('paint',0x495760,s*18.75,12.5,z+k*.5,.5,25,.16,{s:0,b:.03,no:'ud'})
    Y.box('paint',TONE.y,s*18.62,1.1,z,.06,2.2,1.02,{s:0,b:.02});Y.pic('chevron',s*18.58,1.1,z,.95,2.1,{ry:-s*H})
    for(let y=3;y<24;y+=1.2)Y.box('metal',0x39454b,s*18.62,y,z,.05,.5,.5,{s:0,b:.02})
    Y.at({x:s*17.4,y:23,z,rz:s*.75},()=>Y.box('paint',0x56646b,0,0,0,4.6,.7,.7,{s:0,b:.04}))}
   Y.box('paint',0x4d5b62,0,24.6,z,38,.5,.9,{s:0,b:.04});Y.box('paint',0x4d5b62,0,22.7,z,33,.36,.7,{s:0,b:.04});for(let x=-15;x<16;x+=3)Y.box('metal',0x46545b,x,23.6,z,.22,2.3,.3,{s:0,rz:(Math.round((x+15)/3)%2?-1:1)*.78,b:.02})
  }
  for(let z=-44;z<21;z+=6)for(const s of [-1,1])Y.box('paint',0x3f4b52,s*8,24.75,z+1.5,.3,.4,6,{s:0,b:.03})
  // High lights, in two rows
  for(const z of [-38,-28,-18,-9,0,9,18])for(const s of [-1,1]){Y.box('metal',0x59646a,s*5.2,23.9,z,3.2,.4,1.5,{s:0,b:.08});Y.light({x:s*5.2,y:23.68,z,rx:H},2.8,1.1,[.9,.97,1],62)}
  // The way out to the catapult
  Y.at({x:0,y:0,z:-46},()=>{
   for(const s of [-1,1]){Y.box('paint',0x5e6a6f,s*9.6,10.4,.9,1.6,20.8,1.8,{b:.08});Y.pic('chevron2',s*9.6,5,1.82,1.3,9.6);Y.box('metal',0x8d9698,s*7.6,18.4,1.3,.5,3.6,.5,{s:0,b:.05});
    for(const y of [13,15.4])Y.at({x:s*9.6,y,z:1.84},()=>{Y.lathe('dark',0x15191c,0,0,0,[[.42,0],[.42,.12],[.36,.13],[.34,.05]],{rx:H,seg:20});Y.lathe('lamp',y>14?0xff2a10:0x2a0a06,0,0,.05,[[0,0],[.33,0]],{rx:H,seg:20})})}
   Y.box('paint',0x5e6a6f,0,21.6,.9,20.8,1.6,1.8,{b:.08});Y.pic('launchgate',0,21.6,1.82,12,1.25)
   for(const s of [-1,1]){Y.box('paint',0x7a8180,s*4.4,10.3,.35,8.7,20.6,.5,{b:.06});for(let k=0;k<7;k++)Y.box('paint',k%2?0x697272:0x737c7b,s*4.4,1.6+k*2.9,.66,8.0,2.5,.16,{s:0,b:.06});Y.box('metal',0x99a1a2,s*.25,10.3,.7,.3,20.4,.3,{s:0,b:.04})
    Y.pic('chevron3',s*4.4,1.5,.76,7.8,2.1)}
   Y.pic('bignum',-4.4,13.2,.76,6,4.6,{});Y.pic('bigship',4.4,13.2,.76,7.4,2.6,{})
  })
  // Floor: launch rails, lanes, numbers
  for(const s of [-1,1]){Y.box('metal',0x2b3134,s*2.5,.02,-12.5,.5,.05,67,{s:0,b:.01,no:'d'});Y.box('metal',0xa4acad,s*2.5,.05,-12.5,.16,.05,67,{s:0,b:.01,no:'d'})
   Y.pic('lane',s*5.6,.006,-13,.24,64,{rx:-H});}
  Y.box('dark',0x14181a,0,.012,-12.5,.7,.02,67,{s:0,b:0,no:'d'});for(const z of [-44.6,14.5])Y.pic('chevronW',0,.012,z,15,1.2,{rx:-H})
  BAYS.forEach((q,i)=>bay(Y,q,i,BERTH.indexOf(i)))
  catwalks(Y);Y.at({x:-1.15},()=>gantryStair(Y))
  crane(Y);hangarFloor(Y)
  // Rear wall
  mount(Y,'hangar','b',()=>{sign(Y,'sg-lobby',20,3.15,1.7,.42);sign(Y,'sg-shop',32,6.0,3.2,.8);sign(Y,'notice-hangar',23.2,1.9,1.5,1.05);extinguisher(Y,16.9);extinguisher(Y,25.2);phone(Y,17.6,1.5);vent(Y,9,3.6,1.6,.9);vent(Y,12,3.6,1.6,.9)
   Y.at({y:DB},()=>{sign(Y,'sg-living',20,2.95,1.9,.42);extinguisher(Y,22.4);phone(Y,17.7,1.45)});Y.pic('rule1',20,16.2,.14,15,1.9)
   for(const x of [3.5,36.5]){Y.at({x,y:18},()=>{Y.box('dark',0x20272b,0,0,.4,2.6,1.6,.5,{s:0,b:.05});for(const a of [-.6,.6])Y.lathe('metal',0x384247,a,0,.66,[[.45,0],[.5,.04],[.44,.05],[.05,-.12],[0,-.1]],{rx:H,seg:18})})}})
  pipes(Y,[[[[-19.4,9.6,21],[-19.4,9.6,-45]],.26,0x8a4d36],[[[-19.5,10.4,21],[-19.5,10.4,-45]],.14,0x6d7c80],[[[19.4,9.6,10],[19.4,9.6,-45]],.26,0x8a4d36],[[[19.5,10.4,10],[19.5,10.4,-45]],.14,0x6d7c80]])
  // The machines keep the light off the floor under them, though they are drawn on their own.
  for(const b of BERTH){const q=BAYS[b];Y.ghost(q.x-1.6*q.s-2,.5,q.z-3.6,q.x+2.4,6.5,q.z-1);Y.ghost(q.x-2.4,.5,q.z+1,q.x+2.4,6.5,q.z+3.6);Y.ghost(q.x-2.6,6.5,q.z-3.4,q.x+2.6,16,q.z+3.4);Y.ghost(q.x-1.3,7,q.z-6,q.x+1.3,14.5,q.z-3.6);Y.ghost(q.x-1.3,7,q.z+3.6,q.x+1.3,14.5,q.z+6)}
 })
}
function bay(Y,q,i,role){
 Y.at({x:q.x,z:q.z,ry:q.ry},()=>{ // the machine looks towards -z of this frame, across the hall
  Y.box('paint',0x5a6569,0,.22,.4,10.4,.44,8.4,{b:.05,no:'d'});Y.quad('tread',0x6b7476,[-5,.445,4.4],[10,0,0],[0,0,-8]);Y.pic('chevronW',0,.24,-3.815,10,.34,{ry:PI});Y.pic('baynum'+(i+1),0,.02,-5.1,3.2,1.6,{rx:-H,ry:PI})
  // Back frame with the arms that hold the shoulders
  for(const s of [-1,1]){Y.box('paint',0x4f5d64,s*3.3,10,6.2,.7,20,.9,{b:.05});for(let y=2;y<20;y+=1.7)Y.box('metal',0x3a464c,s*3.3,y,5.72,.42,.9,.06,{s:0,b:.02});
   Y.box('paint',TONE.y,s*3.3,15.2,4.9,.8,.8,2,{s:0,b:.06});Y.box('metal',0x7b8588,s*3.3,15.2,3.7,.5,.5,1,{s:0,b:.05});Y.box('paint',0x4f5d64,s*4.6,6.8,5.4,2.2,.5,.5,{s:0,b:.04})
   if(role>=0){Y.tube('dark',0x14181a,[[s*3.3,18.5,5.8],[s*2.2,16.4,4.8],[s*1.3,14.4,3.4]],.11,{round:1.4,seg:8});Y.tube('dark',0x1b1f21,[[s*2.9,12.5,5.7],[s*2.4,9.6,4.7],[s*1.0,9.6,3.0]],.09,{round:1.4,seg:8})}else Y.tube('dark',0x14181a,[[s*3.3,18.5,5.8],[s*2.7,17.6,5.2],[s*2.6,11,5.1],[s*2.9,7.2,5.2]],.11,{round:1.2,seg:8})
   Y.at({x:s*5.6,y:.44,z:-2.2,ry:s*.5+PI,rx:0},()=>{Y.cyl('metal',0x596367,0,.6,0,.04,1.2,{seg:8});Y.box('dark',0x20262a,0,1.3,0,.9,.55,.22,{s:0});Y.light({y:1.3,z:.115,rx:-.5},.8,.45,WARM,16)})}
  for(const y of [5,11.2,19.4])Y.box('paint',0x4f5d64,0,y,6.2,7.2,.6,.7,{s:0,b:.05})
  Y.at({y:20.4,z:6.0,ry:PI},()=>{Y.box('dark',0x1a2023,0,0,0,4.4,1.3,.2,{s:0});Y.pic('bay'+(i+1),0,0,.106,4.2,1.14,{glow:true})})
  if(role<0){ // a free bay: spare parts wait in it
   const r=seed(60+i);for(let k=0;k<5;k++)crateBox(Y,-3.4+(k%3)*3.1,.44+(k>2?1.4:0),1+(k%2)*.6,2.5,1.4,1.7,[0x56644e,0x7c7f78,0x4a5d6b][k%3],{art:'crate'+(1+k%3),ry:(r()-.5)*.12+PI});drum(Y,3.6,.44,-2.2);drum(Y,4.3,.44,-2.4,0x8a6a2c);drum(Y,3.9,.44,-1.6)
   Y.at({x:-2.6,y:.44,z:-2},()=>{Y.lathe('metal',0x6f787b,0,.1,0,[[1.05,0],[1.1,.1],[.9,.7],[.62,1.2],[.55,1.35],[.5,1.3],[.8,.6],[.98,.1]],{seg:28,s:1});Y.box('metal',0x3d464a,0,.06,0,2.4,.12,2.4,{s:0})})
  }
 })
}
function catwalks(Y){
 const y=DB,plate=(x0,z0,x1,z1)=>{Y.box('paint',0x3f4b51,(x0+x1)/2,y-.2,(z0+z1)/2,x1-x0,.28,z1-z0,{s:0,b:.03,no:'u'});Y.quad('tread',0x7d8788,[x0,y,z1],[x1-x0,0,0],[0,0,-(z1-z0)]);Y.solid(x0,y-.3,z0,x1,y,z1)}
 for(const s of [-1,1]){
  const a=s*7.1,b=s*9.0,x0=Math.min(a,b),x1=Math.max(a,b);plate(x0,-42,x1,17.5)
  rail(Y,[[s*7.16,y,17.5],[s*7.16,y,-41.9],[s*8.94,y,-41.9]],1.05,{gap:2.4,col:TONE.y});let from=-41.9
  for(const z of [-32,-14,4]){rail(Y,[[s*8.94,y,from],[s*8.94,y,z-1.05]],1.05,{gap:2.4,col:TONE.y});from=z+1.05;plate(Math.min(s*9,s*9.55),z-.9,Math.max(s*9,s*9.55),z+.9);Y.pic('chevron',s*9.28,y+.004,z,1.7,.5,{rx:-H,ry:H});for(const k of [-1,1])rail(Y,[[s*8.94,y,z+k*1.05],[s*9.5,y,z+k*.93]],1.05,{gap:1,col:TONE.y,free:1});Y.solid(Math.min(s*9.5,s*9.6),y,z-1,Math.max(s*9.5,s*9.6),y+.3,z+1)}
  rail(Y,[[s*8.94,y,from],[s*8.94,y,17.5],[s*(s>0?15.45:20),y,17.5]],1.05,{gap:2.4,col:TONE.y})
  for(const z of [-41,-23,-5,13]){Y.box('paint',0x4a575e,s*8.05,5.5,z,.42,11,.42,{b:.03});Y.box('paint',TONE.y,s*8.05,.9,z,.5,1.8,.5,{s:0,b:.03});Y.box('paint',0x4a575e,s*13.6,y-.24,z,10.6,.3,.34,{s:0,b:.02})}
  for(let z=-38;z<17;z+=6)strip(Y,s*8.05,y-.34,z,1.6,'z',DAY,14)
  for(const z of [-32,-14,4])Y.at({x:s*8.94,y:y+1.05,z:z-1.7},()=>{Y.box('dark',0x1c2226,0,.16,0,.12,.36,.6,{s:0,b:.02});Y.pic('sc-bay',-s*.062,.16,0,.52,.29,{ry:-s*H,glow:true})})
 }
 plate(-20,17.5,20,22);rail(Y,[[-7.16,y,17.55],[7.16,y,17.55]],1.05,{gap:2.4,col:TONE.y})
 for(const x of [-13.6,-4.4,4.4,13.6]){Y.box('paint',0x4a575e,x,5.5,18,.42,11,.42,{b:.03});Y.box('paint',TONE.y,x,.9,18,.5,1.8,.5,{s:0,b:.03})}
 for(let x=-16;x<=16;x+=8)strip(Y,x,y-.34,20,2.2,'x',DAY,16);Y.pic('gallery',0,y-.2,17.485,9,.24,{ry:PI});Y.box('paint',0x3f4b51,0,y-.2,17.6,40,.4,.2,{s:0,b:.02})
}
function gantryStair(Y){
 const n=14,run=4/n,rise=2.8/n
 for(let f=0;f<4;f++){
  const x=f%2?18.85:17.55,dir=f%2?1:-1,z0=f%2?12.2:16.2,y0=f*2.8
  for(let i=0;i<n;i++)Y.box('tread',0x7d8788,x,y0+rise*(i+1)-.025,z0+dir*run*(i+.5),1.16,.05,run+.03,{s:1,b:.006})
  for(const s of [-1,1])Y.at({x:x+s*.61,y:y0+1.4,z:z0+dir*2,rx:-dir*Math.atan2(2.8,4)},()=>Y.box('paint',0x46545b,0,0,0,.06,.3,4.95,{s:0,b:.012}))
  const e=f===3?17.5:f%2?17.3:12.2,s=f%2?16.2:11.1;Y.box('paint',0x3f4b51,18.2,y0+2.8-.12,(e+s)/2,2.5,.2,e-s,{s:0,b:.02,no:'u'});Y.quad('tread',0x7d8788,[16.95,y0+2.8,e],[2.5,0,0],[0,0,-(e-s)]);Y.solid(16.95,y0+2.6,s,19.45,y0+2.8,e)
  const rx=f%2?19.4:17.0;rail(Y,[[rx,y0+.1,z0],[rx,y0+2.8,z0+dir*4]],1.0,{gap:1.3,col:TONE.y,free:1});Y.solid(Math.min(rx,rx)-.05,y0,12.2,rx+.05,y0+3.8,16.2)
  if(f<3){const zz=f%2?17.25:11.15;rail(Y,[[16.98,y0+2.8,f%2?16.2:12.2],[16.98,y0+2.8,zz],[19.4,y0+2.8,zz],[19.4,y0+2.8,f%2?16.2:12.2]],1.0,{gap:1.3,col:TONE.y})}
  Y.tube('metal',TONE.y,[[18.2,y0+.95,z0],[18.2,y0+3.75,z0+dir*4]],.022,{seg:7});Y.solid(18.16,y0+.3,12.3,18.24,y0+3.6,16.1)
 }
 for(const z of [11.1,17.3])for(const x of [16.95,19.45])Y.box('paint',0x46545b,x,5.6,z,.18,11.2,.18,{b:.02});Y.box('paint',TONE.y,16.98,DB+.55,16.8,.05,1.1,1,{s:0,b:.02});Y.solid(16.9,DB,16.2,17.02,DB+1.1,17.4);rail(Y,[[16.98,DB,16.2],[18.2,DB,16.2]],1.05,{gap:1.2,col:TONE.y})
}
function crane(Y){
 Y.at({y:21.4,z:-22.5},()=>{for(const s of [-1,1]){Y.box('paint',TONE.y,0,0,s*.8,34,1.0,.4,{s:0,b:.05});Y.box('paint',0x4a565c,s*17.2,0,0,1,1.3,3,{s:0,b:.06})}Y.at({x:-3.5},()=>{Y.box('paint',0xb07a18,0,-.2,0,2.6,1.3,2.4,{s:0,b:.08});Y.cyl('metal',0x59646a,0,.2,0,.55,2.2,{rz:H,seg:18});for(const s of [-.3,.3])Y.cyl('metal',0x24292c,s,-3.0,0,.035,4.6,{seg:6,open:1});Y.box('paint',TONE.y,0,-5.4,0,.9,1.0,.5,{s:0,b:.08});Y.tube('metal',0x767f82,[[0,-5.9,0],[0,-6.4,0],[.34,-6.8,0],[0,-7.15,0],[-.34,-6.85,0]],.09,{round:.4,seg:9})})})
}
function hangarFloor(Y){
 toolCart(Y,-6.6,0,-23.6,.4);toolCart(Y,6.4,0,-5.5,-1.2,0x2c5c86);toolCart(Y,-7.0,0,12.2,1.9,0xa8301f)
 for(const [x,z,ry,k] of [[-16.6,-22.6,0,0],[-17,8.9,.2,1],[14.8,-23.2,.1,2],[4.9,20.3,0,0],[6.5,20.2,.1,1],[-4.8,20.3,-.05,2]])crateBox(Y,x,0,z,1.5,1.05,1.1,[0x5b6a50,0x7f827a,0x465b6b][k],{art:'crate'+(k+1),ry});crateBox(Y,4.9,1.05,20.3,1.2,.8,1.0,0x7f827a,{art:'crate2',ry:.2})
 for(const [x,z] of [[-6.4,-41],[-5.8,-41.6],[6.2,-23],[16.4,12]])drum(Y,x,0,z,x>0?0x8a6a2c:0x37648a)
 // The tractor that draws machines to the rails
 Y.at({x:6.0,z:13.4,ry:.2},()=>{Y.box('paint',0xbd8520,0,.62,0,1.9,.62,3.6,{b:.08});Y.box('paint',0xa87318,0,1.05,-1.1,1.8,.3,1.2,{s:0,b:.08});Y.box('dark',0x1a1f22,0,1.05,.35,.6,.12,.6,{s:0,b:.04});Y.box('dark',0x1a1f22,0,1.4,.66,.6,.66,.12,{s:0,b:.04});Y.tube('metal',0x2b3134,[[0,1.1,-.45],[0,1.5,-.15]],.03);Y.lathe('dark',0x111417,0,1.52,-.14,[[.2,0],[.23,.02],[.2,.04]],{seg:18,rx:.9});for(const a of [-.95,.95])for(const b of [-1.15,1.15])Y.lathe('dark',0x101214,a,.42,b,[[0,-.16],[.3,-.16],[.42,-.12],[.42,.12],[.3,.16],[0,.16]],{rz:H,seg:18});for(const a of [-.6,.6])Y.light({x:a,y:.7,z:-1.815,ry:PI},.3,.18,DAY,20);Y.box('dark',0x1a1f22,0,.36,1.95,.5,.24,.4,{s:0});Y.pic('chevron',0,.72,1.806,1.7,.3);for(const a of [-.85,.85])Y.cyl('metal',0x353d41,a,1.55,1.2,.035,1.25,{seg:8});Y.box('paint',0xbd8520,0,2.2,1.2,1.9,.07,.8,{s:0,b:.03});Y.lathe('lamp',0xff8a1a,.7,2.24,1.2,[[.09,0],[.1,.1],[.06,.17],[0,.18]],{seg:14})})
 // A rifle on its cradle
 Y.at({x:-1.2,z:17.4,ry:H},()=>{for(const z of [-3,0,3])Y.box('paint',0x4c585e,0,.45,z,1.6,.9,.4,{b:.04});Y.box('metal',0x5b6468,0,1.35,.4,.62,.8,4.2,{b:.06});Y.box('paint',0x3f4a50,0,1.5,-2.4,.5,.5,2.2,{s:0,b:.05});Y.cyl('metal',0x495257,0,1.55,-4.6,.17,2.8,{rx:H,seg:16});Y.cyl('metal',0x2c3235,0,1.55,-6.1,.25,.7,{rx:H,seg:16});Y.box('paint',0x3f4a50,0,1.3,3.2,.5,.95,1.6,{s:0,b:.06});Y.box('metal',0x363e42,0,.95,1.1,.42,1.1,.7,{s:0,b:.05,rx:-.2});Y.box('dark',0x1f2528,0,1.95,.2,.3,.36,1.5,{s:0,b:.04});Y.lathe('lamp',0x1b4e58,0,1.95,-.56,[[0,0],[.13,0]],{rx:-H,seg:14})})
 // Hoses across the floor, a ladder on wheels, cones
 Y.tube('dark',0x17191a,[[-18.9,.1,-24],[-16,.1,-24.6],[-13.5,.1,-22.8],[-10,.1,-23.9],[-8.4,.1,-20.6]],.1,{round:1.6,seg:9});Y.tube('dark',0x7a2a1c,[[18.9,.07,-3.6],[15,.07,-4.8],[11.4,.07,-3.9],[9,.07,-6]],.07,{round:1.4,seg:8})
 Y.at({x:15.2,z:-39.5,ry:-.5},()=>{for(let i=0;i<9;i++)Y.box('tread',0xb58a2a,0,.3+i*.32,-1.2+i*.26,1,.05,.3,{b:.006});for(const s of [-.53,.53]){Y.at({x:s,y:1.6,z:-.16,rx:-.89},()=>Y.box('paint',TONE.y,0,0,0,.06,.16,3.6,{s:0}));Y.cyl('dark',0x111416,s,.14,-1.2,.14,.07,{rz:H,seg:12});Y.cyl('dark',0x111416,s,.14,1.2,.14,.07,{rz:H,seg:12});Y.box('paint',TONE.y,s,1.4,1.2,.06,2.7,.06,{s:0})}rail(Y,[[-.53,2.9,.8],[-.53,2.9,1.3],[.53,2.9,1.3],[.53,2.9,.8]],1,{free:1,col:TONE.y})})
 for(const [x,z] of [[3.6,14.8],[-3.6,14.8],[3.6,-20],[-3.4,-38]]){Y.lathe('dark',0xd4501c,x,0,z,[[.17,0],[.17,.02],[.12,.03],[.03,.5],[0,.5]],{seg:14,hard:1});Y.lathe('paint',0xe9e6da,x,.2,z,[[.089,0],[.066,.12]],{seg:14})}
}

export function lowerDeck(Y){
 Y.room('lobbyC',10,()=>{
  const {R}=shell(Y,'lobbyC');lobbyCommon(Y,R,0);bench(Y,-1.9,0,23,0,2);Y.at({x:-3.4,z:24.5,ry:H},()=>{sign(Y,'crest',0,1.75,.9,.9)})
  mount(Y,'lobbyC','f',()=>{sign(Y,'sg-hangar',3.4,2.82,1.5,.3);extinguisher(Y,6.1)});mount(Y,'lobbyC','b',()=>{sign(Y,'sg-engine',3.4,2.78,1.7,.28);extinguisher(Y,.6)})
 })
 Y.room('corrC',10,()=>{const {R}=shell(Y,'corrC',{wall:{pitch:1.4,ribs:2}});for(const z of [31.4,35.6])strip(Y,0,R.h,z,1.8,'z',DAY,9,{cage:1});pipes(Y,[[[[-1.12,2.5,29.5],[-1.12,2.5,37.9]],.07,0x8a4d36],[[[-.92,2.6,29.5],[-.92,2.6,37.9]],.045,0x8d9698],[[[1.1,2.52,29.5],[1.1,2.52,37.9]],.06,0x4d7d86]])
  mount(Y,'corrC','l',()=>{handrail(Y,.4,8.2);sign(Y,'rule2',5.7,1.75,.9,.6)});mount(Y,'corrC','r',()=>{sign(Y,'sg-store',4.1,2.59,1.1,.24);extinguisher(Y,6.4)});hang(Y,'sg-engine',0,2.36,36.9,1.5,.25)})
 shop(Y);store(Y);engine(Y)
}
export function handrail(Y,a,b,y=.92){Y.tube('metal',0xb9bfbf,[[a,y,.03],[a,y,.09],[b,y,.09],[b,y,.03]],.019,{round:.05,seg:8});for(let x=a+.9;x<b-.4;x+=1.2)Y.box('metal',0x858d8f,x,y-.02,.05,.03,.05,.09,{s:0,b:.005})}
export function bench(Y,x,y,z,ry,w,col=0x3d4a52){Y.at({x,y,z,ry},()=>{Y.box('cloth',col,0,.42,0,w,.09,.42,{b:.03});for(const s of [-1,1])Y.box('metal',0x747d80,s*(w/2-.2),.19,0,.05,.38,.36,{s:0,b:.01});Y.solid(-w/2,0,-.21,w/2,.46,.21)})}
export function lobbyCommon(Y,R,deck){
 Y.at({x:0,y:R.y},()=>{strip(Y,-1.5,R.h,(R.z0+R.z1)/2,3,'z',DAY,9);strip(Y,1.5,R.h,(R.z0+R.z1)/2,3,'z',DAY,9)})
 Y.at(wallFrame(R,'r'),()=>{sign(Y,'lift',1.35,1.65,.42,.6);Y.box('dark',0x14181b,3.2,2.5,.03,.9,.26,.05,{s:0});Y.pic('liftsign'+deck,3.2,2.5,.057,.84,.21,{glow:true});sign(Y,'floors',4.75,1.6,.62,.93)})
 Y.pic('deckno'+deck,1.9,R.y+.005,25.6,2,1,{rx:-H,ry:H})
}
function shelf(Y,x,y,z,w,h,d,rows,col=0x59666c){Y.at({x,y,z},()=>{for(const a of [-1,1])for(const b of [-1,1])Y.box('metal',col,a*(w/2-.03),h/2,b*(d/2-.03),.05,h,.05,{s:0,b:.006});for(let i=0;i<rows;i++)Y.box('metal',col,0,.12+i*(h-.2)/(rows-1),0,w,.04,d,{s:0,b:.006});Y.solid(-w/2,0,-d/2,w/2,h,d/2)})}
export function boxes(Y,r,x0,x1,y,z,d,h,pal,arts=null){let x=x0;while(x<x1-.15){const w=Math.min(x1-x,.25+r()*.45),e=h*(.55+r()*.42),c=pal[Math.floor(r()*pal.length)];Y.box(r()<.3?'paint':'card',c,x+w/2,y+e/2,z+(r()-.5)*.05,w-.03,e,d*(.8+r()*.15),{s:0,b:.01});if(arts&&w>.3)Y.pic(arts[Math.floor(r()*arts.length)],x+w/2,y+e*.5,z+d/2-.0,Math.min(w*.7,.34),Math.min(w*.35,.17));x+=w}}
function shop(Y){Y.room('shop',7,()=>{
 const {R}=shell(Y,'shop',{wall:{pitch:2,low:1.2,top:3.4,ribs:2},look:{hi:0x7d8788,mid:0x99a09d,low:0x55626a,trim:TONE.y,ceil:0x4c565b,floor:0x6a7070},ceil:{pitch:2.4},floor:'floor'}),r=seed(5)
 for(const x of [-17,-12,-7])for(const z of [26,34])strip(Y,x,5.7,z,3,'z',DAY,20,{w:.4});for(const z of [24.6,30,35.6])Y.box('paint',0x46535a,-11.9,6.1,z,16.2,.4,.3,{s:0,b:.03})
 // Along the aft wall: benches with vices and lamps, tools on the wall
 for(let i=0;i<3;i++)Y.at({x:-17.4+i*4.6,z:37.55},()=>{Y.box('wood',0x8b6b46,0,.9,-.05,3.6,.08,.8,{b:.012});for(const s of [-1,1])Y.box('paint',0x4d5b62,s*1.5,.43,-.05,.5,.86,.7,{b:.02});Y.solid(-1.8,0,-.45,1.8,.94,.35);Y.at({x:-1,y:.94,z:-.2},()=>{Y.box('paint',0x2f5d7e,0,.1,0,.2,.2,.3,{s:0});Y.box('metal',0x8d9698,0,.2,-.1,.24,.12,.08,{s:0});Y.box('metal',0x8d9698,0,.2,.06,.24,.12,.08,{s:0});Y.cyl('metal',0xb5bbbc,0,.14,-.28,.014,.26,{rz:H,seg:6})})
  for(let k=0;k<6;k++){const x=.0+k*.24,c=[0xa8301f,0x9aa1a2,0x2c5c86][k%3];Y.box(k%3===1?'metal':'paint',c,x,1.0+r()*.05,-.1+r()*.2,.07+r()*.1,.05+r()*.1,.12+r()*.16,{s:0,ry:r()*2,b:.008})}
  Y.pic('toolwall',0,1.95,.34,3.2,1.3,{ry:PI});strip(Y,0,2.95,.0,2.4,'x',WARM,12)})
 // The forearm of a machine on trestles
 Y.at({x:-12.6,z:29.6,ry:.12},()=>{for(const x of [-2,1.4]){Y.box('paint',TONE.y,x,.55,0,.3,1.1,1.7,{b:.03})}Y.box('paint',0x39495c,-1.4,1.85,0,2.6,1.35,1.4,{b:.12});Y.box('paint',0xd4d2c6,-.7,2.1,0,2.2,1.1,1.62,{s:0,b:.1});Y.box('metal',0x4d575b,.7,1.8,0,1.4,.85,.9,{s:0,b:.08});Y.cyl('metal',0x343c40,1.55,1.8,0,.5,1.1,{rx:H,seg:20});Y.box('paint',0x2c343a,2.4,1.85,0,1.2,.75,1.15,{b:.1});for(let k=0;k<4;k++){const z=-.45+k*.3;Y.box('metal',0x5b666a,3.15,2.0-.02*k,z,.55,.26,.25,{s:0,b:.04,rz:-.3});Y.box('metal',0x4a5458,3.55,1.75,z,.42,.24,.23,{s:0,b:.04,rz:-1});Y.box('metal',0x3a4347,3.6,1.42,z,.36,.2,.21,{s:0,b:.04,rz:-1.9})}Y.box('metal',0x5b666a,2.6,1.4,-.62,.7,.24,.24,{s:0,b:.04,rz:-.5});for(const [y,z] of [[2.2,-.5],[1.6,.3],[2.0,.5]])Y.tube('dark',0x131719,[[-2.6,y,z],[-3.2,y-.2,z*1.3],[-3.5,.6,z*1.8],[-3.4,.05,z*2.2]],.06,{round:.5,seg:8});Y.solid(-2.8,0,-.85,3,2.6,.85);Y.pic('caution',-.7,2.1,.815,1.2,.4)})
 toolCart(Y,-9,0,28,.3);toolCart(Y,-15.4,0,27.7,-.5,0x2c5c86)
 // A nozzle hanging from the hoist, a pillar drill, plates of armour, gas bottles
 Y.at({x:-7.2,z:31.6},()=>{Y.box('paint',TONE.y,0,5.5,0,.7,.7,1,{s:0,b:.05});Y.cyl('metal',0x2a3033,0,4.3,0,.02,1.8,{seg:6,open:1});Y.tube('metal',0x7b8588,[[0,3.5,0],[0,3.3,0],[.13,3.15,0],[0,3.02,0]],.035,{round:.12});for(let k=0;k<3;k++){const a=k*2.09;Y.tube('metal',0x3a4347,[[0,3.1,0],[Math.cos(a)*.6,2.3,Math.sin(a)*.6]],.015)}Y.lathe('metal',0x737d80,0,1.0,0,[[.92,0],[.98,.06],[.86,.5],[.66,.95],[.62,1.3],[.5,1.32],[.54,.9],[.78,.4],[.9,.02]],{seg:30,s:1})})
 Y.at({x:-19.2,z:33.5},()=>{Y.box('paint',0x4d6a5a,0,.5,0,.8,1,.8,{b:.03});Y.cyl('metal',0x9aa2a3,0,1.4,-.1,.07,1.4,{seg:14});Y.box('paint',0x4d6a5a,.15,2.05,0,.5,.45,.5,{b:.04});Y.cyl('metal',0xc4c9c8,.28,1.7,0,.03,.4,{seg:10});Y.box('metal',0x8d9698,.25,1.25,0,.5,.06,.5,{s:0})})
 for(let k=0;k<4;k++)Y.box('paint',[0xd4d2c6,0x39495c,0x7a2a1e,0xd4d2c6][k],-19.4+k*.16,1.2,29.6,.1,2.1,1.7,{b:.04,rz:-.1,s:k===0});for(let k=0;k<4;k++)Y.lathe('paint',[0x2f6d52,0x2f6d52,0x5c6468,0xa3472a][k],-19.45,0,25.2+k*.36,[[0,0],[.14,0],[.15,.03],[.15,1.2],[.09,1.36],[.04,1.4],[.04,1.5],[0,1.5]],{seg:14,s:1})
 shelf(Y,-9.8,0,23,4,2.4,.7,4);for(let i=0;i<4;i++)boxes(Y,r,-11.7,-7.9,.14+i*2.2/3,23,.6,.5,[0x7f827a,0x9a7b52,0x46586a,0xa8301f,0xb39a5c])
 Y.at(wallFrame(R,'r'),()=>{extinguisher(Y,1.2);sign(Y,'rule1s',.98,2.6,1.7,.5);phone(Y,5,1.45)});mount(Y,'shop','l',()=>{sign(Y,'notice-shop',8.1,2.3,1.6,1.1);vent(Y,3,4.4,1.6,.9);vent(Y,12,4.4,1.6,.9)})
 pipes(Y,[[[[-19.7,5,22.6],[-19.7,5,37.6]],.12,0x8a4d36],[[[-19.6,4.7,22.6],[-19.6,4.7,37.6]],.07,0x4d7d86]])
})}
function store(Y){Y.room('store',10,()=>{
 const {R}=shell(Y,'store',{wall:{pitch:1.9}}),r=seed(8),pal=[0x9a7b52,0x8c7048,0xa58a5e,0x586b52,0x7f827a,0x46586a];for(const x of [4.6,9.8])for(const z of [32,35.6])strip(Y,x,R.h,z,1.8,'x',DAY,11)
 for(const z of [30.1,37.3])for(const x of [4.9,8.1,11.2]){shelf(Y,x,0,z,2.9,2.8,.9,4);for(let i=0;i<4;i++)Y.at({y:0},()=>{const back=z>33;Y.at({x,y:.14+i*2.6/3,z,ry:back?PI:0},()=>boxes(Y,r,-1.36,1.36,0,0,.74,.68,pal,['label1','label2','label3']))})}
 for(const x of [4.4,7.4,10.6]){Y.at({x,z:33.7},()=>{Y.box('wood',0x93754c,0,.07,0,1.5,.12,1.2,{b:.01});for(let i=0;i<2;i++)for(let k=0;k<(x>9?1:2);k++)Y.box('card',pal[Math.floor(r()*4)],-.36+i*.72,.42+k*.56,0,.7,.54,1.1,{b:.012,s:0});Y.solid(-.75,0,-.6,.75,x>9?.7:1.25,.6);for(const s of [-1,1])Y.pic('label'+(1+(s>0)),.0,.45,s*.556,.5,.25,{ry:s>0?0:PI});if(x<7)Y.pic('ricebag',0,1.262,0,.9,.6,{rx:-H})})}
 Y.at({x:2.3,z:36.9,ry:.6},()=>{Y.box('paint',0x2c5c86,0,.12,.1,.5,.04,.5,{s:0});for(const s of [-.2,.2])Y.tube('paint',0x2c5c86,[[s,.12,-.12],[s,1.25,-.2],[s*.6,1.3,-.34]],.018);Y.cyl('dark',0x111416,-.26,.12,-.14,.12,.06,{rz:H,seg:14});Y.cyl('dark',0x111416,.26,.12,-.14,.12,.06,{rz:H,seg:14})})
 mount(Y,'store','r',()=>{sign(Y,'stock',4.3,1.75,1.5,1.05);extinguisher(Y,6.6);vent(Y,2,2.9,.9,.4)})
})}
function engine(Y){Y.room('engine',6,()=>{
 const L={hi:0x4b575c,mid:0x68736f,low:0x3d484d,trim:TONE.r,ceil:0x313a3e,floor:0x565e5e},BLUE=[.3,.75,1]
 const {R}=shell(Y,'engine',{look:L,wall:{pitch:2.6,low:1.2,top:3.6,ribs:2},ceil:{pitch:2.6},floor:'tread'})
 // The reactor stands upright in the middle, ringed by light
 Y.at({z:49},()=>{
  Y.lathe('paint',0x515e64,0,0,0,[[3.6,0],[3.6,.35],[3.2,.5],[3.0,.55],[3.0,.95],[2.5,1.15]],{seg:36,s:1});Y.lathe('metal',0x788387,0,1.15,0,[[2.5,0],[2.2,.25],[2.2,1.1],[2.35,1.2]],{seg:36,s:1});Y.lathe('dim',0x3fb4ff,0,2.38,0,[[2.15,0],[2.15,.5]],{seg:36});Y.lathe('paint',0x39454b,0,2.9,0,[[2.35,0],[2.45,.1],[2.45,1.5],[2.35,1.6]],{seg:36,s:1});Y.lathe('dim',0x3fb4ff,0,4.52,0,[[2.15,0],[2.15,.5]],{seg:36});for(const y of [2.63,4.77])for(let k=0;k<24;k++)Y.at({y,ry:k/24*PI*2},()=>Y.box('metal',0x39454b,0,0,2.2,.07,.5,.08,{s:0,b:.01}));Y.lathe('metal',0x788387,0,5.04,0,[[2.35,0],[2.2,.1],[2.2,1.0],[1.6,1.7],[1.5,2.4],[1.5,4.9]],{seg:36})
  for(let k=0;k<12;k++){const a=k/12*PI*2;Y.at({ry:a},()=>{Y.box('paint',k%3?0x47545a:0x8f3a28,0,3.0,2.45,.34,4.2,.3,{s:0,b:.03});Y.box('metal',0x8d9698,0,.75,3.05,.5,.36,.2,{s:0});if(k%3===0)Y.tube('metal',k%2?0x8a4d36:0x6d7c80,[[0,6.6,2],[0,7.8,3.4],[0,9.8,3.4]],.2,{round:.8,seg:12})})}
  for(const y of [2.63,4.77])for(let k=0;k<8;k++){const a=k/8*PI*2;Y.at({y,ry:a},()=>Y.light({z:2.75},1.6,.45,BLUE,9,{hidden:true}))}
  rail(Y,Array.from({length:17},(_,k)=>{const a=(k/16*1.72+.14+.5)*PI;return [Math.cos(a)*4.5,0,Math.sin(a)*4.5]}),1.05,{col:TONE.y});for(let k=0;k<4;k++)Y.pic('radiate',Math.cos(k*H+.78)*4.56,.62,Math.sin(k*H+.78)*4.56,.7,.7,{ry:-(k*H+.78)+H})
 })
 // Turbines on either side, lying fore and aft
 for(const s of [-1,1])Y.at({x:s*9.3,y:1.75,z:50},()=>{Y.lathe('metal',0x7d878a,0,0,0,[[0,-7.2],[.7,-7.2],[1.0,-6.6],[1.3,-6.4],[1.3,-3.2],[1.5,-3.0],[1.5,1.6],[1.25,1.9],[1.25,5.6],[.9,6.4],[.5,6.6],[0,6.6]],{seg:28,rx:H});for(const z of [-5.6,-4,-2.6,-1,.6,2.6,4.4])Y.lathe('paint',z===-1?TONE.r:0x46535a,0,0,z,[[1.3,-.09],[1.62,-.09],[1.62,.09],[1.3,.09]],{seg:28,rx:H});for(const z of [-5,-1,3])Y.box('paint',0x3b474d,0,-1.1,z,2.4,1.3,.8,{b:.05});Y.solid(-1.6,-1.75,-7.2,1.6,1.7,6.6);Y.pic('caution',-s*1.31,.2,-4.8,1.2,.4,{ry:-s*H});Y.box('dark',0x1d2428,-s*1.55,-.1,1.1,.12,.5,.8,{s:0});Y.pic('sc-gauge',-s*1.615,-.1,1.1,.72,.42,{ry:-s*H,glow:true})})
 // Watch station by the door
 Y.at({x:-4.6,z:40.6,ry:PI},()=>{desk(Y,2.8,['sc-power','sc-core','sc-flow'],{rgb:[.5,.9,1]})});Y.at({x:-4.6,z:39.35,ry:PI},()=>seat(Y));Y.at({x:4.8,z:40.5,ry:PI},()=>desk(Y,1.9,['sc-gauge','sc-power'],{k:1}));Y.at({x:4.8,z:39.25,ry:PI},()=>seat(Y))
 for(const x of [-9.8,-8.5,8.5,9.8])Y.at({x,z:38.9},()=>{Y.box('paint',0x4d5a60,0,1.1,0,1.15,2.2,.7,{b:.03});Y.box('dark',0x171c1f,0,1.55,.355,.8,.5,.02,{s:0});for(let i=0;i<8;i++)Y.quad('dim',[0x3affb0,0xffb02a,0x3affb0,0xff3a22][(i*7+x*10|0)%4],[-.33+(i%4)*.18,1.44+(i/4|0)*.2,.367],[.07,0,0],[0,.05,0],{dull:true});Y.box('metal',0x99a1a2,.42,.9,.37,.03,.3,.03,{s:0})})
 const p=[];for(const s of [-1,1]){p.push([[[s*12.5,3.6,39],[s*12.5,3.6,61.4]],.28,0x8a4d36],[[[s*12.6,4.3,39],[s*12.6,4.3,61.4]],.16,0x4d7d86],[[[s*12.6,5,39],[s*12.6,5,61.4]],.2,0x838c8e],[[[s*9.3,3,46.5],[s*9.3,5.6,46.5],[s*2.2,5.6,48.2]],.34,0x6d7c80],[[[s*9.3,3,53.5],[s*9.3,7.4,53.5],[s*12.4,7.4,53.5]],.4,0x9b9a90],[[[s*6.6,9,39],[s*6.6,9,61.4]],.45,0x59666b],[[[s*4.6,8.8,39],[s*4.6,8.8,45],[s*4.6,6.4,46.2],[s*2,6.4,48]],.18,TONE.r])}pipes(Y,p)
 for(const z of [42.5,49.5,56.5])for(const s of [-1,1])strip(Y,s*6.2,8.2,z,2.4,'x',[.95,.98,1],26,{w:.36});for(const s of [-1,1])strip(Y,s*5,3.2,38.75,1.4,'x',WARM,14)
 Y.at({z:60.6},()=>{for(let k=-2;k<3;k++){Y.lathe('metal',0x6d777a,k*3.2,2.4,0,[[1.35,0],[1.4,.2],[1.15,.35],[1.1,1.3]],{rx:H,seg:26});Y.lathe('dark',0x171c1f,k*3.2,2.4,-.04,[[0,0],[1.3,0]],{rx:-H,seg:26});for(let i=0;i<8;i++)Y.at({x:k*3.2,y:2.4,z:-.06,rz:i*PI/4},()=>Y.box('metal',0x59646a,.6,0,0,1.1,.16,.05,{s:0,b:.01,rx:.5}))}Y.solid(-8.2,0,-.3,8.2,4,1.4)})
 mount(Y,'engine','f',()=>{sign(Y,'rule3',15.8,2.0,1.1,.75);extinguisher(Y,11.5);extinguisher(Y,14.9);phone(Y,15,1.45)});mount(Y,'engine','b',()=>Y.pic('enginewall',13,6.2,.09,9,2.2))
 toolCart(Y,6.4,0,58.5,2.4);drum(Y,-6.6,0,59);drum(Y,-7.3,0,58.8,0x8a6a2c)
})}

// ---- the crew's deck --------------------------------------------------------------------------------
export function lockers(Y,n,o={}){const w=o.w||.42,c=o.col??0x8b979b;for(let i=0;i<n;i++)Y.at({x:(i-(n-1)/2)*w},()=>{Y.box('paint',c,0,1.0,-.02,w-.008,1.9,.5,{s:0,b:.008});Y.box('paint',c,0,1.0,.236,w-.05,1.8,.02,{s:0,b:.007});for(let k=0;k<4;k++)Y.box('dark',0x1b2023,0,1.66+k*.035,.248,w*.5,.012,.006,{s:0,b:0,no:'lrudf'});Y.box('metal',0xc3c8c7,w*.33,1.05,.255,.025,.12,.02,{s:0,b:.004});Y.pic(o.art?o.art(i):'locker'+(1+i%6),-.02,1.46,.2475,w*.56,.075)});Y.box('dark',0x23292c,0,.025,-.02,n*w,.05,.44,{s:0,b:0});Y.solid(-n*w/2,0,-.28,n*w/2,1.96,.26)}
function mug(Y,x,y,z,c=0xe6e2d6){Y.lathe('gloss',c,x,y,z,[[.0,.004],[.036,.004],[.04,.0],[.041,.09],[.036,.09],[.034,.07]],{seg:14});Y.lathe('gloss',0x2a170c,x,y+.07,z,[[0,0],[.034,0]],{seg:12});Y.tube('gloss',c,[[x+.04,y+.075,z],[x+.068,y+.07,z],[x+.066,y+.03,z],[x+.04,y+.02,z]],.006,{round:.02,seg:6})}
export {mug}
export function plant(Y,x,y,z,h=1,r=seed(3)){Y.lathe('paint',0xc9c5b8,x,y,z,[[0,0],[.13,0],[.17,.02],[.2,.34],[.185,.35],[.17,.3],[0,.3]],{seg:18});Y.solid(x-.17,y,z-.17,x+.17,y+.5,z+.17);Y.lathe('dark',0x2a1f16,x,y+.3,z,[[0,0],[.17,0]],{seg:14});for(let i=0;i<15;i++){const a=i*2.4,l=h*(.5+r()*.5),t=.25+r()*.75,c=[0x3d6b38,0x4c7f42,0x2f5a34][i%3],p0=[x,y+.3,z],p1=[x+Math.cos(a)*t*l*.25,y+.3+l*.65,z+Math.sin(a)*t*l*.25],p2=[x+Math.cos(a)*t*l*.62,y+.3+l*(.95-t*.35),z+Math.sin(a)*t*l*.62];leaf(Y,p0,p1,p2,.05+.04*r(),c)}}
function leaf(Y,a,b,c,w,col){const n=6,P=[];for(let i=0;i<=n;i++){const t=i/n;P.push([0,1,2].map(k=>(1-t)*(1-t)*a[k]+2*t*(1-t)*b[k]+t*t*c[k]))}const dx=c[0]-a[0],dz=c[2]-a[2],l=Math.hypot(dx,dz)||1,s=[-dz/l,0,dx/l];for(let i=0;i<n;i++){const wa=w*Math.sin(Math.PI*Math.min(1,.12+i/n*.88)),wb=i===n-1?0:w*Math.sin(Math.PI*Math.min(1,.12+(i+1)/n*.88));const p=P[i],q=P[i+1],e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]];for(const f of [1,-1]){const A=[p[0]-s[0]*wa*f,p[1],p[2]-s[2]*wa*f];Y.quad('leaf',col,A,[s[0]*wa*2*f,0,s[2]*wa*2*f],e,{dull:true})}}}
export function livingDeck(Y){
 Y.room('lobbyB',10,()=>{const {R}=shell(Y,'lobbyB');lobbyCommon(Y,R,1);Y.at({y:DB},()=>{plant(Y,-2.9,0,22.95,1.1);plant(Y,2.9,0,28.4,1.1,seed(4))});mount(Y,'lobbyB','f',()=>{sign(Y,'sg-hangar',3.4,2.68,1.5,.3);sign(Y,'rule1s',1.3,1.8,1.3,.38);sign(Y,'poster1',5.6,1.65,.75,1.05)});mount(Y,'lobbyB','l',()=>{sign(Y,'sg-stair',1.3,2.56,.9,.22);sign(Y,'map1',4.1,1.6,1.5,1.05)});hang(Y,'sg-ways',0,DB+2.52,28.2,2.6,.32)})
 Y.room('stair',9,()=>stairs(Y));
 Y.room('cross',10,()=>{
  const {R}=shell(Y,'cross',{wall:{pitch:1.6,ribs:3}});for(let x=-17.5;x<=17.5;x+=5)strip(Y,x,DB+R.h,30.5,2,'x',DAY,9)
  pipes(Y,[[[[-19.8,DB+2.59,29.95],[-2.2,DB+2.59,29.95]],.055,0x8a4d36],[[[2.2,DB+2.59,29.95],[19.8,DB+2.59,29.95]],.055,0x8a4d36],[[[-19.8,DB+2.62,30.1],[19.8,DB+2.62,30.1]],.035,0x9aa2a3]]);Y.at({y:DB+2.56},()=>duct(Y,[[-19.6,0,31.35],[19.6,0,31.35]],.42,.22))
  mount(Y,'cross','f',()=>{sign(Y,'sg-control',8,2.57,1.4,.24);sign(Y,'sg-ready',30,2.57,1.5,.24);handrail(Y,9.4,16.6);handrail(Y,23.4,28.6);handrail(Y,31.4,38.6);extinguisher(Y,5.6);sign(Y,'poster2',12.5,1.62,.72,1.0);sign(Y,'poster3',26.2,1.62,.72,1.0);phone(Y,33.4,1.45)})
  mount(Y,'cross','b',()=>{handrail(Y,1.5,17.6);handrail(Y,22.4,38.4);sign(Y,'notice1',7.5,1.65,1.8,1.0);sign(Y,'notice2',32.4,1.65,1.8,1.0);extinguisher(Y,18.4);sign(Y,'poster4',14,1.62,.72,1.0)})
  for(const s of [-1,1])Y.at({x:s*19.62,y:DB,z:30.5,ry:-s*H},()=>{bench(Y,0,0,0,0,1.9,0x4b6a72)});hang(Y,'sg-port',-4.4,DB+2.3,30.5,1.8,.26,{ry:H,back:'sg-port'});hang(Y,'sg-star',4.4,DB+2.3,30.5,1.8,.26,{ry:H})
 })
 Y.room('corrB',10,()=>{
  const {R}=shell(Y,'corrB',{wall:{pitch:1.45,ribs:2}});for(let z=34.2;z<61;z+=4.2)strip(Y,0,DB+R.h,z,1.9,'z',DAY,9);Y.at({y:DB},()=>{pipes(Y,[[[[-1.14,2.52,32.2],[-1.14,2.52,60.8]],.06,0x8a4d36],[[[-.98,2.58,32.2],[-.98,2.58,60.8]],.035,0x9aa2a3],[[[1.14,2.52,32.2],[1.14,2.52,60.8]],.05,0x4d7d86]])
   hang(Y,'sg-mess',-.55,2.34,35,.96,.22);hang(Y,'sg-wash',-.55,2.34,57.2,.96,.22);hang(Y,'sg-med',.55,2.34,52.8,.96,.22)})
  mount(Y,'corrB','l',()=>{handrail(Y,4.2,22.6);sign(Y,'menu-s',21,1.7,.7,.98);sign(Y,'poster5',17.2,1.62,.72,1.0);sign(Y,'notice1',11.55,1.65,1.8,1.0);extinguisher(Y,13.6);sign(Y,'poster6',8.6,1.62,.72,1)})
  mount(Y,'corrB','r',()=>{for(const [i,z] of [[1,34.2],[2,38.6],[3,43],[4,47.4]])sign(Y,'nm-crew'+i,z-32.1+1.05,1.55,.3,.38);for(const [a,b] of [[3.2,5.7],[7.6,10],[12,14.4],[16.4,20.6],[23.4,28.4]])handrail(Y,a,b);sign(Y,'sg-crew',5.75,2.42,1.3,.24);extinguisher(Y,25.4);sign(Y,'poster1',17.4,1.62,.72,1.0)})
  mount(Y,'corrB','b',()=>{Y.box('paint',TONE.r,1.3,1.1,.05,1.1,2.1,.1,{s:0,b:.03});Y.lathe('metal',0xb9bfbf,1.3,1.1,.16,[[.26,-.02],[.28,0],[.26,.02],[.24,0]],{rx:H,seg:24});Y.box('metal',0x8d9698,1.3,1.1,.12,.5,.03,.03,{s:0});Y.box('metal',0x8d9698,1.3,1.1,.12,.03,.5,.03,{s:0});Y.pic('sg-emer',1.3,1.86,.102,.8,.2)})
 })
 ready(Y);control(Y);mess(Y);wash(Y);for(let i=1;i<5;i++)cabin(Y,i);med(Y)
}
function stairs(Y){
 const {R}=shell(Y,'stair',{wall:{pitch:1.6}}),n=11,run=2.6/n
 for(const [x,z0,dir,y0] of [[-4.62,26.3,-1,DB],[-6.38,23.7,1,DB+2.2]]){for(let i=0;i<n;i++){Y.box('tread',0x8a9394,x,y0+.2*(i+1)-.03,z0+dir*run*(i+.5),1.5,.06,run+.03,{s:1,b:.006});Y.quad('dim',0xffc25a,[x-.7,y0+.2*(i+1)-.045,z0+dir*run*i-dir*.004].map((e,k)=>k===0&&dir>0?x+.7:e),[dir>0?-1.4:1.4,0,0].map(e=>-e*(dir>0?-1:-1)),[0,.012,0],{dull:true})}
  for(const s of [-1,1])Y.at({x:x+s*.78,y:y0+1.1,z:z0+dir*1.3,rx:-dir*Math.atan2(2.2,2.6)},()=>Y.box('paint',0x5a6a70,0,0,0,.05,.32,3.5,{s:0,b:.012}));rail(Y,[[x+(x>-5.5?-.8:.8),y0+.1,z0],[x+(x>-5.5?-.8:.8),y0+2.2,z0+dir*2.6]],.95,{free:1,gap:1.3})}
 const slab=(y,z0,z1)=>{Y.box('paint',0x5a6a70,-5.5,y-.12,(z0+z1)/2,3.4,.22,z1-z0,{s:0,b:.02,no:'u'});Y.quad('deck',0x6d7678,[-7.2,y,z1],[3.4,0,0],[0,0,-(z1-z0)]);Y.solid(-7.2,y-.24,z0,-3.8,y,z1)}
 slab(DB+2.2,22.4,23.7);slab(DA,26.3,28.9);Y.solid(-5.54,DB,23.7,-5.46,DB+3.1,26.3);Y.solid(-5.54,DB+2.2,23.7,-5.46,DB+5.3,26.3);rail(Y,[[-5.6,DA,26.33],[-3.86,DA,26.33]],1.05)
 Y.at({},()=>{strip(Y,-5.5,DB+R.h,25,2.4,'z',DAY,12);strip(Y,-5.5,DA-.24,27.6,1.4,'x',DAY,10)});mount(Y,'stair','l',()=>{sign(Y,'st-b',1.3,1.7,.9,.45);sign(Y,'st-a',1.3,6.1,.9,.45);sign(Y,'poster3',4.2,4.6,.8,1.1)});mount(Y,'stair','f',()=>vent(Y,1.7,5.6,1,.4))
}
function ready(Y){Y.room('ready',10,()=>{
 const {R}=shell(Y,'ready',{ceil:{pitch:1.6}});Y.at({y:DB},()=>{
  for(const x of [9,13.3,17.6])strip(Y,x,R.h,25.8,2.6,'x',DAY,10)
  Y.at({x:15.6,z:28.6,ry:PI},()=>lockers(Y,17,{col:0x7c8a90,w:.45}));for(const x of [13.4,17.2])bench(Y,x,0,26.7,0,2.6,0x8a3325)
  // Helmets on their pegs beside the window
  Y.at({x:19.72,z:25.6,ry:-H},()=>{Y.box('paint',0x5a676d,0,1.35,0,5,.06,.42,{s:0});Y.box('paint',0x5a676d,0,1.85,-.1,5,.06,.3,{s:0});for(let i=0;i<6;i++){const x=-2+i*.8;helmet(Y,x,1.38,.02,[0xd8d5c8,0x33475c,0xa8301f,0xd8d5c8,0x4f5b48,0xd8d5c8][i]);Y.pic('locker'+(1+i),x,1.29,.205,.3,.07)}Y.box('paint',0x5a676d,0,.55,0,5,.06,.42,{s:0});for(let i=0;i<9;i++)Y.box('cloth',[0x33424c,0x5b2a20,0x4a5344][i%3],-2.2+i*.55,.68,0,.4,.2,.34,{s:0,b:.06});Y.solid(-2.5,0,-.25,2.5,1.9,.22)})
  Y.at({x:6.62,z:25.6,ry:H},()=>{Y.box('dark',0x14181b,0,1.75,.05,2.9,1.65,.09,{s:0});Y.pic('sc-mission',0,1.75,.097,2.76,1.5,{glow:true});Y.light({y:1.75,z:.12},2.7,1.5,[.6,.9,1],1.4,{hidden:true});sign(Y,'poster2',-2.35,1.6,.72,1.0)})
  Y.at({x:8.6,z:25.4},()=>{Y.box('metal',0x59646a,0,.5,0,1.5,.05,.8,{s:0});for(const a of [-.6,.6])for(const b of [-.28,.28])Y.cyl('metal',0x747d80,a,.24,b,.02,.48,{seg:7});Y.solid(-.75,0,-.4,.75,.53,.4);mug(Y,-.3,.525,.1);mug(Y,.35,.525,-.15,0x33475c);Y.pic('chart',.05,.529,.06,.6,.42,{rx:-H,ry:.2})});sofa(Y,8.6,0,26.8,PI,1.9,0x33424c)
  vending(Y,7.15,0,28.5,PI);Y.at({x:12,z:28.75,ry:PI},()=>phone(Y,.9,1.45))})
 })}
export function helmet(Y,x,y,z,c){Y.lathe('gloss',c,x,y+.0,z,[[.10,0],[.125,.03],[.135,.12],[.12,.2],[.075,.255],[0,.27]],{seg:18});Y.box('gloss',0x1b120a,x,y+.12,z+.085,.2,.085,.11,{s:0,b:.03});Y.box('dark',0x1d2225,x,y+.05,z+.115,.1,.05,.05,{s:0,b:.014})}
export function sofa(Y,x,y,z,ry,w,col,mat='cloth'){Y.at({x,y,z,ry},()=>{Y.box('dark',0x1c2124,0,.08,0,w-.1,.1,.7,{s:0});Y.box(mat,col,0,.26,.02,w,.24,.82,{s:0,b:.03});const n=Math.round((w-.3)/.75);for(let i=0;i<n;i++){const k=(w-.36)/n;Y.box(mat,col,(i-(n-1)/2)*k,.43,.08,k-.015,.14,.64,{s:0,b:.045});Y.box(mat,col,(i-(n-1)/2)*k,.68,-.27,k-.015,.42,.17,{s:0,b:.05,rx:-.12})}for(const s of [-1,1])Y.box(mat,col,s*(w/2-.09),.45,.02,.18,.42,.82,{s:0,b:.05});Y.solid(-w/2,0,-.4,w/2,.5,.42);Y.solid(-w/2,0,-.42,w/2,.9,-.2)})}
export function vending(Y,x,y,z,ry){Y.at({x,y,z,ry},()=>{Y.box('paint',0xb4351f,0,.95,0,1.0,1.9,.72,{b:.03});Y.box('dark',0x161a1d,0,1.32,.355,.88,.9,.02,{s:0});Y.pic('vending',0,1.32,.3665,.84,.86,{glow:true});Y.box('dark',0x15191b,0,.32,.36,.7,.24,.03,{s:0});Y.box('metal',0x9aa2a3,.36,.72,.365,.14,.22,.02,{s:0});Y.light({y:1.32,z:.38},.8,.84,[1,.95,.88],2,{hidden:true})})}
function control(Y){Y.room('control',10,()=>{
 const {R}=shell(Y,'control',{ceil:{pitch:1.5},look:{hi:0x7b868a,mid:0x8f999b,low:0x48555d,ceil:0x596367}});Y.at({y:DB},()=>{
  for(const x of [-17,-13.8,-10.6])strip(Y,x,R.h,26,1.6,'x',COOL,6.5)
  for(const [i,x] of [-17.6,-15,-12.4,-9.8].entries()){Y.at({x,z:23.35},()=>desk(Y,2.3,[['sc-bay','sc-cam1'],['sc-load','sc-bay'],['sc-cam2','sc-power'],['sc-radio','sc-load']][i],{k:i}));Y.at({x,z:24.75},()=>seat(Y,{col:0x33434f}))}
  Y.at({x:-19.98,z:25.8,ry:H},()=>{Y.box('dark',0x14181b,0,1.75,.05,3.4,1.5,.08,{s:0});Y.pic('sc-hangar',0,1.75,.093,3.28,1.38,{glow:true});Y.light({y:1.75,z:.12},3.2,1.3,CYAN,1.2,{hidden:true})})
  for(let k=0;k<4;k++)Y.at({x:-18.8+k*1.15,z:28.5,ry:PI},()=>rackUnit(Y,k));Y.at({x:-9.2,z:28.88,ry:PI},()=>{sign(Y,'duty',0,1.65,1.5,1.05)});Y.at({x:-7.62,z:25.6,ry:-H},()=>{sign(Y,'rule1s',0,2.1,1.7,.5);sign(Y,'signals',0,1.35,1.5,.75);extinguisher(Y,1.6)})
  Y.at({x:-11.2,z:26.9},()=>{Y.box('paint',0x46535b,0,.45,0,1.9,.9,1.0,{b:.03});Y.pic('sc-plan',0,.906,0,1.7,.86,{rx:-H,glow:true});Y.light({y:.95,rx:-H},1.6,.8,CYAN,1.5,{hidden:true});mug(Y,.82,.905,.4)})})
 })}
export function rackUnit(Y,k=0){Y.box('dark',0x20272b,0,1.05,0,.72,2.1,.6,{b:.02});for(let i=0;i<9;i++){const y=.22+i*.21;Y.box('dark',i%3?0x2f383d:0x3b464c,0,y,.305,.64,.19,.02,{s:0,b:.006});if((i+k)%3===0)Y.pic('rack',0,y,.3165,.6,.16,{glow:true});else for(let j=0;j<4;j++)Y.quad('dim',[0x3affb0,0x3affb0,0xffb02a,0x3a9bff][(i+j+k)%4],[-.26+j*.05,y-.01,.3165],[.018,0,0],[0,.018,0],{dull:true})}}

// ---- mess and galley ---------------------------------------------------------------------------------
function tray(Y,x,y,z,ry,kind){Y.at({x,y,z,ry},()=>{Y.box('plastic',0x6b3d24,0,.008,0,.4,.016,.3,{s:0,b:.005});Y.lathe('gloss',0xf0ede2,-.08,.016,-.01,[[.05,0],[.1,.02],[.103,.028],[.1,.026],[.05,.006],[0,.006]],{seg:20});
 if(kind===0){Y.lathe('food',0xf3efe0,-.045,.02,-.01,[[.055,0],[.05,.03],[0,.04]],{seg:14});Y.lathe('food',0x7a4310,-.11,.022,-.005,[[.05,0],[.045,.016],[0,.02]],{seg:14});Y.box('food',0xc46a24,-.115,.042,.02,.022,.014,.022,{s:0,ry:.4,b:.004});Y.box('food',0xd9b65a,-.09,.042,-.03,.024,.014,.02,{s:0,ry:1,b:.004})}
 else if(kind===1){Y.lathe('food',0xb06a30,-.08,.022,-.01,[[.07,0],[.068,.02],[0,.028]],{seg:14});Y.box('food',0x5e8f3c,-.03,.03,-.05,.05,.02,.03,{s:0,ry:.5,b:.008});Y.ball('food',0xc7301f,-.13,.04,-.05,.014,{seg:10,rows:6})}
 else Y.lathe('food',0xe0c179,-.08,.026,-.01,[[.075,0],[.05,.02],[0,.026]],{seg:14})
 Y.lathe('gloss',0x3b1510,.12,.016,-.06,[[0,.004],[.03,.004],[.05,.03],[.054,.05],[.05,.05],[.045,.036]],{seg:16});Y.lathe('food',0xb98a4a,.12,.052,-.06,[[0,0],[.047,0]],{seg:14});Y.lathe('gloss',0xdfe8ea,.13,.016,.08,[[0,.003],[.026,.003],[.03,.09],[.027,.09],[.024,.01]],{seg:12});Y.box('metal',0xc9cecd,.02,.02,.115,.16,.004,.02,{s:0,b:.001})})}
function mess(Y){Y.room('mess',10,()=>{
 const L={hi:0xdedbd0,mid:0xe6e2d6,low:0x8a6b4c,trim:0xb96f2c,ceil:0xd6d5ce,floor:0x8d8678},{R}=shell(Y,'mess',{look:L,wall:{pitch:1.6},ceil:{pitch:1.7}});Y.at({y:DB},()=>{
  // Four long tables across the room, benches on both sides
  const tables=[[-13.2,36.2],[-7.4,36.2],[-13.2,40.4],[-7.4,40.4],[-13.2,44.6],[-7.4,44.6]];let n=0
  for(const [x,z] of tables)Y.at({x,z},()=>{Y.box('plastic',0xe8e2d2,0,.74,0,4,.045,.86,{s:0,b:.014});Y.box('wood',0x7a5636,0,.712,0,3.96,.02,.82,{s:0,b:.004});for(const s of [-1.45,1.45]){Y.box('metal',0x9ba3a3,s,.36,0,.07,.7,.5,{s:0,b:.012});Y.box('metal',0x9ba3a3,s,.02,0,.12,.04,.76,{s:0,b:.01})}Y.solid(-2,0,-.43,2,.76,.43)
   for(const s of [-1,1])for(let k=0;k<5;k++){Y.at({x:-1.6+k*.8,z:s*.72},()=>{Y.lathe('metal',0x9ba3a3,0,0,0,[[.17,0],[.17,.015],[.03,.03],[.025,.4]],{seg:12});Y.lathe('cloth',[0xb35a28,0x56707a][(k+n)%2],0,.4,0,[[0,0],[.17,0],[.185,.02],[.18,.06],[0,.07]],{seg:16});Y.solid(-.15,0,-.15,.15,.46,.15)})}
   Y.at({x:.02,y:.7625},()=>{Y.box('plastic',0x3b2a1e,0,.012,0,.3,.024,.14,{s:0,b:.006});for(const [k,c] of [[-.1,0x5a1b10],[-.035,0xe9e4d2],[.03,0xc9a13a],[.095,0x2f5a34]])Y.lathe('gloss',c,k,.024,0,[[0,0],[.024,0],[.024,.08],[.012,.1],[.012,.12],[0,.122]],{seg:10});Y.box('plastic',0x8c9a9c,.28,.05,0,.09,.1,.13,{s:0,b:.01})})
   for(let k=0;k<3;k++)if((n*5+k*3)%4!==1)tray(Y,-1.5+((n+k*2)%5)*.75,.7625,(k%2?-1:1)*.24,k%2?PI:0,(n+k)%3);n++
  })
  for(const z of [36.2,40.4,44.6])for(const x of [-13.2,-7.4])Y.at({x,y:2.5,z},()=>{Y.cyl('metal',0x5b6468,0,.45,0,.012,.9,{seg:6,open:1});Y.lathe('paint',0xb96f2c,0,0,0,[[.3,-.1],[.26,.02],[.1,.1],[.03,.13]],{seg:22});Y.lathe('lamp',0xffe2b0,0,-.08,0,[[0,0],[.27,0]],{seg:18,rx:PI});Y.light({y:-.09,rx:H},.46,.46,WARM,26,{hidden:true})})
  for(const x of [-14.6,-9.35,-4.1])for(const z of [34.2,38.3,42.5,48.2])strip(Y,x,R.h,z,2.4,'x',DAY,10)
  // The counter
  Y.at({z:50},()=>{Y.box('paint',0x8a6b4c,-9.8,.48,0,13.6,.96,.7,{b:.03});Y.box('metal',0xc3c8c6,-9.8,.985,-.02,13.8,.05,.86,{s:0,b:.012});for(const y of [.86])Y.tube('metal',0xc3c8c6,[[-16.4,y,-.6],[-3.2,y,-.6]],.02);Y.tube('metal',0xc3c8c6,[[-16.4,.86,-.48],[-3.2,.86,-.48]],.02);for(let x=-16;x<-3;x+=2.1)Y.box('metal',0x8d9698,x,.82,-.48,.03,.04,.3,{s:0,b:.004});for(let i=0;i<9;i++)Y.pic('counter',-16+i*1.52+.1,.5,-.356,1.4,.7,{ry:PI})
   Y.at({x:-8.4,y:1.01},()=>{for(let i=0;i<5;i++){Y.box('metal',0x99a1a1,-2+i*1.0,.07,.05,.92,.14,.56,{s:0,b:.01});Y.box('food',[0x7a4310,0xe9e2cc,0x5e8f3c,0xc98a35,0x8a3b1c][i],-2+i*1.0,.135,.05,.8,.03,.44,{s:0,b:.012})}Y.box('glass',0xffffff,0,.56,-.2,5.1,.34,.012,{s:0,b:0,rx:.35});for(const s of [-2.5,-.8,.8,2.5])Y.cyl('metal',0xb9bfbf,s,.4,.05,.016,.8,{seg:8});Y.box('metal',0xb9bfbf,0,.82,.05,5.2,.06,.5,{s:0,b:.01});Y.light({y:.785,z:.05,rx:H},4.8,.16,WARM,14)})
   for(let k=0;k<2;k++)for(let i=0;i<8;i++)Y.box('plastic',0x6b3d24,-14.6+k*.55,1.02+i*.022,-.05,.42,.018,.32,{s:0,b:.004});Y.at({x:-15.8,y:1.01},()=>{for(let i=0;i<10;i++)Y.lathe('gloss',0xf0ede2,(i%2)*.3-.1,.01+(i>>1)*.018,0,[[.06,0],[.12,.014],[.12,.02],[0,.02]],{seg:18})})
   Y.at({x:-4.2,y:1.01},()=>{Y.box('metal',0xa9b0b0,0,.24,.08,.62,.48,.42,{b:.02,s:0});Y.box('dark',0x1a1e20,0,.18,-.14,.4,.2,.02,{s:0});Y.pic('sc-drink',0,.38,-.142,.44,.1,{ry:PI,glow:true});for(const a of [-.14,.0,.14])Y.cyl('metal',0x4d575b,a,.24,-.17,.016,.06,{seg:8});mug(Y,-.14,.0,-.2);for(let i=0;i<6;i++)mug(Y,.48+(i%2)*.1,.0,-.18+(i>>1)*.12,[0xe6e2d6,0x33475c,0xb96f2c][i%3])})
   // Above it the board with the menu
   Y.box('paint',0x5a4330,-9.8,2.72,-.1,13.6,.95,.5,{s:0,b:.03});Y.pic('menuboard',-9.8,2.74,-.356,8.6,.8,{ry:PI,glow:false});Y.pic('sg-order',-3.9,2.74,-.356,1.7,.7,{ry:PI})})
  galley(Y)
  // Side: television, water, bins, plants
  Y.at({x:-1.72,z:42.4,ry:-H},()=>{Y.box('dark',0x14181b,0,2.2,.07,2,1.15,.08,{s:0});Y.pic('sc-news',0,2.2,.113,1.9,1.05,{glow:true});sign(Y,'notice2',2.9,1.6,1.7,.95);sign(Y,'poster5',-2.2,1.62,.72,1.0);sign(Y,'poster4',4.4,1.62,.72,1.0)});plant(Y,-2.2,0,33.5,1.3,seed(9));plant(Y,-16.5,0,33.5,1.3,seed(10));vending(Y,-2.2,0,39.2,-H);for(let i=0;i<3;i++)Y.at({x:-2.1,z:46.2+i*.62,ry:-H},()=>{Y.box('paint',[0x56707a,0x8a6b4c,0x5e7a52][i],0,.45,0,.56,.9,.5,{b:.03});Y.pic('bin'+(1+i),0,.62,.256,.3,.15);Y.box('dark',0x14181a,0,.82,.252,.4,.12,.02,{s:0})})
  mount(Y,'mess','f',()=>{Y.at({y:-DB+DB},()=>{sign(Y,'mural',7.6,1.95,6.4,1.6)});extinguisher(Y,13.2)})})
 })}
function galley(Y){ // z 50.6 to 55
 Y.at({x:-9.35,z:54.55},()=>{ // cooking range under its hood
  for(let i=0;i<3;i++)Y.at({x:-3.6+i*1.5},()=>{Y.box('metal',0xb4baba,0,.45,0,1.45,.9,.8,{b:.02});Y.box('dark',0x1a1e20,0,.45,-.405,1.1,.4,.02,{s:0});Y.box('metal',0xd0d4d3,0,.72,-.43,1.1,.025,.025,{s:0});for(const s of [-.36,.36]){Y.lathe('dark',0x15181a,s,.9,0,[[.24,0],[.24,.03],[.2,.03]],{seg:16});for(let k=0;k<4;k++)Y.box('dark',0x23292c,s,.935,0,.44,.014,.02,{s:0,ry:k*PI/4,b:0})}for(let k=0;k<4;k++)Y.cyl('dark',0x22282b,-.5+k*.33,.83,-.42,.025,.04,{rx:H,seg:10})})
  const pot=(x,z,r,h)=>{Y.lathe('metal',0xaab1b1,x,.95,z,[[0,0],[r,0],[r,h],[r+.012,h+.008],[r-.01,h],[r-.012,.03],[0,.03]],{seg:22});for(const s of [-1,1])Y.tube('metal',0x8d9698,[[x+s*r,.95+h*.75,z-.05],[x+s*(r+.05),.95+h*.75,z-.05],[x+s*(r+.05),.95+h*.75,z+.05],[x+s*r,.95+h*.75,z+.05]],.009,{round:.03,seg:6})};pot(-3.24,0,.23,.34);pot(-1.74,.02,.2,.26);pot(-2.46,0,.19,.12);Y.lathe('food',0x7a4310,-3.24,1.24,0,[[0,0],[.21,0]],{seg:18})
  Y.box('metal',0xa4acac,-2.1,2.55,.05,4.8,.7,1.1,{s:0,b:.03});Y.light({x:-2.1,y:2.19,z:-.1,rx:H},4,.14,WARM,12);for(let i=0;i<9;i++)Y.box('metal',0x59646a,-4.1+i*.5,2.2,.2,.42,.04,.4,{s:0,b:.004})
  Y.box('metal',0xb4baba,1.6,.45,0,2.4,.9,.8,{b:.02});for(const s of [1.1,2.1]){Y.box('dark',0x596367,s,.905,0,.72,.01,.5,{s:0,b:0});Y.tube('metal',0xd0d4d3,[[s,.9,.32],[s,1.3,.32],[s,1.3,.06],[s,1.2,.06]],.018,{round:.1})}for(let i=0;i<2;i++)Y.at({x:4.2+i*1.15},()=>{Y.box('metal',0xbfc5c4,0,1.05,0,1.1,2.1,.8,{b:.02});Y.box('metal',0xc9cecd,0,1.5,-.41,1.02,1.1,.03,{s:0,b:.01});Y.box('metal',0xc9cecd,0,.5,-.41,1.02,.8,.03,{s:0,b:.01});for(const y of [1.35,.7])Y.box('metal',0x7b8588,.42,y,-.45,.03,.4,.03,{s:0});Y.pic('sc-drink',-.2,1.98,-.426,.4,.09,{ry:PI,glow:true})})})
 Y.at({x:-9.3,y:1.55,z:54.88},()=>{for(const y of [0,.42]){Y.box('metal',0xaab1b1,1.7,y,-.12,2.4,.03,.3,{s:0,b:.004});for(let i=0;i<7;i++)Y.lathe('gloss',[0xf0ede2,0x33475c,0xf0ede2][i%3],.7+i*.33,y+.015,-.12,[[0,0],[.05,0],[.11,.06],[.115,.07],[.1,.06]],{seg:14})}})
 Y.at({x:-9.8,z:52.4},()=>{Y.box('metal',0xc3c8c6,0,.88,0,6,.05,.8,{s:0,b:.012});for(const s of [-2.7,0,2.7])Y.box('metal',0x99a1a1,s,.43,0,.06,.86,.7,{s:0,b:.01});Y.box('metal',0x99a1a1,0,.25,0,5.8,.03,.7,{s:0,b:.004});Y.solid(-3,0,-.4,3,.9,.4);Y.box('wood',0xc79a62,-1.6,.92,0,.6,.03,.36,{s:0,b:.006});for(let i=0;i<5;i++)Y.lathe('food',0x8fae52,-1.8+i*.09,.955,.02*i,[[.02,-.0],[.022,.03],[.018,.05]],{seg:8,rx:1.2});Y.box('metal',0xc9cecd,-1.4,.94,.1,.2,.003,.04,{s:0,b:0,ry:.4});Y.lathe('metal',0xaab1b1,.4,.905,0,[[0,0],[.12,0],[.24,.13],[.25,.14],[.23,.13]],{seg:20});for(let i=0;i<6;i++)Y.ball('food',[0xc7301f,0xd98a2a,0xc7301f][i%3],.4+Math.cos(i)*.1,.98,Math.sin(i)*.1,.045,{seg:10,rows:6});for(let i=0;i<3;i++)Y.at({x:1.7+i*.36,y:.905},()=>Y.lathe('metal',0xaab1b1,0,0,0,[[0,0],[.15,0],[.15,.2],[.155,.2],[.14,.2],[.14,.02]],{seg:18}));Y.box('card',0xa58a5e,-2.2,.4,0,.7,.28,.5,{s:0});Y.box('plastic',0x56707a,1.2,.38,0,.8,.24,.5,{s:0})})
 for(const x of [-13.2,-6])strip(Y,x,3.4,52.6,2.2,'x',COOL,11);Y.at({x:-2.05,z:52.8,ry:-H},()=>{shelf(Y,0,0,0,3.4,2.2,.5,4,0xa4acac);const r=seed(21);for(let i=0;i<4;i++)boxes(Y,r,-1.6,1.6,.14+i*2/3,0,.4,.46,[0xd8d2c4,0xb96f2c,0x9a7b52,0xc7301f,0x5e8f3c],['label1','label2'])})
 Y.solid(-17,0,49.66,-16.4,1.2,50.4)
}
// ---- bath -------------------------------------------------------------------------------------------
function wash(Y){Y.room('wash',10,()=>{
 const L={hi:0xd3dad8,mid:0xdfe6e3,low:0x7fa3a5,trim:0x2f7c86,ceil:0xcdd2cf,floor:0x8f9d9d},{R}=shell(Y,'wash',{look:L,wall:{pitch:1.4}});Y.at({y:DB},()=>{
  for(const x of [-14,-9.6,-4.6])strip(Y,x,R.h,58.2,2,'x',x>-6?DAY:WARM,10)
  // Dividing wall with a passage and a split curtain
  Y.bx('paint',0xdfe6e3,-7.4,0,55.4,-7.2,2.7,57.3,{b:0,no:'udf'});Y.bx('paint',0xdfe6e3,-7.4,0,59,-7.2,2.7,61,{b:0,no:'udb'});Y.bx('paint',0xdfe6e3,-7.4,2.2,57.3,-7.2,2.7,59,{b:0,s:0,no:'ufb'});for(const s of [0,1])for(const f of [0,1])Y.pic(s?'norenR':'norenL',-7.3+(f?.012:-.012),1.88,57.74+(f?1-s:s)*.82,.78,.62,{ry:f?H:-H,mat:'print'})
  // Basins and mirrors, washing machines
  Y.at({x:-4.4,z:55.75},()=>{Y.box('gloss',0xeceee9,0,.8,0,3.6,.12,.6,{s:0,b:.03});Y.box('paint',0x7fa3a5,0,.37,-.05,3.5,.74,.5,{b:.02});for(let i=0;i<4;i++){const x=-1.32+i*.88;Y.lathe('gloss',0xc6d0cf,x,.835,.02,[[.21,.03],[.2,.032],[.16,0],[0,0]],{seg:20});Y.tube('metal',0xd3d7d6,[[x,.86,-.22],[x,1.06,-.22],[x,1.06,-.06],[x,1.0,-.06]],.014,{round:.06});Y.box('mirror',0xffffff,x,1.55,-.33,.7,.8,.02,{s:0,b:.01});Y.box('plastic',[0xd98a2a,0x2f7c86,0xc7301f,0xe6e2d6][i],x+.27,.91,-.1,.05,.1,.05,{s:0})}Y.solid(-1.8,0,-.35,1.8,.9,.3);strip(Y,0,2.2,-.2,3.2,'x',DAY,8)})
  for(let i=0;i<3;i++)Y.at({x:-6.4+i*.78,z:60.6,ry:PI},()=>{Y.box('gloss',0xe6e8e3,0,.45,0,.72,.9,.7,{b:.03});Y.lathe('metal',0xb9bfbf,0,.42,.35,[[.25,0],[.25,.03],[.2,.035]],{rx:H,seg:24});Y.lathe('gloss',0x1c2a30,0,.42,.365,[[0,0],[.2,0]],{rx:H,seg:20});Y.pic('sc-drink',.0,.81,.353,.5,.07,{glow:true})});sign2(Y)
  Y.at({x:-2.05,z:59.9,ry:-H},()=>{Y.box('wood',0xa37a4c,0,1.0,0,1.8,2,.4,{b:.012});for(let i=0;i<3;i++)for(let k=0;k<3;k++){Y.box('dark',0x2a1d12,-.58+i*.58,.42+k*.6,.19,.52,.52,.03,{s:0,b:0});Y.box('cloth',[0xe6e2d6,0x7fa3a5,0xd8b48a][(i+k)%3],-.58+i*.58,.27+k*.6,.17,.4,.2,.26,{s:0,b:.03})}})
  // The bath
  const tile=0x9fc0c4;Y.bx('tile',tile,-11.88,0,57.4,-11.6,.5,61,{b:.02,no:'db'});Y.bx('tile',tile,-17,0,57.4,-11.88,.5,57.68,{b:.02,no:'dlr'});Y.quad('tile',0x6d9aa1,[-17,.12,61],[5.12,0,0],[0,0,-3.32]);for(const [a,b,c,d] of [])Y.quad('tile',0x85b0b5,a===c?[a,.12,d]:[a,.12,b],a===c?[0,0,b-d]:[c-a,0,0],[0,.38,0],{});Y.quad('bath',0x8fd0cc,[-17,.41,61],[5.12,0,0],[0,0,-3.32],{dull:true});Y.solid(-17,-.2,57.6,-11.8,.12,61)
  Y.pic('fuji',-14.3,1.65,60.96,5.2,1.9,{ry:PI});for(let i=0;i<4;i++)Y.at({x:-15.6+i*1.75,z:55.42},()=>{Y.box('mirror',0xffffff,0,.95,.02,.5,.6,.02,{s:0,b:.01});Y.box('gloss',0xeceee9,0,.52,.12,1.2,.06,.24,{s:0,b:.015});Y.tube('metal',0xd3d7d6,[[-.15,.62,.03],[-.15,.62,.12],[.15,.62,.12],[.15,.62,.03]],.018,{round:.05});Y.tube('metal',0xd3d7d6,[[.4,.65,.04],[.4,1.75,.04],[.4,1.8,.16],[.4,1.7,.22]],.012,{round:.06});Y.lathe('plastic',0xe5c24a,-.32,.55,.14,[[0,0],[.09,0],[.11,.09],[.115,.09],[.1,.08]],{seg:16});Y.lathe('plastic',0xe6e2d6,0,0,.55,[[.15,0],[.13,.2],[.15,.22],[0,.22]],{seg:16})
  });for(let i=1;i<4;i++)Y.bx('paint',0xb9cbca,-16.48+i*1.75,.3,55.4,-16.44+i*1.75,1.7,56.1,{s:0,b:.01})})
 })}
function sign2(Y){Y.at({x:-5.6,y:0,z:60.98,ry:PI},()=>{sign(Y,'rule4',0,1.7,1.4,.9)})}
// ---- four cabins, four tempers -----------------------------------------------------------------------
function bunk(Y,r,o){ // two berths one above the other, 2.05 long along x
 Y.solid(-1.05,0,-.45,1.05,.62,.45);Y.solid(-1.05,1.45,-.45,1.05,1.9,.45)
 for(const s of [-1,1]){for(const k of [-1,1])Y.box('paint',0x5f7178,s*1.04,1.06,k*.44,.05,2.12,.05,{s:0,b:.01});for(const y of [.42,1.62])Y.box('paint',0x5f7178,s*1.04,y,0,.03,.5,.86,{s:0,b:.01})}
 for(const [k,y] of [[0,.3],[1,1.5]]){Y.box('paint',0x5f7178,0,y,0,2.05,.1,.9,{s:0,b:.015});Y.box('cloth',0xe4e0d4,0,y+.13,0,1.98,.16,.82,{s:0,b:.05});Y.box('cloth',o.sheet[k],.18,y+.225,.01,1.56,.07,.88,{s:0,b:.03});Y.box('cloth',o.sheet[k],.18,y+.12,.455,1.54,.2,.025,{s:0,b:.01});Y.box('cloth',0xf0ede4,-.78,y+.27,0,.34,.11,.56,{s:0,b:.05,rz:.12});Y.box('metal',0xb9bfbf,.1,y+.42,.45,1.3,.02,.02,{s:0,b:.004});for(const s of [-.55,.75])Y.box('metal',0xb9bfbf,s,y+.27,.45,.02,.32,.02,{s:0,b:.004})
  Y.box('dark',0x1d2326,-.86,y+.62,-.42,.16,.07,.06,{s:0});Y.light({x:-.86,y:y+.58,z:-.39,rx:H*.8},.13,.05,WARM,k?60:46)}
 for(let i=0;i<5;i++)Y.box('metal',0xaab1b1,.92,.55+i*.28,.49,.22,.025,.03,{s:0,b:.004});for(const s of [.81,1.03])Y.box('metal',0xaab1b1,s,1.05,.49,.022,1.5,.03,{s:0,b:.004});if(o.pull)for(const s of [0,1])Y.box('cloth',o.curtain,.35+.0*s,[.92,2.07][s],.47,.5,s?.72:.92,.05,{s:0,b:.02})
}
function books(Y,x0,x1,y,z,r){let x=x0;while(x<x1-.02){const w=.018+r()*.03,h=.17+r()*.09;Y.box('card',[0x7a2a1e,0x33475c,0xd8d2c4,0x4f5b48,0xb08c4a,0x22282c,0x8a5a3a][Math.floor(r()*7)],x+w/2,y+h/2,z,w-.002,h,.14+r()*.03,{s:0,b:.002});x+=w}}
export {books}
function cabin(Y,i){const name='crew'+i;Y.room(name,13,()=>{
 const o=[null,{sheet:[0x8a3325,0x33475c],curtain:0x59666c},{sheet:[0x7fa3a5,0xd8c9a8],curtain:0xb9c9c4},{sheet:[0x4f5b48,0x6b4d7a],curtain:0x4f5b48,pull:1},{sheet:[0x33424c,0x33424c],curtain:0x33424c}][i],L=[0,{trim:0xa33a28},{trim:0x2f7c86},{trim:0x5e7a52},{trim:0x2e4a73}][i],{R}=shell(Y,name,{look:{low:[0,0x6f6660,0x6b8487,0x66715f,0x5d6a75][i],...L,floor:[0,0x7b6a5c,0x77827e,0x6e7468,0x6b737a][i]},wall:{pitch:1.35}}),r=seed(100+i)
 Y.at({x:R.x0,y:R.y,z:R.z0},()=>{ // x 0..6.6, z 0..4; the door is in the wall x=0 at z 1.2
  strip(Y,2.4,R.h,2,1.4,'x',WARM,44);Y.at({x:5.48,z:.55},()=>bunk(Y,r,o));Y.at({x:5.48,z:3.45,ry:PI},()=>bunk(Y,r,{...o,sheet:[...o.sheet].reverse()}))
  Y.at({x:3.3,z:.3},()=>lockers(Y,4,{w:.5,col:[0,0x8d8378,0x93a5a6,0x8b9385,0x86939d][i],art:k=>'nm'+i+(k+1)}))
  // Writing desk on the other side
  Y.at({x:2.9,z:3.64,ry:PI},()=>{Y.box('wood',0xa37a4c,0,.74,0,2.1,.04,.68,{s:0,b:.01});for(const s of [-1.02,1.02])Y.box('paint',0x5f7178,s,.36,0,.04,.72,.64,{s:0,b:.01});Y.box('wood',0x8d6840,.76,.5,0,.5,.42,.6,{s:0,b:.01});for(let k=0;k<3;k++)Y.box('metal',0xc3c8c7,.76,.36+k*.14,.306,.16,.014,.014,{s:0,b:0});Y.solid(-1.05,0,-.34,1.05,.76,.34);Y.box('wood',0xa37a4c,0,1.5,-.2,2.1,.03,.26,{s:0,b:.006});Y.box('dark',0x23292c,-.3,1.47,-.12,.8,.03,.07,{s:0});Y.light({x:-.3,y:1.452,z:-.12,rx:H},.74,.05,WARM,42)
   if(i===1){Y.box('dark',0x15191b,-.2,.97,-.18,.62,.38,.03,{s:0});Y.pic('sc-game',-.2,.97,-.164,.58,.34,{glow:true});Y.box('dark',0x15191b,-.2,.775,.06,.42,.02,.15,{s:0});kit(Y,-.82,1.515,-.2,0xa33a28);kit(Y,-.5,1.515,-.2,0xd8d5c8);kit(Y,-.18,1.515,-.2,0x33475c);books(Y,.2,1,1.515,-.2,r);Y.pic('manual',.45,.762,.1,.3,.21,{rx:-H,ry:.3});kit(Y,.75,.76,-.12,0x4f5b48,1)}
   if(i===2){books(Y,-1,.2,1.515,-.2,r);Y.at({x:.72,y:1.515,z:-.2,s:.42},()=>plant(Y,0,0,0,.85,seed(31)));Y.box('wood',0x5a3d26,-.62,.86,-.18,.2,.2,.02,{s:0,rx:-.16});Y.pic('photo1',-.62,.862,-.167,.17,.17,{rx:-.16});mug(Y,.3,.76,.1,0x7fa3a5);Y.pic('letter',-.1,.762,.1,.22,.3,{rx:-H,ry:-.15});Y.cyl('dark',0x23292c,.06,.768,.12,.006,.14,{rz:H,ry:.5,seg:6,b:0});Y.lathe('gloss',0xe6e2d6,-.9,.76,-.16,[[0,0],[.04,0],[.05,.08],[.03,.13],[.034,.14]],{seg:14})}
   if(i===3){books(Y,-1,-.5,1.515,-.2,r);for(let k=0;k<5;k++)Y.cyl('gloss',[0xc7301f,0x2f7c86,0xe5c24a][k%3],-.3+k*.14,1.575,-.2+(k%2)*.05,.033,.12,{seg:12});for(let k=0;k<4;k++)Y.box('card',0xe6e2d6,-.1+k*.05,.77+k*.004,.05+k*.03,.21,.003,.29,{s:0,b:0,ry:k*.5});mug(Y,-.6,.76,.0,0xb96f2c);mug(Y,-.45,.76,-.12);Y.box('dark',0x1c2124,.6,.84,-.1,.3,.16,.12,{s:0,b:.02});Y.lathe('dark',0x0f1214,.6,.84,-.035,[[0,0],[.05,0]],{rx:H,seg:14})}
   if(i===4){books(Y,-1,.95,1.515,-.2,r);books(Y,-.95,-.3,.76,-.22,r);Y.at({x:.2,y:.76},()=>{Y.box('wood',0xc79a62,0,.02,.02,.36,.04,.36,{s:0,b:.004});Y.pic('shogi',0,.0405,.02,.34,.34,{rx:-H})});mug(Y,.62,.76,.1,0x33475c)}
  });Y.at({x:3.1,z:2.85,ry:i===3?2.6:PI},()=>seat(Y,{arms:0,col:0x4a565c}))
  Y.box('cloth',[0,0x6a2a20,0x9db5b0,0x55604a,0x34424e][i],2.3,.012,2.0,2,.016,1.2,{s:0,b:.004})
  mount0(Y,()=>{ // the wall at the head end, with what each hangs there
   if(i===1){sign(Y,'poster-m1',1.62,1.6,.75,1.05);sign(Y,'poster-m2',.84,1.75,.6,.42);guitar(Y,.4)}
   if(i===2){sign(Y,'sketch1',.72,1.75,.6,.45);sign(Y,'sketch2',1.32,1.62,.45,.6);Y.at({x:1.74,y:1.76},()=>{for(let k=0;k<4;k++)Y.pic('photo'+(1+k),(k%2)*.24,(k>>1)*-.26,.03,.2,.2)})}
   if(i===3){sign(Y,'poster6',.8,1.6,.72,1.0);Y.pic('calendar',1.6,1.7,.03,.42,.56)}
   if(i===4){Y.pic('calendar',.5,1.7,.03,.42,.56);sign(Y,'worldmap',1.42,1.65,1.1,.7)}
  })
  if(i===1){Y.box('card',0xa58a5e,.5,.18,3.55,.6,.36,.5,{ry:.2});Y.box('card',0xd8d2c4,.52,.44,3.5,.5,.14,.4,{s:0,ry:-.1})}
  if(i===2){Y.at({x:.42,z:3.6},()=>plant(Y,0,0,0,1.1,seed(33)))}
  if(i===3){Y.tube('metal',0x9aa2a3,[[1.3,2.35,.6],[1.3,2.35,3.3]],.01);for(let k=0;k<5;k++)Y.box('cloth',[0xd8d2c4,0x4f5b48,0xa33a28,0x33475c,0xe6e2d6][k],1.3,2.05-.03*(k%2),.8+k*.52,.03,.55,.4,{s:0,b:.012});Y.box('cloth',0x4f5b48,.55,.1,3.4,.5,.2,.45,{s:0,b:.07,ry:.5});Y.box('cloth',0x6b4d7a,3.9,.07,2.1,.4,.14,.34,{s:0,b:.05,ry:1.1})}
  if(i===4){for(const z of [3.2,3.5]){Y.cyl('metal',0x6b7478,.55,.07,z,.014,.34,{rz:H,seg:8});for(const s of [-.15,.15])Y.cyl('dark',0x1b2023,.55+s,.07,z,.07,.07,{rz:H,seg:12})}Y.box('cloth',0x2e4a73,1.0,.02,3.25,.6,.03,1.2,{s:0,b:.01});Y.tube('metal',0xaab1b1,[[.05,2.3,1.95],[.5,2.3,1.95],[.5,2.3,3.0],[.05,2.3,3.0]],.018,{round:.08})}
 })
})}
const mount0=(Y,fn)=>Y.at({x:0,y:0,z:4,ry:H},fn) // along the wall x=0 of a cabin
function kit(Y,x,y,z,c,part){Y.at({x,y,z,s:1},()=>{Y.box('plastic',0x22282b,0,.008,0,.1,.014,.08,{s:0,b:.003});if(part){Y.box('gloss',c,0,.05,0,.05,.07,.035,{s:0,b:.006});return}for(const s of [-1,1]){Y.box('gloss',c,s*.018,.05,0,.022,.075,.026,{s:0,b:.004});Y.box('gloss',c,s*.018,.02,-.005,.026,.012,.04,{s:0,b:.003});Y.box('gloss',c,s*.047,.115,0,.02,.06,.022,{s:0,b:.004});Y.box('gloss',c,s*.047,.145,0,.032,.028,.034,{s:0,b:.005})}Y.box('gloss',c,0,.12,0,.05,.055,.036,{s:0,b:.007});Y.box('gloss',0xe6e2d6,0,.163,0,.02,.026,.022,{s:0,b:.004})})}
function guitar(Y,x){Y.at({x,y:.04,z:.14,rx:-.1},()=>{const l=[];for(let i=0;i<22;i++){const a=i/22*PI*2,y=Math.sin(a),k=.17+.035*Math.cos(2*a+.0)-.02*y;l.push([Math.cos(a)*k*(1-.12*(y>.0?1:0)),.27+y*.25])}Y.ext('wood',0xb06a2c,l,.09,{});Y.lathe('dark',0x120c08,0,.31,.047,[[0,0],[.045,0]],{rx:H,seg:16});Y.box('wood',0x4a3020,0,.76,.03,.05,.62,.03,{s:0});Y.box('wood',0x3a2417,0,1.13,.025,.075,.16,.025,{s:0});Y.box('dark',0x1a1310,0,.17,.05,.12,.02,.015,{s:0})})}
function med(Y){Y.room('med',10,()=>{
 const L={hi:0xdde2de,mid:0xe6eae5,low:0x9fbdb2,trim:TONE.g,ceil:0xd0d5d1,floor:0x9aa6a2},{R}=shell(Y,'med',{look:L,ceil:{pitch:1.6}});Y.at({y:DB},()=>{
  for(const x of [4.4,8.2,11.4])strip(Y,x,R.h,54.2,1.8,'z',COOL,10)
  for(let i=0;i<3;i++)Y.at({x:11.6,z:51.8+i*2.4,ry:-H},()=>{ // beds, heads to the hull
   Y.box('metal',0xb9bfbf,0,.32,.1,.9,.08,2,{s:0,b:.02});for(const a of [-.38,.38])for(const b of [-.75,.95])Y.cyl('dark',0x23292c,a,.16,b,.03,.3,{seg:8});Y.box('cloth',0xf2f3ee,0,.46,.1,.86,.18,1.98,{s:0,b:.05});Y.box('cloth',0xa9cfc3,0,.565,.45,.88,.05,1.2,{s:0,b:.02});Y.box('cloth',0xffffff,0,.6,-.66,.5,.12,.32,{s:0,b:.05});Y.box('paint',0xd4dad6,0,.75,-.94,.92,.6,.05,{s:0,b:.02});Y.solid(-.45,0,-.95,.45,.56,1.1)
   Y.box('dark',0x181d20,-.72,1.5,-1.18,.46,.36,.07,{s:0});Y.pic('sc-vital',-.72,1.5,-1.143,.42,.31,{glow:true});Y.cyl('metal',0xc3c8c7,.66,.95,-.8,.012,1.9,{seg:7});Y.box('plastic',0xdff0ea,.66,1.72,-.8,.11,.2,.03,{s:0,b:.01})})
  for(const z of [53,55.4]){Y.tube('metal',0xc3c8c7,[[12.9,2.35,z],[10.2,2.35,z]],.012);Y.at({x:10.9,y:1.25,z},()=>{for(let k=0;k<9;k++)Y.box('cloth',0xcfe3da,-.6+k*.14,.05,(k%2?.03:-.03),.15,2.1,.03,{s:0,b:.01})});Y.solid(10.2,0,z-.05,11.7,2.3,z+.05)}
  // The capsule
  Y.at({x:7.6,z:56.8},()=>{Y.box('paint',0xd4dad6,0,.35,0,2.5,.7,1.1,{b:.08});Y.lathe('gloss',0xeceee9,-1.1,.78,0,[[.1,0],[.5,.0],[.52,.05],[.52,.5],[.4,.55]],{rz:-H,seg:22});Y.lathe('glass',0xffffff,-.52,.78,0,[[.48,0],[.48,1.5]],{rz:-H,seg:24});Y.box('cloth',0xa9cfc3,.25,.76,0,1.6,.1,.6,{s:0,b:.04});Y.box('dark',0x181d20,1.1,1.1,-.35,.05,.4,.55,{s:0,ry:0});Y.pic('sc-vital',1.128,1.1,-.35,.5,.35,{ry:H,glow:true});Y.solid(-1.25,.7,-.5,1,1.3,.5);Y.light({y:.9,z:-.5,ry:PI},1.6,.2,[.5,1,.85],2.5,{hidden:true})})
  Y.at({x:4.6,z:50.98},()=>{Y.box('gloss',0xe6e8e3,0,.74,.02,2.2,.04,.72,{s:0,b:.01});Y.box('paint',0x9fbdb2,-.8,.36,0,.5,.72,.6,{b:.015});Y.box('paint',0x9fbdb2,1.05,.36,0,.04,.72,.6,{s:0});Y.solid(-1.1,0,-.35,1.1,.76,.36);Y.box('dark',0x15191b,.1,1.02,-.16,.7,.42,.03,{s:0});Y.pic('sc-xray',.1,1.02,-.144,.66,.38,{glow:true});Y.box('plastic',0xd4dad6,.1,.77,.14,.44,.02,.15,{s:0});mug(Y,.75,.76,.1,0x9fbdb2);Y.pic('letter',-.55,.762,.1,.22,.3,{rx:-H,ry:.2})});Y.at({x:4.6,z:51.95},()=>seat(Y,{arms:0,col:0x9fbdb2}))
  Y.at({x:8.2,z:50.85},()=>{Y.box('paint',0xd4dad6,0,1.05,0,2.4,2.1,.44,{b:.015});const r=seed(44);for(let k=0;k<2;k++)for(let i=0;i<4;i++){Y.box('dark',0x2a3a38,-.85+i*.57,1.35+k*.42,.21,.52,.36,.03,{s:0,b:0,no:'lrudf'});for(let j=0;j<5;j++)Y.lathe('gloss',[0x8a5a2a,0xe6e8e3,0x3f7d9b,0xb7d7c7][Math.floor(r()*4)],-1.03+i*.57+j*.09,1.19+k*.42,.235,[[0,0],[.03,0],[.03,.1+r()*.08],[.016,.13+.05*r()],[0,.18]],{seg:9})}for(let i=0;i<4;i++)Y.box('metal',0x9aa2a3,-.85+i*.57,.6,.23,.03,.24,.02,{s:0});Y.solid(-1.2,0,-.22,1.2,2.1,.3)})
  mount(Y,'med','l',()=>{sign(Y,'crossmark',1.2,1.75,.8,.8);sign(Y,'eyechart',6.4,1.6,.5,.85);extinguisher(Y,2.3)})
  Y.at({x:3.1,z:57.6,ry:PI},()=>{Y.box('gloss',0xeceee9,0,.8,0,1.1,.14,.55,{s:0,b:.03});Y.box('paint',0x9fbdb2,0,.36,0,1,.72,.48,{b:.02});Y.tube('metal',0xd3d7d6,[[0,.86,-.2],[0,1.12,-.2],[0,1.12,.02]],.014,{round:.06});Y.box('mirror',0xffffff,0,1.55,-.37,.8,.7,.02,{s:0});Y.solid(-.55,0,-.3,.55,.87,.3)})})
 })}
