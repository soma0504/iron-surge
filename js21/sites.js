// The three battlefields, surveyed from scratch.
//  0  a drowned strait under a broken suspension bridge
//  1  a ruined provincial city around its transmission tower
//  2  a snowbound upland with a radio telescope set in a mountain bowl
// Blue holds the south and red the north. All objectives lie on the line
// between them, so both sides cover equal ground to every one of them.
import {Plan,house,shed,stack,lift,pad} from './kit.js'
import {vault,WIDE,DEEP} from './vault.js'
import {noise,turn,world} from './terrain.js'
import {clamp,mix} from './parts.js'
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const within=(x,c,w,f)=>1-smooth(w,w+f,Math.abs(x-c))
const steel=0x5a6972,ink=0x26323b,rust=0x8a4a30,concrete=0x9a9b95,amber=0xffae3d

// The data raid adds one sealed vault to each side's ground, before anything else is built round it.
const level=P=>{for(const [x,z,yaw] of P.raid?P.safes:[])pad(P,x,z,WIDE+34,DEEP+34,yaw,P.site.at(x,z),16)}
const secure=P=>{for(const [side,[x,z,yaw]] of (P.raid?P.safes:[]).entries())vault(P,{x,z,yaw,side,name:'データ保管庫'})}
// ---------------------------------------------------------------- strait
function strait(meta){
 const n=noise(31)
 const rocks=[[-205,58,20,9],[118,-74,20,8],[-118,-205,26,13],[128,222,24,10],[-560,-60,44,17],[-585,85,38,12],[268,34,17,7],[236,-206,22,9],[-232,214,20,8],[-90,92,16,5]]
 const P=new Plan(meta,(x,z)=>{
  const az=Math.abs(z),s=z>0?1:-1,coast=305+13*n(x*.008,s*4),l=az-coast
  const sea=-24+4*n(x*.011,z*.011,2)-6*(1-smooth(60,210,az))
  let h
  if(l<0){
   const quay=mix(mix(5,-14,smooth(0,9,-l)),sea,smooth(9,110,-l))
   const beach=Math.max(sea,Math.min(5,5-(-l-2)*.2))
   h=mix(quay,beach,Math.max(within(x,-380,42,34),within(x,450,62,40)))
  }else h=5+5*smooth(70,210,l)+1.1*n(x*.02,z*.02,2)*smooth(4,40,l)
  if(az>318)h=mix(h,az<440?44:mix(44,10,smooth(440,560,az)),1-smooth(36,96,Math.abs(x)))
  // Drowned quarter, wading shoals and the cape.
  const t=Math.max(Math.abs(x+365)/158,az/140)
  h=mix(-20,h,smooth(.86,1.16,t))
  if(l<0)h=Math.max(h,mix(-34,-3.1+.9*n(x*.05,z*.05),within(x,452,46,44)))
  const e=Math.hypot((x-470)/172,z/182)
  if(e<1.1)h=Math.max(h,mix(14,-28,smooth(.6,1.06,e)))
  const d=Math.hypot(x-556,z)
  if(d<70)h=Math.max(h,mix(50,13,smooth(34,60,d)))
  h=Math.max(h,mix(6,-30,smooth(80,182,Math.hypot(x,z))))
  for(const [a,b,r,top] of rocks){const q=Math.hypot(x-a,z-b);if(q<r*2)h=Math.max(h,mix(top+3*n(x*.14,z*.14),-30,smooth(r*.45,r*2,q)))}
  return h+smooth(655,745,az)*(62+16*n(x*.012,z*.012,2))+smooth(655,745,Math.abs(x))*smooth(0,40,l)*(48+14*n(x*.02,z*.02))
 })
 P.zone(-365,0,-20,8);P.zone(0,0,6,14);P.zone(385,0,14,14)
 P.base(0,600,0,10);P.base(0,-588,Math.PI,10)
 for(const s of [1,-1]){
  const m=l=>l.map(([x,z])=>[x,z*s])
  P.road(20,m([[0,575],[0,520],[0,450],[0,390],[0,322]]),{curve:false,blend:14})
  P.road(14,m([[-8,572],[-120,566],[-240,506],[-340,440],[-380,385],[-380,322]]))
  P.road(14,m([[8,572],[130,566],[262,508],[392,444],[448,388],[452,322]]))
  P.road(12,m([[-620,352],[-480,349],[-300,352],[-126,350]]))
  P.road(12,m([[126,350],[300,352],[470,349],[620,352]]))
  P.road(12,m([[-128,352],[-158,430],[-146,552]]))
  P.road(12,m([[128,352],[160,430],[150,552]]))
  // Cape roads: up from the shoal, past C, and round to the light.
  P.road(12,m([[452,150],[446,112],[418,72],[385,34]]),{blend:12})
  P.road(12,m([[446,108],[500,112],[552,102],[588,66],[584,30],[556,8]]),{ends:[14,50],blend:12})
 }
 for(const [w,l] of [[13,[[-365,-128],[-365,128]]],[13,[[-505,0],[-228,0]]],[10,[[-490,66],[-240,66]]],[10,[[-490,-66],[-240,-66]]],[10,[[-442,-118],[-442,118]]],[10,[[-290,-118],[-290,118]]]])P.road(w,l,{kind:'sunken',curve:false,grade:false})
 for(const [x,z,w,d,y] of [[62,0,18,38,6],[-560,408,62,24],[-470,424,48,20],[520,428,50,20],[-560,-412,62,24],[508,-430,56,20],[404,84,46,20,14],[404,-84,46,20,14],[-300,33,24,60,-20],[-440,-33,24,60,-20],
  [-250,404,86,60],[262,404,86,60],[-476,-424,98,66],[262,-406,88,62],[-250,-402,64,108]])pad(P,x,z,w,d,0,y)
 level(P);P.finish();secure(P)
 bridge(P)
 house(P,{x:62,z:0,yaw:-Math.PI/2,w:36,d:15,floors:3,name:'大橋管理所',skin:0xb9b3a2,trim:0x8d4a30,n:1})
 house(P,{x:-560,z:408,w:60,d:22,floors:2,name:'汐見魚市場',skin:0xa9b7b5,trim:0x2f6a78,n:2})
 house(P,{x:-470,z:424,w:44,d:17,floors:3,name:'港湾事務所',skin:0xc6bda8,trim:0x54646a,n:3})
 house(P,{x:520,z:428,w:46,d:17,floors:3,name:'海員会館',skin:0xb59a86,trim:0x6b3f33,n:4})
 house(P,{x:-560,z:-412,w:60,d:22,floors:2,name:'船具倉庫',skin:0xa7a08f,trim:0x7a4b2c,n:5})
 house(P,{x:508,z:-430,w:52,d:17,floors:3,name:'造船所本館',skin:0xb7b7ac,trim:0x3f5a66,n:6})
 house(P,{x:404,z:84,w:42,d:16,floors:3,name:'灯台資料館',skin:0xd1cdbf,trim:0x35607a,n:7})
 house(P,{x:404,z:-84,w:42,d:16,floors:3,name:'海洋観測所',skin:0xd1cdbf,trim:0x35607a,n:8})
 // Two drowned schools face each other across the plaza.
 house(P,{x:-300,z:33,yaw:Math.PI/2,w:54,d:15,floors:3,name:'水没した校舎',skin:0x86938a,trim:0x47584f,n:9})
 house(P,{x:-440,z:-33,yaw:Math.PI/2,w:54,d:15,floors:3,name:'水没した病棟',skin:0x86938a,trim:0x47584f,n:10})
 shed(P,{x:-250,z:404,w:82,d:56,h:30,name:'第二上屋',skin:0x8a989a,trim:0xb8642f})
 shed(P,{x:262,z:404,w:82,d:56,h:30,name:'冷蔵倉庫',skin:0x9aa6a3,trim:0x2f7388})
 shed(P,{x:-476,z:-424,w:94,d:60,h:32,name:'船体工場',skin:0x87918f,trim:0xb8642f,gw:34})
 shed(P,{x:262,z:-406,w:84,d:58,h:30,name:'艤装工場',skin:0x919c98,trim:0x2f7388})
 slipway(P,-250,-402)
 hulk(P,206,138,.5,92,-22,1);hulk(P,216,-134,-2.42,84,-22,-1)
 rig(P,-172,-150);barge(P,-172,152)
 for(const [x,s] of [[-430,1],[-168,1],[178,1],[352,1],[-370,-1],[190,-1],[356,-1],[560,-1]])gantry(P,x,s*331,s)
 for(const [x,z,w,ny,d,yaw] of [[-176,398,2,3,7,0],[-150,470,2,2,5,.2],[344,392,2,3,6,0],[364,468,3,2,4,-.1],[186,392,1,3,6,0],[-178,-396,2,3,7,0],[-560,-478,3,2,4,.1],[356,-398,2,3,7,0],[184,-470,2,2,5,.1],[-640,430,2,3,4,0],[610,-420,1,3,6,0],[-52,-46,1,2,4,.5],[-54,44,1,2,4,-.4],[468,40,1,2,3,.3],[468,-40,1,2,3,-.3]])if(!P.raid||Math.hypot(x+118,z-474)>60)stack(P,x,z,yaw,w,ny,d)
 lighthouse(P,556,0)
 // Drowned streets. Some roofs still break the surface.
 const land=q=>P.site.at(q.x,q.z)>3.4&&Math.abs(q.z)>300&&Math.abs(q.z)<640
 const town=q=>Math.abs(q.x+365)<152&&Math.abs(q.z)<136&&P.site.at(q.x,q.z)<-15
 for(const [x,z,w,d,h] of [[-405,36,20,24,31],[-325,-34,20,26,35],[-470,34,24,28,24],[-262,-32,24,28,26],[-404,96,26,24,18],[-326,96,24,26,40],[-404,-96,26,24,38],[-326,-98,24,24,17],[-474,96,22,26,36],[-258,98,22,26,20],[-474,-96,22,26,19],[-256,-96,22,26,37]])
  P.block(h>30?'flat':'ruin',x,z,w,d,h,0,{wet:true})
 P.line(500,0,r=>r()<.5?['mill',12+r()*8,12+r()*9,9+r()*9]:['ruin',11+r()*7,12+r()*7,9+r()*7],q=>town(q),4)
 P.line(1500,0,r=>{const k=r();return k<.46?['mill',18+r()*14,16+r()*12,10+r()*9]:k<.64?['flat',16+r()*10,14+r()*8,12+r()*12]:k<.8?['ruin',14+r()*10,14+r()*10,9+r()*10]:['cargo',12.4,9,6+3*Math.floor(r()*2)]},land,8)
 P.line(1100,1,r=>['home',8+r()*3,8.5+r()*3.5,6.4],land,4.6)
 for(const [x,z,w,d,h] of [[-86,-26,16,12,6],[-84,24,14,14,5],[84,40,16,10,5],[86,-42,14,12,6],[440,8,14,10,5],[430,-12,12,10,4],[-120,300,18,14,6],[118,-300,18,14,6]])P.block('rubble',x,z,w,d,h,x*.13)
 // Marksmen's posts for the automatic wingmen.
 P.perches.push([{x:0,z:330},{x:556,z:22}],[{x:0,z:-330},{x:556,z:-22}])
 P.forest=(x,z,h,m)=>h>7&&Math.abs(z)>470&&m<.9||h>9&&x>520&&m<.6
 return P
}
function bridge(P){
 const deck=44,W=30,put=o=>P.put({key:'cement',color:concrete,...o})
 for(const s of [-1,1]){
  const yaw=s>0?0:Math.PI
  put({x:0,z:s*326,w:92,d:15,y0:-26,y1:43.9,color:0x8c8e88,nav:true})
  put({x:0,z:s*216,w:W,d:222,y0:deck-2.6,y1:deck,key:'steel',color:0x4d5a60,nav:true})
  put({x:0,z:s*216,w:W-3,d:222,y0:deck,y1:deck+.05,key:'asphalt',color:0xaaaeb0,solid:false})
  for(let k=0;k<37;k++)put({x:0,z:s*(108+k*6),w:.4,d:3,y0:deck+.05,y1:deck+.08,key:'steel',color:0xe7dfb4,solid:false})
  for(const a of [-1,1]){
   put({x:a*(W/2-.4),z:s*216,w:.8,d:222,y0:deck,y1:deck+1.1,color:0xb0b1aa})
   put({x:a*(W/2-1.6),z:s*216,w:.3,d:222,y0:deck+.05,y1:deck+.09,key:'steel',color:0xe8e8dd,solid:false})
   put({x:a*(W/2-.8),z:s*216,w:1.4,d:222,y0:deck-7,y1:deck-6,key:'steel',color:0x5e6f72,solid:false})
   for(let k=0;k<22;k++){
    const z=s*(111+k*10)
    put({x:a*(W/2-.8),z,w:.8,d:.9,y0:deck-7,y1:deck-2.4,key:'steel',color:0x5e6f72,solid:false})
    P.deco.push({kind:'strut',a:[a*(W/2-.8),deck-6.6,z],b:[a*(W/2-.8),deck-2.6,z+s*10],r:.45,color:0x5e6f72})
   }
  }
  // The span that fell. It now joins the island to the roadway.
  const run=74,z=108-run/2
  P.put({x:0,z:s*z,w:W-3,d:run+2,yaw,k:(deck-6.4)/run,y0:(deck+6.4)/2-2.4,y1:(deck+6.4)/2,key:'asphalt',color:0x9da0a0,nav:true})
  for(const a of [-1,1])P.put({x:a*(W/2-2),z:s*z,w:.8,d:run-9,yaw,k:(deck-6.4)/run,y0:(deck+6.4)/2-.2,y1:(deck+6.4)/2+1,color:0xaaaaa2})
  // Towers stand in the channel on caissons and carry the cable saddles.
  const t=s*190
  put({x:0,z:t,w:74,d:32,y0:-36,y1:8,color:0x8b8d87})
  put({x:0,z:t,w:76,d:34,y0:6.4,y1:7.2,color:amber,key:'steel',solid:false})
  for(const a of [-1,1]){
   put({x:a*23,z:t,w:8,d:11,y0:8,y1:130,key:'steel',color:0x9c4a33})
   put({x:a*23,z:t,w:9.4,d:12.4,y0:8,y1:15,color:0x8b8d87})
   put({x:a*23,z:t,w:8.6,d:11.6,y0:128,y1:133,key:'steel',color:0x7d3a29})
   for(let y=20;y<126;y+=9)put({x:a*23,z:t,w:8.3,d:11.3,y0:y,y1:y+.5,key:'steel',color:0x7d3a29,solid:false})
   P.deco.push({kind:'lamp',x:a*23,y:134,z:t})
  }
  for(const [y0,y1] of [[33,39],[79,86],[119,126]]){
   put({x:0,z:t,w:39,d:8,y0,y1,key:'steel',color:0x94452f})
   put({x:0,z:t,w:39,d:8.4,y0:y1-.8,y1:y1+.1,key:'steel',color:0x7d3a29,solid:false})
  }
  for(const a of [-1,1]){
   P.deco.push({kind:'strut',a:[-19,88,t+a*3],b:[19,118,t+a*3],r:1.3,color:0x94452f},{kind:'strut',a:[19,88,t+a*3],b:[-19,118,t+a*3],r:1.3,color:0x94452f})
  }
  // Service lifts: water level to roadway, roadway to the crown.
  lift(P,17.2,s*173,44,126,4)
  put({x:12,z:s*180,w:14,d:10,y0:125,y1:125.98,key:'steel',color:0x5b6c70})
  put({x:26,z:s*171,w:22,d:7,y0:42.8,y1:43.96,key:'steel',color:0x5b6c70})
  lift(P,33,s*179,8,43.98,4)
 }
 // Main cables, still whole, with the hangers of the lost span swinging free.
 for(const a of [-1,1]){
  const x=a*21.5,pts=[]
  for(let i=0;i<=10;i++)pts.push([x,mix(50,131,(i/10)**1.35),430-240*i/10])
  for(let i=1;i<=24;i++){const u=i/24*2-1;pts.push([x,58+73*u*u,-190*u])}
  for(let i=1;i<=10;i++)pts.push([x,mix(131,50,1-(1-i/10)**1.35),-190-240*i/10])
  P.deco.push({kind:'cable',points:pts,r:.62,color:0x53626a})
  for(let z=-400;z<=400;z+=15){
   let i=1;while(i<pts.length-1&&pts[i][2]>z)i++
   const p=pts[i-1],q=pts[i],f=(z-p[2])/(q[2]-p[2]||1),y=p[1]+(q[1]-p[1])*f,az=Math.abs(z)
   if(az>322||Math.abs(az-190)<8)continue
   const low=az<108?y-(9+((z*7.3)%11+11)%11):44
   P.deco.push({kind:'strut',a:[x,y,z],b:[x-(low>44?0:a*6.6),low,z+(low>44?((z%4)-1.5):0)],r:.15,color:0x6c7a80,far:true})
  }
  P.put({x,z:436,w:9,d:20,y0:34,y1:52,key:'cement',color:0x8c8e88});P.put({x,z:-436,w:9,d:20,y0:34,y1:52,key:'cement',color:0x8c8e88})
 }
 for(const [z,x,yaw,t] of [[150,-7,.2,1],[232,6,-.1,0],[292,-6,.05,1],[-140,7,.3,0],[-226,-7,-.2,1],[-286,6,.12,1]])P.deco.push({kind:'truck',x,y:44.05,z,yaw,tone:t}),P.site.add({x,z,w:3,d:10.4,yaw,y0:44,y1:47.6})
}
function lighthouse(P,x,z){
 const y=P.site.at(x,z)
 pad(P,x,z,26,26,0,y);P.site.seal()
 P.reserve(x,z,34,34)
 const H=38
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+Math.PI/8
  if(i===6){P.put({x:x+Math.sin(a)*6,z:z+Math.cos(a)*6,w:5.1,d:.7,yaw:a,y0:y+3,y1:y+H,key:'cement',color:0xe9e6da});continue}
  P.put({x:x+Math.sin(a)*6,z:z+Math.cos(a)*6,w:5.1,d:.7,yaw:a,y0:y-3,y1:y+H,key:'cement',color:0xe9e6da})
 }
 for(const [a,b] of [[9,16],[25,32]])for(let i=0;i<8;i++){const q=i*Math.PI/4+Math.PI/8;P.put({x:x+Math.sin(q)*6.04,z:z+Math.cos(q)*6.04,w:5.2,d:.72,yaw:q,y0:y+a,y1:y+b,key:'cement',color:0xb0452f,solid:false})}
 lift(P,x,z,y+.02,y+H+.02,8)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+Math.PI/8,q={x:x+Math.sin(a)*7.8,z:z+Math.cos(a)*7.8,w:7,d:4.2,yaw:a}
  P.put({...q,y0:y+H-.8,y1:y+H,key:'cement',color:0xbfbdb2})
  P.put({x:x+Math.sin(a)*9.7,z:z+Math.cos(a)*9.7,w:8.1,d:.14,yaw:a,y0:y+H+.92,y1:y+H+1.06,key:'steel',color:0xdfe3dd})
  P.put({x:x+Math.sin(a-.39)*10.2,z:z+Math.cos(a-.39)*10.2,w:.16,d:.16,yaw:a,y0:y+H,y1:y+H+1.06,key:'steel',color:0xdfe3dd,solid:false})
  P.put({x:x+Math.sin(a-.39)*4,z:z+Math.cos(a-.39)*4,w:.35,d:.35,yaw:a,y0:y+H,y1:y+H+6,key:'steel',color:0x35434a})
 }
 P.deco.push({kind:'beacon',x,y:y+H+3.2,z},{kind:'cone',x,y:y+H+6,z,r:5.4,h:3.4,color:0xb0452f})
 P.boxes.push(turn({kind:'landmark',x,z,w:16,d:16,h:H,y,top:y+H,drawn:true},0))
 P.signs.push({x:x,z:z+7,y:y+4.4,w:5,h:1.2,yaw:0,text:'汐見埼灯台'})
}
// A cargo ship broken in two. Machines can shelter between its sides.
function hulk(P,x,z,yaw,len,y,end){
 const q=turn({x,z,w:32,d:len},yaw),put=(lx,lz,w,d,y0,y1,e={})=>P.put({...world(q,lx,lz),w,d,yaw,y0:y+y0,y1:y+y1,key:'panel',color:0x6b3c30,...e})
 for(const s of [-1,1]){
  put(s*15.4,3,1.4,len-6,0,31);put(s*15.45,3,1.5,len-6,20,24,{solid:false,color:0x33434a})
  put(s*12.6,3,4.4,len-8,30.2,31,{color:0x7a6d5e})
  for(let k=0;k<Math.floor(len/9);k++)put(s*14.2,-len/2+10+k*9,1.2,.8,0,30,{solid:false,color:0x50352c,key:'steel'})
 }
 put(0,3,31,len-6,0,1.2,{color:0x4d3a33})
 if(end>0){
  // Stern: accommodation block and funnel, with three floors to climb.
  put(0,len/2-13,30,1,1,31)
  P.site.near&&0
  const p=world(q,0,len/2-9)
  P.put({...p,w:31,d:19,yaw,y0:y+29,y1:y+31.2,key:'steel',color:0x6d6458})
  for(const [w,d,a,b] of [[26,15,31,35.6],[22,12,35.6,40],[18,10,40,44]]){
   P.put({...p,w,d,yaw,y0:y+a,y1:y+b,key:'cement',color:0xd2cfc2})
   P.put({...p,w:w+.16,d:d+.16,yaw,y0:y+a+1.7,y1:y+a+3.1,key:'steel',color:0x1d2c36,solid:false})
   P.put({...p,w:w+2.4,d:d+2.4,yaw,y0:y+b-.3,y1:y+b,key:'steel',color:0x8a8d86})
  }
  P.put({...world(q,0,len/2-9.5),w:5,d:4.4,yaw,y0:y+44,y1:y+53,key:'steel',color:0xb8592f});P.put({...world(q,0,len/2-9.5),w:5.1,d:4.5,yaw,y0:y+51,y1:y+53.1,key:'steel',color:0x23292d,solid:false})
  put(0,len/2-.6,32,1.2,0,31)
 }else{
  // Bow: a stepped wedge rising clear of the water.
  for(let i=0;i<5;i++)put(0,len/2-1+i*4,29-i*6,4.2,i*2.4,32+i*.8)
  put(0,len/2-9,30,17,30,31.4,{color:0x7a6d5e})
  put(0,len/2-4,1,1,31,45,{key:'steel',color:0xd8d2c0})
 }
 P.boxes.push(turn({kind:'ship',x,z,w:33,d:len,h:31,y,top:y+31,drawn:true,open:true},yaw))
 P.keep.push(turn({x,z,w:44,d:len+16},yaw))
}
function rig(P,x,z){
 for(const a of [-1,1])for(const b of [-1,1]){
  P.put({x:x+a*21,z:z+b*17,w:5,d:5,y0:-34,y1:20,key:'steel',color:0xc48a2e})
  P.deco.push({kind:'strut',a:[x+a*21,-22,z+b*17],b:[x-a*21,18,z+b*17],r:.7,color:0xb0792a})
 }
 P.put({x,z,w:58,d:46,y0:19,y1:22,key:'steel',color:0x5a6468})
 P.put({x,z,w:56,d:44,y0:22,y1:22.06,key:'pavement',color:0x9aa09e,solid:false})
 P.put({x,z,w:58.6,d:46.6,y0:20.8,y1:21.5,key:'steel',color:0xd39a35,solid:false})
 P.put({x:x-19,z:z-13,w:16,d:14,y0:22,y1:32,key:'panel',color:0xb8b5a5})
 P.put({x:x-19,z:z+15,w:10,d:8,y0:22,y1:26,key:'panel',color:0x9b4a33})
 P.deco.push({kind:'derrick',x:x+15,y:22,z:z-8,h:36,color:0xd39a35})
 for(const a of [-1,1])for(const b of [-1,1])P.site.add({x:x+15+a*5,z:z-8+b*5,w:1.4,d:1.4,y0:22,y1:40})
 P.boxes.push(turn({kind:'rig',x,z,w:58,d:46,h:22,y:-24,top:22,drawn:true,open:true},0));P.reserve(x,z,60,48)
}
function barge(P,x,z){
 const yaw=.22,q=turn({x,z,w:30,d:72},yaw),put=(lx,lz,w,d,y0,y1,e={})=>P.put({...world(q,lx,lz),w,d,yaw,y0,y1,key:'panel',color:0x4c5d63,...e})
 put(0,0,30,72,-3.4,3.2);put(0,0,30.6,72.6,1.2,2,{solid:false,color:0xb8592f,key:'steel'});put(0,0,28,70,3.2,3.26,{solid:false,key:'pavement',color:0x9aa09e})
 put(-6,-24,14,12,3.2,13,{color:0xc6c1b0});put(-6,-24,14.2,12.2,8.4,10.6,{solid:false,color:0x1d2c36,key:'steel'})
 put(4,14,9,9,3.2,11,{color:0xd39a35,key:'steel'})
 for(const [a,b] of [[-9,28],[-9,12],[9,30]])put(a,b,7,6,3.2,6.1,{color:0x9b4a33})
 const f=world(q,4,14),t=world(q,18,-38)
 for(const k of [-1,1])P.deco.push({kind:'strut',a:[f.x+k*2,11,f.z],b:[t.x,52,t.z],r:.7,color:0xd39a35})
 P.deco.push({kind:'strut',a:[t.x,52,t.z],b:[t.x,20,t.z],r:.14,color:ink})
 P.boxes.push(turn({kind:'ship',x,z,w:30,d:72,h:6,y:-3,top:3.2,drawn:true},yaw));P.keep.push(turn({x,z,w:36,d:80},yaw))
}
function gantry(P,x,z,s){
 const y=5,c=0x2f6f86,put=(lx,lz,w,d,y0,y1,e={})=>P.put({x:x+lx,z:z+lz*s,w,d,y0:y+y0,y1:y+y1,key:'steel',color:c,...e})
 for(const a of [-1,1]){
  for(const b of [-7,9])put(a*9,b,2,2.2,-6,38)
  put(a*9,1,1.6,18,25,27,{solid:false})
  for(const b of [-7,9])put(a*9,b,4.6,3.4,-6,2.4,{color:ink})
  put(a*3.2,-14,1,76,38,40.4)
  P.deco.push({kind:'strut',a:[x+a*9,y+2,z-7*s],b:[x+a*9,y+25,z+9*s],r:.5,color:c})
  P.deco.push({kind:'strut',a:[x+a*3.2,y+58,z+4*s],b:[x+a*3.2,y+40,z-48*s],r:.24,color:ink},{kind:'strut',a:[x+a*3.2,y+58,z+4*s],b:[x+a*3.2,y+40,z+22*s],r:.24,color:ink})
  P.deco.push({kind:'strut',a:[x+a*9,y+38,z+9*s],b:[x+a*3.2,y+58,z+4*s],r:.6,color:c},{kind:'strut',a:[x+a*9,y+38,z-7*s],b:[x+a*3.2,y+58,z+4*s],r:.6,color:c})
 }
 put(0,-7,20,1.8,36,38.4);put(0,9,20,1.8,36,38.4)
 put(0,15,8,9,40,45,{color:0xd8d4c4,key:'panel'});put(0,-34,6,5,36.2,38,{color:amber,solid:false})
 put(0,-34,.16,.16,16,36,{color:ink,solid:false});put(0,-34,11,2.4,14.4,15.2,{color:amber,solid:false})
 P.keep.push(turn({x,z:z+s,w:24,d:22},0))
}
// A hull on the stocks under a goliath crane. The far side's cover.
function slipway(P,x,z){
 const y=P.site.at(x,z),put=(lx,lz,w,d,y0,y1,e={})=>P.put({x:x+lx,z:z+lz,w,d,y0:y+y0,y1:y+y1,key:'panel',color:0x7b4334,...e})
 for(const s of [-1,1]){
  put(s*15,0,1.4,84,1.5,20);put(s*15.05,0,1.5,84,13,16,{solid:false,color:0x8d9a9b})
  for(let k=-4;k<=4;k++){put(s*13.9,k*10,1,1.2,0,24,{key:'steel',color:0x9b7b4c});put(s*17.6,k*10,.5,.5,0,22,{solid:false,key:'steel',color:steel})}
  put(s*17.4,0,3.2,80,10,10.3,{key:'steel',color:0x8a7a5a});put(s*17.4,0,3.2,80,17,17.3,{key:'steel',color:0x8a7a5a})
  for(const b of [-1,1])put(s*31,b*18,4,5,0,58,{key:'steel',color:0x2f6f86})
  put(s*31,0,2.4,34,40,43,{solid:false,key:'steel',color:0x2f6f86})
 }
 for(let k=-3;k<=3;k++)put(0,k*13,31,1,1,3,{key:'steel',color:0x9b7b4c})
 put(0,0,78,9,58,66,{key:'steel',color:0x35798f});put(0,0,78.4,9.4,61,62.4,{solid:false,key:'steel',color:amber})
 put(9,0,9,12,54,58,{color:0xd8d4c4});put(9,0,.2,.2,30,54,{solid:false,key:'steel',color:ink})
 P.signs.push({x,z:z+4.85,y:y+62,w:40,h:5.4,yaw:0,text:'汐 見 造 船',bg:'#2b6a80'},{x,z:z-4.85,y:y+62,w:40,h:5.4,yaw:Math.PI,text:'汐 見 造 船',bg:'#2b6a80'})
 P.boxes.push(turn({kind:'ship',x,z,w:36,d:86,h:20,y,top:y+20,drawn:true,open:true},0));P.reserve(x,z,74,112)
}

