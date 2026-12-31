// Distances in metres. Blue starts in the south, red in the north.
import {builders} from './sites.js'
import {Flow} from './flow.js'
import {gate,DOORS} from './vault.js'
// How far in front of a doorway a machine is left standing.
export const PARK=17
export const RANGE=340,RADIUS=32,TARGET=200,LIMIT=300
export const fields=[
 {safes:[[-118,474,Math.PI],[110,-475,0]],name:'汐見大橋',en:'SHIOMI STRAIT',terrain:'海峡と沈んだ街',brief:'機体のまま海へ潜れる。A は海底の広場、B は崩れた大橋の下、C は灯台の岬。橋の上と灯台が狙撃場所。',heist:'保管庫は、それぞれの本部の左前にある。海に潜って渡れば見つかりにくい。大橋の上からは対岸を狙える。',mark:'大橋の主塔',x:750,z:750,cell:7.5,sea:0,color:'#7fdcf0',tint:0xffead0,haze:0xb4ccd6,fog:.0017,sky:0xffffff},
 {safes:[[-205,385,Math.PI],[210,-400,0]],name:'灰原市街',en:'HAIBARA CITY',terrain:'廃墟の地方都市',brief:'A は駅前、B は放送塔の真下、C は高台の校庭。駅や百貨店には徒歩で入れる。高架道路は機体で上がれる。',heist:'保管庫は、それぞれの本部の左前にある。ビルの陰を伝って近づこう。高架道路は機体で上がれる。',mark:'灰原放送塔',x:480,z:520,cell:8,color:'#ffc98a',tint:0xffdfb4,haze:0xc9b8a0,fog:.0022,sky:0xffe9cf},
 {safes:[[50,300,Math.PI],[-50,-300,0]],name:'白嶺高地',en:'HAKUREI HEIGHTS',terrain:'雪山と電波望遠鏡',brief:'A は製錬所の中、B は巨大望遠鏡の皿の底、C は断崖の上。どの拠点も高台から狙える。',heist:'保管庫は、それぞれの本部の右前にある。本部から遠く、守りに戻るのに時間がかかる。高台から周りを狙える。',mark:'電波望遠鏡',x:560,z:600,cell:8,color:'#bcd4ff',tint:0xe6efff,haze:0xc6d5e2,fog:.0019,sky:0xe8f0fb}
]
export function spawn(map,side,n,returning=false){
 const b=map.bases[side],x=[0,-22,22,-44,44][n],z=returning?-17:0
 return {x:b.x+x*b.c+z*b.s,z:b.z+z*b.c-x*b.s,yaw:b.yaw}
}
const layouts=[]
// The data raid is fought on the same ground with the two vaults added.
export function layout(index,raid=false){
 const id=index+(raid?fields.length:0)
 return layouts[id]??=builders[index]({...fields[index],index,id,raid})
}
export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const flows=new WeakMap()
export function navigation(map){
 if(flows.has(map))return flows.get(map)
 const flow=new Flow(map)
 // Prepare the objectives while the loading screen is still up.
 // In the data raid these are the places in front of the vault doors where a machine can stand.
 if(map.raid)map.parks=map.vaults.map(q=>DOORS.map((_,n)=>{const g=gate(q,n,PARK),k=flow.open(g.x,g.z),i=k%flow.w;return {x:flow.cx(i),z:flow.cz((k-i)/flow.w)}}))
 for(const z of map.raid?map.parks.flat():map.zones)flow.to(z)
 const near=(from,p)=>distance(from,p)<46&&map.site.ray({x:from.x,y:Math.max(from.y??-1e4,map.site.at(from.x,from.z))+4,z:from.z},
  (()=>{const y=map.site.at(p.x,p.z)+4,dx=p.x-from.x,dy=y-Math.max(from.y??-1e4,map.site.at(from.x,from.z))-4,dz=p.z-from.z,l=Math.hypot(dx,dy,dz)||1;return {x:dx/l,y:dy/l,z:dz/l}})(),distance(from,p))>=distance(from,p)-.5
 const out={flow,next:(from,index)=>near(from,map.zones[index])?map.zones[index]:flow.next(from,map.zones[index]),toward:(from,p)=>near(from,p)?p:flow.next(from,p)}
 flows.set(map,out)
 return out
}
// The nearest doorway, for the on-foot guide marker.
export function closestDoor(map,p){
 let best=60,out=null
 for(const e of map.doors){const d=Math.hypot(p.x-e.x,p.z-e.z);if(d<best&&Math.abs(e.y-p.y)<8){best=d;out=e}}
 return out&&{...out,d:best}
}
export const inside=(map,p)=>map.halls.find(h=>map.site.over(h,p.x,p.z,-.2)&&p.y>h.y-1&&p.y<h.top+.5)