// ------------------------------------------------------------------ city
function city(meta){
 const n=noise(57),chan=z=>-142+15*Math.sin(z*.012)
 const P=new Plan(meta,(x,z)=>{
  const az=Math.abs(z)
  let h=2.5+3.4*n(x*.0068,z*.0068,2)
  const c=Math.abs(x-chan(z)),deep=1-smooth(285,400,az)
  h=mix(-10,h,1-deep*(1-smooth(15,24,c)))
  const e=Math.hypot((x-300)/130,z/138)
  h=mix(24+n(x*.02,z*.02),h,smooth(.78,1.03,e))
  return h+smooth(425,476,Math.abs(x))*(26+10*n(x*.02,z*.02))+smooth(478,518,az)*(26+10*n(x*.02,z*.02,2))
 })
 P.zone(-288,0,1.5,16);P.zone(0,0,3,18);P.zone(248,0,24,10)
 P.base(-30,432,0,3);P.base(30,-432,Math.PI,3)
 for(const s of [1,-1]){
  const m=l=>l.map(([x,z])=>[x,z*s]),j=s>0?0:1
  P.road(26,m([[s*-28,428],[s*-20,392],[s*-6,330],[0,240],[0,130],[0,46]]))
  P.road(15,m([[-410,152],[-250,146],[-142,152],[0,150],[104,158],[208,196],[300,204],[402,186]]))
  P.road(15,m([[-402,302-j*12],[-250,290],[-120,304],[0,296],[150,292],[262,306],[402,294]]))
  P.road(15,m([[-262,400],[-268,290],[-258,150],[-252,46]]))
  P.road(14,m([[184,402],[176,292],[190,206]]))
  P.road(13,m([[300,204],[330,176],[316,132],[286,92],[262,42]]),{ends:[4,24],blend:12});P.road(12,m([[284,88],[312,62],[318,18],[318,0]]),{blend:8})
  P.road(14,m([[402,400],[408,294],[402,186]]))
 }
 P.road(20,[[-248,0],[-190,0],[-142,0],[-96,0],[-44,0]])
 P.road(17,[[44,0],[92,0],[126,0]]);P.road(17,[[126,0],[168,0],[208,0]],{ends:[P.site.at(126,0),24],curve:false,blend:14})
 for(const [x,z,w,d,yaw=0] of [[-374,0,34,104],[-66,98,62,42],[50,98,52,38],[-68,-98,60,34],[50,-98,52,38],[344,0,20,92],[-64,226,56,18],[58,232,56,18],[-64,-228,56,18],[62,-230,56,18],[-200,222,62,86],[-200,-222,62,86],[284,250,96,56],[284,-250,96,56]])pad(P,x,z,w,d,yaw)
 level(P);P.finish();secure(P)
 transmitter(P)
 expressway(P)
 house(P,{x:-374,z:0,yaw:Math.PI/2,w:98,d:27,floors:3,fh:4.8,name:'灰原駅',skin:0xb6ab97,trim:0x5d4a3c,lobby:true,n:11})
 house(P,{x:-66,z:98,w:58,d:38,floors:4,name:'丸越百貨店',skin:0xc4b79d,trim:0x7c3d30,lobby:true,n:12})
 house(P,{x:50,z:98,w:48,d:34,floors:5,fh:3.6,name:'立体駐車場',skin:0x9a9c97,trim:0xc79a35,open:true,n:13})
 house(P,{x:-68,z:-98,w:56,d:30,floors:4,name:'灰原市役所',skin:0xb4b0a3,trim:0x4d5b5e,n:14})
 house(P,{x:50,z:-98,w:48,d:34,floors:4,name:'市民病院',skin:0xc6c7bd,trim:0x3c7567,n:15})
 house(P,{x:344,z:0,yaw:Math.PI/2,w:88,d:16,floors:3,name:'灰原北高校',skin:0xbdb6a4,trim:0x57635f,n:16})
 house(P,{x:-64,z:226,w:52,d:14,floors:4,fh:3.7,name:'一号棟',skin:0xb7ad9a,trim:0x77695b,n:17})
 house(P,{x:58,z:232,w:52,d:14,floors:4,fh:3.7,name:'二号棟',skin:0xb7ad9a,trim:0x77695b,n:18})
 house(P,{x:-64,z:-228,w:52,d:14,floors:4,fh:3.7,name:'三号棟',skin:0xb7ad9a,trim:0x77695b,n:19})
 house(P,{x:62,z:-230,w:52,d:14,floors:4,fh:3.7,name:'四号棟',skin:0xb7ad9a,trim:0x77695b,n:20})
 shed(P,{x:-200,z:222,w:58,d:82,h:30,name:'産業展示館',skin:0x9aa09a,trim:0x7c3d30})
 shed(P,{x:-200,z:-222,w:58,d:82,h:30,name:'中央市場',skin:0x929b97,trim:0x35624f})
 shed(P,{x:284,z:250,yaw:Math.PI/2,w:52,d:90,h:28,gh:23,name:'バス車庫',skin:0x8f9994,trim:0xb8862e})
 shed(P,{x:284,z:-250,yaw:Math.PI/2,w:52,d:90,h:28,gh:23,name:'車両工場',skin:0x8a9496,trim:0xb8642f})
 // Toppled offices: rough ramps from the street to roof height.
 fallen(P,146,226,.35,58,22);fallen(P,146,-226,Math.PI-.35,58,22)
 fallen(P,-322,214,-2.6,50,18);fallen(P,-322,-214,-.54,50,18)
 for(const s of [1,-1])for(const [x,z,yaw,l] of [[-404,38,.02,20],[-404,62,-.04,20],[-409,92,.2,20],[-413,24,0,20]])P.deco.push({kind:'train',x,y:P.site.at(x,z*s),z:z*s,yaw:yaw*s,l}),P.site.add({x,z:z*s,w:3,d:l,yaw:yaw*s,y0:P.site.at(x,z*s)-1,y1:P.site.at(x,z*s)+4})
 P.reserve(-408,0,28,250)
 // One continuous city: tall frames near the tower, low houses at the edge.
 const flat=q=>P.site.at(q.x,q.z)>-3&&Math.hypot((q.x-300)/130,q.z/138)>1.12&&Math.abs(q.z)<470&&Math.abs(q.x)<422
 const pick=(r,k)=>{const t=r();return t<.22?['tower',20*k+r()*12,20*k+r()*12,30+r()*28]:t<.58?['flat',20*k+r()*12,14*k+r()*8,15+r()*18]:t<.78?['mill',16*k+r()*12,15*k+r()*10,10+r()*11]:['ruin',18*k+r()*10,16*k+r()*10,13+r()*15]}
 P.line(1300,1,pick,q=>flat(q)&&Math.hypot(q.x,q.z)>66,8)
 P.line(1500,.68,(r,k)=>{const q=pick(r,k);q[3]*=.62;return q},flat,6)
 P.line(1700,1,r=>['home',8+r()*3,8.5+r()*3.5,6.4],flat,4.4)
 for(let i=0,k=0;i<1600&&k<70;i++){const r=P.rand,q=turn({x:r()*820-410,z:r()*900-450,w:8+r()*3,d:9+r()*3},Math.round(r()*4)*Math.PI/2+r()*.2);if(flat(q)&&P.free(q,4.4)&&P.bed(q).hi-P.bed(q).lo<3){P.block('home',q.x,q.z,q.w,q.d,6.4,q.yaw);k++}}
 for(let i=0,k=0;i<900&&k<26;i++){
  const r=P.rand,q=turn({x:r()*820-410,z:r()*900-450,w:9+r()*9,d:8+r()*7},r()*3)
  if(flat(q)&&P.free(q,4)){P.block('rubble',q.x,q.z,q.w,q.d,3+r()*3.6,q.yaw);k++}
 }
 for(const [x,z,w,d] of [[-46,44,14,9],[46,-44,14,9],[-300,46,16,9],[-262,-46,14,10],[214,44,12,9],[288,-46,14,9]])P.block('rubble',x,z,w,d,4.6,x*.2)
 for(const l of P.lanes)if(l.w>=14&&P.rand()<.62){
  const p=world(l,(P.rand()<.5?1:-1)*l.w*(.16+P.rand()*.2),(P.rand()-.5)*l.d),y=P.site.at(p.x,p.z)
  if(P.zones.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<40)||P.bases.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<70))continue
  P.props.push({kind:P.rand()<.16?'truck':'car',...p,y,yaw:l.yaw+(P.rand()-.5)*.9,tone:Math.floor(P.rand()*5)})
 }
 P.perches.push([{x:98,z:200},{x:300,z:60}],[{x:98,z:-200},{x:300,z:-60}])
 P.forest=(x,z,h,m)=>(Math.abs(x)>428||Math.abs(z)>482)&&m<1
 return P
}
function transmitter(P){
 const y=P.site.at(0,0),reach=h=>36*(1-h/152)**1.55+1.1
 P.deco.push({kind:'pylon',x:0,y,z:0,top:138,reach:[36,152,1.55,1.1]})
 for(let h=0;h<138;h+=6){
  const r=reach(h+3),w=Math.max(1.4,4.6-h*.026)
  for(const a of [-1,1])for(const b of [-1,1])if(r>2.4)P.site.add({x:a*r,z:b*r,w,d:w,y0:y+h-(h?0:4),y1:y+h+6})
 }
 for(const a of [-1,1])for(const b of [-1,1])P.put({x:a*36.6,z:b*36.6,w:11,d:11,yaw:0,y0:y-5,y1:y+2.6,key:'cement',color:0x8f918b})
 const F=42,G=86
 P.put({x:0,z:0,w:46,d:46,y0:y+F-2,y1:y+F,key:'steel',color:0x55646a})
 P.put({x:0,z:0,w:44,d:44,y0:y+F,y1:y+F+.05,key:'pavement',color:0xa4a8a4,solid:false})
 P.put({x:0,z:0,w:46.6,d:46.6,y0:y+F-1.5,y1:y+F-.7,key:'steel',color:0xb8592f,solid:false})
 for(const s of [-1,1]){P.put({x:0,z:s*22.8,w:46,d:.3,y0:y+F,y1:y+F+1.1,key:'steel',color:0x8b989b});P.put({x:s*22.8,z:0,w:.3,d:46,y0:y+F,y1:y+F+1.1,key:'steel',color:0x8b989b})}
 P.put({x:-9,z:-8,w:12,d:12,y0:y+F,y1:y+F+4,key:'panel',color:0xb8b5a5})
 // Observation room: glass is gone, only the frame and the parapet remain.
 P.put({x:0,z:0,w:26,d:26,y0:y+G-1.4,y1:y+G,key:'steel',color:0x55646a})
 P.put({x:0,z:0,w:28,d:28,y0:y+G+4.6,y1:y+G+5.6,key:'steel',color:0x9c4a33})
 for(const s of [-1,1]){
  P.put({x:0,z:s*12.8,w:26,d:.4,y0:y+G,y1:y+G+1.05,key:'panel',color:0xc2bfae});P.put({x:s*12.8,z:0,w:.4,d:26,y0:y+G,y1:y+G+1.05,key:'panel',color:0xc2bfae})
  for(let i=-2;i<=2;i++){P.put({x:i*6.3,z:s*12.8,w:.5,d:.5,y0:y+G,y1:y+G+4.7,key:'steel',color:0x3b484e});P.put({x:s*12.8,z:i*6.3,w:.5,d:.5,y0:y+G,y1:y+G+4.7,key:'steel',color:0x3b484e})}
 }
 lift(P,0,-19.4,y+.04,y+F+.04,4);lift(P,9.4,8.6,y+F+.05,y+G+.04,4)
 P.signs.push({x:0,z:23.2,y:y+F+3.4,w:26,h:4.6,yaw:0,text:'灰原放送塔',bg:'#7c2f22'},{x:0,z:-23.2,y:y+F+3.4,w:26,h:4.6,yaw:Math.PI,text:'灰原放送塔',bg:'#7c2f22'})
 for(const s of [-1,1])P.put({x:0,z:s*23.05,w:27,d:.24,y0:y+F+.9,y1:y+F+5.9,key:'steel',color:ink,solid:false})
 P.landmark={x:0,z:0}
}
function expressway(P){
 const Y=26,W=20
 for(const s of [1,-1]){
  const pts=[[112,372],[112,262],[98,140],[98,16]].map(([x,z])=>({x,z:z*s}))
  const lo=P.site.at(pts[0].x,pts[0].z)
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],len=Math.hypot(b.x-a.x,b.z-a.z),yaw=Math.atan2(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2
   const k=i===1?(Y-lo)/len:0,mid=i===1?(Y+lo)/2:Y,q=turn({x,z,w:W,d:len},yaw)
   P.put({x,z,w:W,d:len+(i===1?.6:1.8),yaw,k,y0:mid-1.7,y1:mid,key:'cement',color:0x9b9c96})
   P.put({x,z,w:W-2.6,d:len+.4,yaw,k,y0:mid,y1:mid+.06,key:'asphalt',color:0xaaaeb0,solid:false})
   for(const t of [-1,1]){
    const p=world(q,t*(W/2-.4),0)
    P.put({...p,w:.8,d:len,yaw,k,y0:mid-.3,y1:mid+1.05,key:'cement',color:0xb3b3ab})
    P.put({...world(q,t*(W/2-1.7),0),w:.24,d:len,yaw,k,y0:mid+.07,y1:mid+.1,key:'steel',color:0xe6e4d6,solid:false})
   }
   for(let u=-len/2+4;u<len/2;u+=9){const p=world(q,0,u);P.put({...p,w:.26,d:4,yaw,k,y0:mid+k*u+.07,y1:mid+k*u+.1,key:'steel',color:0xe6d9a0,solid:false})}
   for(let u=i===1?-len/2+44:-len/2+10;u<len/2;u+=34){
    const p=world(q,0,u),top=mid+k*u-1.6
    P.put({...p,w:4.4,d:3.4,yaw,y0:P.site.at(p.x,p.z)-4,y1:top-2,key:'cement',color:0x8f918b})
    P.put({...p,w:W-2,d:3.8,yaw,y0:top-2.2,y1:top+.1,key:'cement',color:0x8f918b,solid:false})
    P.keep.push(turn({x:p.x,z:p.z,w:12,d:12},yaw))
   }
   // Fill under the ramp where nothing can fit.
   if(i===1){const p=world(q,0,-len/2+18);P.put({...p,w:W-.6,d:36,yaw,k,y0:mid+k*(-len/2+18)-9,y1:mid+k*(-len/2+18)-1.6,key:'cement',color:0x8f918b})}
   P.keep.push(turn({x,z,w:W+3,d:len},yaw));P.decks.push({x,z,w:W,d:len,yaw,c:Math.cos(yaw),s:Math.sin(yaw),y:Y})
  }
  P.put({x:98,z:s*9,w:W-3,d:15,yaw:s>0?0:Math.PI,k:.95,y0:16.4,y1:18.4,key:'cement',color:0x8f918b})
 }
 for(const [x,z,yaw,t] of [[101,70,.2,1],[95,118,-.1,0],[95,-64,.1,1],[102,-126,.3,0]])P.deco.push({kind:'truck',x,y:Y+.05,z,yaw,tone:t}),P.site.add({x,z,w:3,d:10.4,yaw,y0:Y,y1:Y+3.6})
}
function fallen(P,x,z,yaw,len,rise){
 const y=P.site.at(x,z),k=rise/len
 pad(P,x,z,24,len,yaw,y);P.site.seal()
 const put=(e,s)=>P.put({x,z,yaw,k,...e,solid:s})
 put({w:19,d:len,y0:y+rise/2-11,y1:y+rise/2,key:'worn',color:0xb3ab9c},true)
 put({w:18,d:len-1,y0:y+rise/2,y1:y+rise/2+.07,key:'cement',color:0xa8a69c},false)
 const q=turn({x,z,w:19,d:len},yaw)
 const e=world(q,0,len/2+8)
 P.block('ruin',e.x,e.z,23,16,rise+.6,yaw)
 P.put({...world(q,0,len/2-3),w:18,d:9,yaw,y0:y-3,y1:y+rise-7,key:'gravel',color:0x99958b})
 for(let i=0;i<4;i++)P.put({...world(q,(i%2?1:-1)*(3+i),-len/2+8+i*12),w:.6,d:len/5,yaw,k,y0:y+k*(-len/2+8+i*12)+rise/2,y1:y+k*(-len/2+8+i*12)+rise/2+.8,key:'cement',color:0x8f8d84,solid:false})
 P.boxes.push(turn({kind:'fallen',x,z,w:19,d:len,h:rise,y,top:y+rise,drawn:true},yaw));P.keep.push(turn({x,z,w:24,d:len+20},yaw))
}

// ---------------------------------------------------------------- upland
function upland(meta){
 const n=noise(83)
 const P=new Plan(meta,(x,z)=>{
  const az=Math.abs(z),r=Math.hypot(x,z)
  let h=6+5*n(x*.0075,z*.0075,3)+1.2*n(x*.03,z*.03,2)
  // Works valley to the west, tableland to the east.
  h=mix(-4,h,smooth(.8,1.25,Math.max(Math.abs(x+345)/108,az/150)))
  const e=Math.hypot((x-372)/132,z/148)+.035*n(x*.03,z*.03)
  h=mix(60+1.5*n(x*.02,z*.02),h,smooth(.8,1.02,e))
  // The bowl and its rim.
  if(r<250){
   const rim=r<92?14+30*smooth(36,96,r):mix(44,h,smooth(124,238,r))
   h=r<92?rim:Math.max(h,rim)
  }
  for(const s of [-1,1]){
   const d=Math.hypot(x-172,z-s*322)+4*n(x*.05,z*.05);h=Math.max(h,mix(46,-20,smooth(34,82,d)))
   const g=Math.hypot(x+186,(z-s*196)*.8)+7*n(x*.04,z*.04);h=Math.max(h,mix(30,-20,smooth(16,72,g)))
   const w=Math.hypot(x+470,(z-s*262))+7*n(x*.04,z*.04);h=Math.max(h,mix(40,-20,smooth(24,92,w)))
  }
  return h+smooth(488,556,Math.abs(x))*(70+26*n(x*.02,z*.02,2))+smooth(548,598,az)*(60+24*n(x*.02,z*.02,2))
 })
 P.zone(-345,0,-4,10);P.zone(0,0,14,4);P.zone(338,0,60,6)
 P.base(0,506,0,7);P.base(0,-506,Math.PI,7)
 for(const s of [1,-1]){
  const m=l=>l.map(([x,z])=>[x,z*s])
  P.road(16,m([[0,482],[0,400],[0,320],[0,238]]),{kind:'snow'})
  P.road(16,m([[0,238],[0,190],[0,132],[0,108],[0,70],[0,42]]),{kind:'snow',blend:10})
  P.road(14,m([[-6,482],[-112,452],[-236,372],[-312,262],[-345,150],[-345,56]]),{kind:'snow'})
  P.road(14,m([[6,482],[130,462],[268,424],[352,372],[402,300]]),{kind:'snow'})
  P.road(14,m([[402,300],[408,230],[392,160],[366,96],[340,42]]),{kind:'snow',ends:[P.site.at(402,300*s),60],blend:16})
  P.road(12,m([[84,476],[150,440],[196,404],[196,366],[172,330]]),{kind:'snow',ends:[P.site.at(84,476*s),46],blend:12})
 }
 P.road(14,[[-286,0],[-232,0],[-176,0],[-128,0],[-106,0],[-70,0],[-42,0]],{kind:'snow',blend:10})
 P.road(14,[[42,0],[70,0],[106,0],[130,0],[176,0],[222,0]],{kind:'snow',blend:10})
 const rimAt=a=>[Math.cos(a)*112,Math.sin(a)*112]
 const [ax,az]=rimAt(1.13),[bx,bz]=rimAt(1.13+Math.PI)
 for(const [x,z,w,d,yaw,y] of [[-345,0,126,108,0,-4],[418,0,18,60,0,60],[-448,72,20,48,0],[-448,-72,20,48,0],[-62,384,56,62,0],[-62,-384,56,62,0],[96,-400,48,18,0],[92,404,48,18,0]])pad(P,x,z,w,d,yaw,y,9)
 level(P);P.finish();secure(P)
 works(P,-345,0);telescope(P)
 house(P,{x:ax,z:az,yaw:-1.13+Math.PI/2,w:38,d:13,floors:3,name:'観測員宿舎',skin:0xc9cfcf,trim:0x9c4a33,n:21})
 house(P,{x:bx,z:bz,yaw:-1.13-Math.PI/2,w:38,d:13,floors:3,name:'電波管制棟',skin:0xc9cfcf,trim:0x35607a,n:22})
 house(P,{x:418,z:0,yaw:Math.PI/2,w:56,d:15,floors:3,name:'山頂観測所',skin:0xbfc6c6,trim:0x9c4a33,n:23})
 house(P,{x:-448,z:72,yaw:Math.PI/2,w:44,d:15,floors:3,name:'製錬所事務棟',skin:0xb2aea2,trim:0x6b4a38,n:24})
 house(P,{x:-448,z:-72,yaw:Math.PI/2,w:44,d:15,floors:3,name:'分析棟',skin:0xb2aea2,trim:0x47616b,n:25})
 house(P,{x:92,z:404,w:44,d:15,floors:2,name:'山麓駅',skin:0xb59f86,trim:0x5d4a3c,n:26})
 house(P,{x:96,z:-400,w:44,d:15,floors:2,name:'除雪基地',skin:0xb7b7ac,trim:0xb8862e,n:27})
 shed(P,{x:-62,z:384,w:52,d:56,h:29,name:'第一車両庫',skin:0xa3adb0,trim:0xb8862e})
 shed(P,{x:-62,z:-384,w:52,d:56,h:29,name:'第二車両庫',skin:0xa3adb0,trim:0x9c4a33})
 for(const s of [1,-1]){
  gallery(P,[-250,356*s],[-306,272*s],s)
  dome(P,392,s*72,15);dome(P,316,s*78,9)
  // Inclined access for pilots on the tableland's sheer face.
  const x=238,z=s*30,lo=P.site.at(x-6,z)
  lift(P,x-6,z,lo+.06,60.4,4);P.put({x:x+8,z,w:26,d:5,y0:59.4,y1:60.3,key:'steel',color:0x5b6c70});P.keep.push(turn({x,z,w:34,d:14},0))
 }
 const open=q=>{const {lo,hi}=P.bed(q);return hi-lo<4.5&&Math.hypot(q.x,q.z)>150&&Math.abs(q.z)<540&&Math.abs(q.x)<480}
 for(const [x,z,w,d,h,k] of [[-262,62,24,20,18,'mill'],[-262,-62,24,20,18,'mill'],[-300,112,30,22,14,'mill'],[-398,118,26,24,20,'mill'],[-300,-112,30,22,14,'mill'],[-398,-118,26,24,20,'mill'],[300,-30,14,12,8,'lab'],[300,30,14,12,8,'lab']])P.block(k,x,z,w,d,h)
 P.line(620,1,r=>{const k=r();return k<.4?['lab',18+r()*12,14+r()*8,8+r()*6]:k<.7?['mill',16+r()*12,16+r()*8,10+r()*8]:['cargo',12.4,9,6]},open,10)
 for(const [x,z,w,ny,d,yaw] of [[-372,34,1,2,3,.3],[-318,-34,1,2,3,.3],[-300,30,1,2,3,-.2],[-390,-30,1,2,3,-.2]])stack(P,x,z,yaw,w,ny,d)
 for(let i=0,k=0;i<3000&&k<64;i++){
  const r=P.rand,q=turn({x:r()*980-490,z:r()*1080-540,w:7+r()*13,d:7+r()*12},r()*3)
  if(Math.hypot(q.x,q.z)<150||!P.free(q,9))continue
  P.block('rock',q.x,q.z,q.w,q.d,5+r()*13,q.yaw);k++
 }
 for(const [x,z] of [[-34,-52],[36,52],[-56,30],[56,-30]])P.block('wreckage',x,z,15,8,6,x*.4)
 P.perches.push([{x:172,z:322},{x:0,z:118}],[{x:172,z:-322},{x:0,z:-118}])
 P.forest=(x,z,h,m)=>m<.62&&Math.hypot(x,z)>140&&h<62&&h>-2&&!(x<-250&&x>-440&&Math.abs(z)<140)
 return P
}
// The refinery hall. Objective A is on its casting floor.
function works(P,x,z){
 const q=shed(P,{x,z,w:122,d:104,h:42,gates:'fblr',gw:34,gh:28,name:'白嶺製錬所',skin:0x7d8887,trim:0xb8642f,key:'panel',catwalk:true})
 const y=q.y,put=(lx,lz,w,d,y0,y1,e={})=>P.put({x:x+lx,z:z+lz,w,d,y0:y+y0,y1:y+y1,key:'steel',color:steel,...e})
 for(const s of [-1,1]){
  // Furnaces in opposite corners leave crossing lines of advance.
  put(s*38,s*30,17,15,0,17,{color:0x6b4a3b,key:'panel'});put(s*38,s*30,13,11,17,27,{color:0x54463f});put(s*38,s*30-7.6*s,7,.3,3,8,{color:0xff8a3c,key:'light',solid:false})
  put(-s*40,s*32,20,8,0,7,{color:0x5e6a6c,key:'panel'});put(-s*36,s*24,8,8,0,4.4,{color:0x8b7a58})
  put(0,s*20,112,2.4,33.4,35.6,{solid:false,color:amber});put(s*24,0,6,40,34,36.4,{solid:false,color:0x9c7a35})
  for(const a of [-1,1]){
   const cx=x+a*22,cz=z+s*62
   P.put({x:cx,z:cz,w:8,d:8,y0:y-4,y1:y+68,key:'cement',color:0x9a8f82});P.deco.push({kind:'stack',x:cx,y:y,z:cz,r:4.6,h:74})
   P.keep.push(turn({x:cx,z:cz,w:14,d:14},0))
  }
 }
 P.landmarks=[q]
}
function telescope(P){
 const y=14
 P.deco.push({kind:'dish',x:0,z:0,r0:41,r1:94})
 P.put({x:0,z:0,w:30,d:30,yaw:Math.PI/4,y0:y+61,y1:y+65,key:'steel',color:0x66757a})
 P.put({x:0,z:0,w:31,d:31,yaw:Math.PI/4,y0:y+62.4,y1:y+63.4,key:'steel',color:0xb8592f,solid:false})
 P.put({x:0,z:0,w:28,d:28,yaw:Math.PI/4,y0:y+65,y1:y+65.06,key:'pavement',color:0xc3cbcd,solid:false})
 P.put({x:0,z:0,w:9,d:9,yaw:0,y0:y+50,y1:y+61,key:'panel',color:0xd6dad6})
 P.put({x:0,z:0,w:4,d:4,yaw:0,y0:y+42,y1:y+50,key:'steel',color:0x46545a})
 P.deco.push({kind:'lamp',x:0,y:y+41.4,z:0})
 for(const a of [-1,1])for(const b of [-1,1]){
  const px=a*98,pz=b*98,g=P.site.at(px,pz)
  P.put({x:px,z:pz,w:14,d:14,yaw:Math.PI/4,y0:g-14,y1:g+7,key:'cement',color:0xa7aba6})
  P.put({x:px,z:pz,w:6.4,d:6.4,yaw:Math.PI/4,y0:g+7,y1:128,key:'cement',color:0xc7ccc9})
  P.put({x:px,z:pz,w:8,d:8,yaw:Math.PI/4,y0:122,y1:130,key:'steel',color:0xb8592f})
  for(const t of [62,82,102])P.put({x:px,z:pz,w:6.7,d:6.7,yaw:Math.PI/4,y0:t,y1:t+2.4,key:'steel',color:0xb8592f,solid:false})
  P.deco.push({kind:'lamp',x:px,y:131.5,z:pz})
  for(const o of [-2,2])P.deco.push({kind:'cable',points:Array.from({length:9},(_,i)=>{const u=i/8;return [mix(px,a*14,u)+o*b*(1-u),mix(127,y+65,u)-9*Math.sin(u*Math.PI)*(1-u*.4),mix(pz,b*14,u)-o*a*(1-u)]}),r:.42,color:0x55656b})
  P.deco.push({kind:'cable',points:[[px,127,pz],[px+a*30,70,pz+b*30],[px+a*52,P.site.at(px+a*52,pz+b*52),pz+b*52]],r:.42,color:0x55656b})
  P.keep.push(turn({x:px,z:pz,w:22,d:22},0))
 }
 // Open ride from the rim up to the receiver, by way of two gantries.
 for(const s of [-1,1]){
  const x=s*97,z=-s*52,g=P.site.floor(x,z)
  lift(P,x,z,g+.04,g+34,5)
  P.keep.push(turn({x,z,w:9,d:9},0))
 }
 P.landmark={x:0,z:0}
}
function dome(P,x,z,r){
 const y=P.site.at(x,z)
 P.put({x,z,w:r*1.9,d:r*1.9,yaw:.4,y0:y-3,y1:y+r*.5,key:'cement',color:0xb6bcba})
 P.site.add({x,z,w:r*1.5,d:r*1.5,yaw:.4,y0:y,y1:y+r*1.3})
 P.deco.push({kind:'dome',x,y:y+r*.42,z,r})
 P.boxes.push(turn({kind:'dome',x,z,w:r*2,d:r*2,h:r*1.4,y,top:y+r*1.4,drawn:true},.4));P.keep.push(turn({x,z,w:r*2+6,d:r*2+6},.4))
}
// Avalanche shelter over the valley road: hard cover from above.
function gallery(P,[ax,az],[bx,bz],s){
 const len=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,q=turn({x,z,w:32,d:len},yaw)
 const y=P.site.at(x,z),put=(lx,lz,w,d,y0,y1,e={})=>P.put({...world(q,lx,lz),w,d,yaw,y0:y+y0,y1:y+y1,key:'cement',color:0x9fa5a3,...e})
 put(0,0,34,len,25,27.6);put(0,0,35,len+1,27.6,29,{color:0xe4ecf4,key:'soil',solid:false})
 put(-s*15.4,0,2,len,-8,25)
 for(let i=0;i<=Math.round(len/13);i++)put(s*15.4,-len/2+1.5+i*(len-3)/Math.round(len/13),2.2,2.4,-8,25)
 put(s*15.4,0,1,len,-6,1.1)
 for(const t of [-1,1])put(0,t*(len/2-.4),35,.8,22.4,25,{color:0xb8592f,key:'steel',solid:false})
 for(let i=0;i<5;i++)put(-s*14.2,-len/2+8+i*(len-16)/4,.2,3,14,14.4,{color:0xffe3ad,key:'light',solid:false})
 P.boxes.push(turn({kind:'gallery',x,z,w:34,d:len,h:28,y,top:y+29,drawn:true,open:true},yaw))
}
// Open-fronted hangars behind each start line.
function depot(P){
 for(const [side,b] of P.bases.entries()){
  const accent=side?0xff6844:0x48f2e7,y=b.y,put=(lx,lz,w,d,y0,y1,e={})=>P.put({...world(b,lx,lz),w,d,yaw:b.yaw,y0:y+y0,y1:y+y1,key:'panel',color:0x5d6c74,...e})
  put(0,46,118,2,-6,26);put(0,34,120,26,25,27.4,{color:0x465259})
  put(0,20.8,120,1.2,22.6,25,{color:0x37444b,key:'steel'});put(0,20.1,112,.2,23.4,23.9,{color:accent,key:'light',solid:false})
  for(let i=0;i<=5;i++){const x=(i-2.5)*23;put(x,34,2.2,24,-6,25,{color:0x4b5960});put(x,20.4,2.4,.6,0,22.6,{color:side?0xa8472f:0x2f7f86,key:'steel'})}
  for(let i=-2;i<=2;i++){put(i*23,40,11,.5,18,18.4,{color:0xfff0c8,key:'light',solid:false});put(i*23,0,15,.5,.06,.1,{color:accent,key:'steel',solid:false});put(i*23-7.4,4,.5,15,.06,.1,{color:accent,key:'steel',solid:false});put(i*23+7.4,4,.5,15,.06,.1,{color:accent,key:'steel',solid:false})}
  P.signs.push({...world(b,0,19.9),y:y+24,w:26,h:2.4,yaw:b.yaw+Math.PI,text:side?'RED  HQ':'BLUE  HQ',bg:side?'#7c2f22':'#12505a'})
  P.boxes.push({...turn({...world(b,0,34),w:120,d:26,h:27,y,top:y+27,kind:'depot',drawn:true,open:true},b.yaw)})
 }
}
export const builders=[strait,city,upland].map(f=>m=>{const P=f(m);depot(P);P.site.seal();return P})
