// Data raid. Each side keeps its data in a sealed vault whose doors were made for people, so a
// machine can only bring its pilot to the doorstep. Whoever reads the other side's data to the
// end wins there and then. Only the host moves the reading, the sentries and the doors.
import {v,up,clamp} from './parts.js'
import {distance} from './fields.js'
import {gate,where,guide,target,steps,links,gateKey,DOORS} from './vault.js'
import {switchSidearm} from './foot.js'
import {recordHit,confirm} from './incoming.js'
import {felled,scoutInput} from './hunt.js'
export const MATCH=420,OPEN=75,BOLD=105,TAKE=18,STAGES=3,REACH=3.4,BLOCK=6.5,KEEPOUT=9
export const GUN={hp:55,reach:17,lock:.75,rate:.25,damage:5,rebuild:35}
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const quiet=Object.freeze({x:0,z:0,yaw:0,pitch:0,fire:false,boost:false})
const alive=c=>c.me.hp>0||c.foot&&c.pilot.hp>0

export const vaultZones=map=>map.vaults.map(q=>({key:q.name,x:q.x,z:q.z,y:q.y,side:q.side,vault:q,owner:q.side,loader:-1,resetAt:0,meter:0,contested:false,inside:[[],[]],alarm:-9,
 guns:q.posts.map(o=>({sentry:true,drone:true,p:v(o.x,o.y,o.z),vel:v(),yaw:o.yaw,rest:o.yaw,pitch:-.2,hp:GUN.hp,max:GUN.hp,side:q.side,lock:0,next:0,back:0}))}))
export const lift=b=>clamp((b.time-OPEN)/1.6)
// The shutters roll up into the lintel. Their solids belong to the map, so each match closes them first.
export function shutters(b){
 const k=lift(b)
 for(const q of b.map.vaults)if(q.lift!==k){q.lift=k;for(const g of q.gates)g.y0=g.lo=g.y1-2.9*(1-k)}
}
// Who is inside which vault.
export function census(b){
 for(const z of b.zones){
  z.inside[0].length=z.inside[1].length=0
  for(const c of b.controllers)if(c.foot&&c.pilot.hp>0&&where(z.vault,c.pilot.p)>=0)z.inside[c.me.side].push(c.me)
 }
}
// The building reports every intruder to its owners.
export const exposed=(b,e)=>!!e.pilot&&e.hp>0&&where(b.map.vaults[1-e.side],e.p)>=0
// Pilots on foot need room at the doors.
export function perimeter(b){
 for(const q of b.map.vaults){
  q.steps??=DOORS.map((_,n)=>gate(q,n,0))
  for(const m of b.all){
   if(!m.hp||Math.abs(m.p.y-q.y)>6)continue
   for(const g of q.steps){
    const x=m.p.x-g.x,z=m.p.z-g.z,d=Math.hypot(x,z);if(d>=KEEPOUT||d<.01)continue
    m.p.x=g.x+x/d*KEEPOUT;m.p.z=g.z+z/d*KEEPOUT
    const into=Math.min(0,(x*m.vel.x+z*m.vel.z)/d);m.vel.x-=x/d*into;m.vel.z-=z/d*into
   }
  }
 }
}
// ---- the reading and the sentries ----------------------------------------------
const say=(b,text)=>b.local.emit('status',text)
export function raidStep(b,dt){
 const t=b.time;shutters(b);census(b)
 if(t>=OPEN&&!b.unsealed){b.unsealed=true;say(b,'保管庫の扉が開いた');for(const q of b.map.vaults)b.local.emit('gate',v(q.x,q.y+8,q.z))}
 for(const z of b.zones){
  const foe=1-z.side,raiders=z.inside[foe],core=z.vault.core
  if(raiders.length){
   if(t>z.alarm){
    if(z.side===b.side){say(b,'警報　敵パイロットが保管庫に侵入');b.local.emit('alarm')}
    else if(raiders.includes(b.local.me))say(b,'侵入警報　守備隊が来る前に奪え')
   }
   z.alarm=t+4
  }
  const by=(m,r)=>{const p=b.controllers[m.id].pilot;return Math.abs(p.p.y-core.y)<1.2&&distance(p.p,core)<r}
  const takers=raiders.filter(m=>{const p=b.controllers[m.id].pilot;return by(m,REACH)&&p.ground&&!p.air&&!p.jet&&t-m.fired>=.36})
  z.contested=raiders.some(m=>by(m,REACH))&&z.inside[z.side].some(m=>by(m,BLOCK))
  z.loader=takers[0]?.id??-1
  const saved=Math.floor(z.meter*STAGES+1e-6)
  if(takers.length&&!z.contested){
   z.meter=Math.min(1,z.meter+dt*(takers.length>1?1.5:1)/TAKE)
   const now=Math.floor(z.meter*STAGES+1e-6)
   if(now>saved&&now<STAGES)say(b,(foe===b.side?'データの ':'敵がデータの ')+Math.round(now/STAGES*100)+'% を奪取')
  }else if(!z.contested)z.meter=Math.max(saved/STAGES,z.meter-dt*.2)
  b.score[foe]=Math.max(b.score[foe],Math.floor(z.meter*100+1e-6))
  if(z.meter>=1-1e-9){b.score[foe]=100;for(const m of takers)m.stats.caps++}
  for(const g of z.guns)sentry(b,z,g,raiders,dt)
 }
}
function sentry(b,z,g,raiders,dt){
 const t=b.time
 if(!g.hp){if(t>=g.back){g.hp=g.max;g.lock=0};return}
 let mark=null,near=GUN.reach
 for(const m of raiders){
  const p=b.controllers[m.id].pilot,d=Math.hypot(p.p.x-g.p.x,p.p.y+1-g.p.y,p.p.z-g.p.z)
  if(d<near&&Math.abs(p.p.y+3.4-g.p.y)<2.6&&b.local.clear(g.p.clone(),p.p.clone().add(v(0,1.1,0)),true)){near=d;mark=b.controllers[m.id]}
 }
 g.mark=mark?mark.me.id:-1
 if(!mark){g.lock=Math.max(0,g.lock-dt*1.5);g.yaw+=clamp(angle(g.rest+Math.sin(t*.9+g.p.x)*.5-g.yaw),-dt,dt);return}
 const p=mark.pilot,x=p.p.x-g.p.x,zz=p.p.z-g.p.z
 g.yaw+=clamp(angle(Math.atan2(-x,-zz)-g.yaw),-dt*5,dt*5);g.pitch=Math.atan2(p.p.y+1-g.p.y,Math.hypot(x,zz))
 g.lock+=dt
 if(g.lock<GUN.lock||t<g.next||Math.abs(angle(Math.atan2(-x,-zz)-g.yaw))>.2)return
 g.next=t+GUN.rate
 const hit=b.random()<.85-near*.018-(Math.hypot(p.vel.x,p.vel.z)>8?.3:0)
 const to=p.p.clone().add(v(hit?0:(b.random()-.5)*2.4,hit?1.1:b.random()*2,hit?0:(b.random()-.5)*2.4)),from=g.p.clone().add(v(-Math.sin(g.yaw)*.6,0,-Math.cos(g.yaw)*.6))
 b.local.emit('trace',from,to);b.local.emit('sentry',from)
 if(b.link&&!b.guest&&b.events.length<32)b.events.push(['trace',from.toArray(),to.toArray()])
 if(!hit||p.grace>0)return
 p.hp=Math.max(0,p.hp-GUN.damage);p.hurt=mark.me.hurt=t
 recordHit(mark,null,p,g.p);mark.damage=.5;mark.shake=.12;mark.emit('hurt')
 if(!p.hp)felled(b,null,p)
}
export function smash(b,c,g,damage,pos){
 if(!g.hp)return
 damage=Math.min(g.hp,damage);g.hp-=damage;c.hit=.16;c.connections++;c.emit('impact');confirm(c,g,damage,g.hp?'hit':'kill',GUN.hp)
 if(g.hp){c.emit('spark',pos);return}
 g.back=b.time+GUN.rebuild;g.lock=0;c.emit('explode',g.p.clone(),.23)
}
// A pilot without a machine may call for a new one, but never from inside a vault or under fire.
export function canRecall(b,c){
 const p=c.pilot
 return !!(b.raid&&c.foot&&p.hp>0&&!c.me.hp&&c.me.wait<=0&&b.time-(p.hurt??-9)>2.5&&b.map.vaults.every(q=>where(q,p.p)<0))
}

// ---- computer pilots -------------------------------------------------------------
// They leave the first attempt to whoever plays: no computer pilot climbs down before BOLD seconds, and each side waits a little longer than that.
// Watchmen come first from the machines that shoot far or mend others.
const watch=[2,3,1,4,0]
const spotOf=c=>c.foot?c.pilot.p:c.me.p
// Rivals on foot in the vault or on its doorstep.
const near=(b,z)=>b.teams[1-z.side].filter(m=>{const c=b.controllers[m.id];return c.foot&&c.pilot.hp>0&&(z.inside[1-z.side].includes(m)||b.time>OPEN&&distance(c.pilot.p,z)<46)})
function assign(b,side){
 b.nerve??=[0,0].map(()=>BOLD+45*b.random())
 const team=b.teams[side],own=b.zones[side],o=b.order[side],of=m=>b.controllers[m.id]
 const bots=team.filter(m=>of(m).bot).sort((a,d)=>watch.indexOf(a.index)-watch.indexOf(d.index)),unit=o?b.all[o.unit]:null
 // The larger teams start with two on watch and grow bolder in the second half; pairs stake everything at the end.
 let guards=bots.slice(0,team.length>3&&b.time<MATCH*.5?2:team.length===2&&b.time>MATCH*.7?0:1)
 if(unit&&o.index===0)guards=guards.filter(m=>m!==unit)
 if(unit&&o.index===1&&!guards.includes(unit))guards=[unit,...guards]
 for(const m of bots)m.job=guards.includes(m)?'guard':'raid'
 // With an intruder about and nobody left to stop him, the nearest spare hand turns back.
 const thieves=near(b,own).length,ready=guards.filter(m=>alive(of(m))&&distance(spotOf(of(m)),own)<330).length
 if(thieves>ready){
  const spare=bots.filter(m=>m.job==='raid'&&alive(of(m))&&distance(spotOf(of(m)),own)<330&&!b.zones[1-side].inside[side].includes(m)).sort((a,d)=>distance(spotOf(of(a)),own)-distance(spotOf(of(d)),own))[0]
  if(spare)spare.job='guard'
 }
 const raiders=bots.filter(m=>m.job==='raid'&&alive(of(m))).sort((a,d)=>+of(d).foot-+of(a).foot||a.index-d.index),n=b.time>MATCH*.7||b.extra?9:team.length>3?2:1
 bots.forEach(m=>m.running=raiders.indexOf(m)>=0&&raiders.indexOf(m)<n)
 // A wingman told to stay close follows his leader in.
 if(unit&&o.index===-1){
  const lead=b.controllers[o.by];unit.job='raid';unit.running=false
  if(lead.foot&&own.inside[side].includes(lead.me)&&thieves)unit.job='guard'
  else unit.running=lead.foot&&b.zones[1-side].inside[side].includes(lead.me)
 }
}
export function raidGoal(b,m){
 if(!(b.assignAt?.[m.side]>b.time)){(b.assignAt??=[0,0])[m.side]=b.time+.4;assign(b,m.side)}
 return m.job==='guard'?m.side:1-m.side
}
// Where a machine should stand: in front of one of the four doors.
export function raidWay(b,c){
 const m=c.me,t=b.time,guard=m.job==='guard',z=b.zones[m.goal],parks=b.map.parks[z.side]
 if(m.standOf!==m.goal){m.standOf=m.goal;m.door=-1;m.standAt=0}
 if(guard){
  if(t>=(m.standAt||0)){
   m.standAt=t+3
   let near=null,best=230
   for(const r of b.teams[1-m.side]){const k=b.controllers[r.id];if(!alive(k)||r.cloaked)continue;const p=spotOf(k),d=distance(p,z);if(d<best){best=d;near=p}}
   m.door=near?parks.reduce((a,p,n)=>distance(p,near)<distance(parks[a],near)?n:a,0):[0,1,0,2][Math.floor(t/22+m.index)%4]
  }
 }else if(m.door<0){
  let best=1e9
  for(const [n,p] of parks.entries()){const cost=b.routes.flow.to(p),k=b.routes.flow.open(m.p.x,m.p.z,cost),s=(k<0?1e6:cost[k])+260*b.random();if(s<best){best=s;m.door=n}}
 }
 m.stand=parks[Math.max(0,m.door)];m.far=distance(m.p,m.stand)
 return b.routes.toward(m.p,m.stand)
}
// Come to rest on the spot, facing the door.
export function settleDown(b,c,axis){
 const m=c.me,z=b.zones[m.goal]
 if(!m.stand||m.far>26)return
 m.burn=0
 if(m.far<5){
  axis.multiplyScalar(0)
  if(!c.fireTarget){const g=gate(z.vault,Math.max(0,m.door),0),out=m.job==='guard'&&!(z.alarm>b.time)?Math.PI:0;m.head=Math.atan2(m.p.x-g.x,m.p.z-g.z)+out;m.aim=0}
 }else if(m.far<14)axis.multiplyScalar(.45)
}
export function botLeaves(b,c){
 const m=c.me,t=b.time,guard=m.job==='guard'
 if(t<OPEN+1||!m.hp||!m.ground||m.air||m.jet)return false
 const z=b.zones[guard?m.side:1-m.side]
 if(!(guard?near(b,z).length:m.running&&t>b.nerve[m.side])||distance(m.p,z)>62){m.arrived=0;return false}
 const doors=DOORS.map((_,n)=>gate(z.vault,n,3)),g=doors.reduce((a,p)=>distance(p,m.p)<distance(a,m.p)?p:a)
 if(distance(g,m.p)>24||!b.local.clear(m.p.clone().add(v(0,3,0)),v(g.x,g.y+1.4,g.z),true))return false
 m.arrived||=t
 // First deal with whoever is shooting, but not for ever.
 const foe=c.fireTarget
 if(!guard&&foe?.hp&&!foe.pilot&&distance(foe.p,m.p)<140&&t-m.arrived<9&&m.hp>m.max*.4)return false
 if(!b.transfer(c))return false
 c.fireTarget=null;m.nextThink=0;m.onFootSince=t;m.servicing=false;m.arrived=0
 Object.assign(c.pilot,{pitch:0,look:0,shootAt:t+.5,mark:null,threat:null,trail:null,veer:0})
 if(c.pilot.weapon!==0)switchSidearm(c,0)
 return true
}
export function raidFoot(b,c){
 const m=c.me,p=c.pilot,t=b.time,own=b.zones[m.side],foe=b.zones[1-m.side]
 raidGoal(b,m)
 const at=[own,foe].find(z=>where(z.vault,p.p)>=0),clear=(a,q)=>b.local.clear(v(a.x,a.y+1.2,a.z),v(q.x,Math.max(q.y,a.y-3)+1.2,q.z),true)
 // Look round five times a second: people first, then the guns on the ceiling.
 if(!(p.look>t)){
  p.look=t+.2;p.mark=null;let best=1e9
  for(const r of b.teams[1-m.side]){const k=b.controllers[r.id],u=k.pilot;if(!k.foot||!u.hp)continue;const d=distance(u.p,p.p);if(d<70&&d<best&&b.sighted(p,u)){best=d;p.mark=u}}
  if(!p.mark&&at===foe)for(const g of foe.guns){const d=g.p.distanceTo(p.p);if(g.hp&&d<18&&d<best&&b.local.clear(p.p.clone().add(v(0,1.6,0)),g.p.clone(),true)){best=d;p.mark=g}}
 }
 const thieves=near(b,own)
 let zone=null,to=0
 if(m.job==='guard'&&thieves.length&&(at===own||distance(p.p,own)<90)){
  const q=thieves.map(r=>b.controllers[r.id].pilot.p).reduce((a,d)=>distance(d,own.vault.core)<distance(a,own.vault.core)?d:a),k=where(own.vault,q)
  zone=own;to=links.has(k)?k:target
 }else if(at===foe||m.job!=='guard'&&m.running&&distance(p.p,foe)<90){zone=foe;to=target}
 let go=null
 if(zone)go=guide(zone.vault,p.p,to,clear)
 else if(at){ // nothing left to do in here
  const q=at.vault,here=where(q,p.p),way=DOORS.map((_,n)=>{const d=steps(gateKey(n)).get(here)??99;return d*4+(m.hp?distance(gate(q,n,3),m.p):0)})
  go=guide(q,p.p,-1-way.indexOf(Math.min(...way)),clear)
 }else{
  if(b.canBoard(c)||canRecall(b,c)){b.transfer(c);m.nextThink=0;return quiet}
  if(!m.hp)return scoutInput(b,c)
  const z=distance(p.p,own)<distance(p.p,foe)?own:foe,home=m.p
  if(distance(p.p,z)<60&&!clear(p.p,home))go=guide(z.vault,p.p,-1-DOORS.map((_,n)=>distance(gate(z.vault,n,3),home)).reduce((a,d,n,l)=>d<l[a]?n:a,0),clear)
  else go=distance(p.p,home)>60?b.routes.toward(p.p,home):home
 }
 const core=foe.vault.core,mark=p.mark?.hp?p.mark:null,man=mark&&!mark.sentry
 const reading=zone===foe&&Math.abs(p.p.y-core.y)<1.2&&distance(p.p,core)<REACH-.7
 const move=v(go.x-p.p.x,0,go.z-p.p.z),left=move.length();if(left>.01)move.divideScalar(left)
 if(reading)move.set(0,0,0)
 for(const a of b.all){ // round a parked machine
  if(!a.hp||a.p.y-p.p.y>1.8||a===m&&!zone&&!at)continue
  const rx=a.p.x-p.p.x,rz=a.p.z-p.p.z,s=rx*move.x+rz*move.z,side=move.x*rz-move.z*rx
  if(s>.01&&s<7&&Math.abs(side)<4.1){move.applyAxisAngle(up,side>0?1.14:-1.14);break}
 }
 if(!p.trail||t-p.trail.t>1){
  if(p.trail?.want&&distance(p.trail,p.p)<1&&!man)p.veer=t+.6
  p.trail={x:p.p.x,z:p.p.z,t,want:move.lengthSq()>.1}
 }
 if(p.veer>t)move.applyAxisAngle(up,Math.floor(p.veer)%2?1.4:-1.4)
 let yaw=move.lengthSq()>.1?Math.atan2(-move.x,-move.z):p.yaw,tilt=-.02,fire=false
 const straight=Math.abs(angle(yaw-p.yaw))
 if(reading){const g=guide(zone.vault,{...p.p,x:core.x,z:core.z,y:core.y},-1,clear);yaw=Math.atan2(p.p.x-g.x,p.p.z-g.z)}
 if(mark){
  const d=Math.max(1,distance(mark.p,p.p)),off=man?.02:.008,x=mark.p.x+Math.sin(t*1.9+m.id)*d*off-p.p.x,z=mark.p.z+Math.cos(t*1.5+m.id)*d*off-p.p.z
  yaw=Math.atan2(-x,-z);tilt=Math.atan2(mark.p.y+(man?1.05:0)-p.p.y-1.61,d)
  if(p.seen!==mark){p.seen=mark;p.shootAt=t+.35+.35*b.random()}
  fire=Math.abs(angle(yaw-p.yaw))<.07&&Math.abs(tilt-p.pitch)<.07&&t>(p.shootAt||0)&&(t+m.id*.21)%1.15<.62
  if(man){const way=Math.floor(t/1.3+m.id)%2?1:-1;move.multiplyScalar(d<8&&!reading?.15:.5).add(v(Math.cos(yaw)*way*.55,0,-Math.sin(yaw)*way*.55))}
  else move.multiplyScalar(.45)
 }else p.seen=null
 // Sprint only where the corridor runs straight for a while.
 const run=!mark&&!reading&&straight<.2&&p.energy>25&&(at?ahead(zone||at,p.p,move,clear)>13:left>16)
 const local=move.applyAxisAngle(up,-p.yaw)
 return {x:local.x,z:local.z,yaw:clamp(angle(yaw-p.yaw)*7,-1,1),pitch:clamp((tilt-p.pitch)*7,-1,1),boost:run,fire}
}
// Free metres straight on, as long as the way leads there too.
function ahead(z,p,move,clear){
 const far={x:p.x+move.x*13.5,y:p.y,z:p.z+move.z*13.5}
 if(!clear(p,far))return 0
 const a=where(z.vault,p),c=where(z.vault,far);if(a<0||c<0)return 0
 const d=steps(target);return Math.abs((d.get(a)??99)-(d.get(c)??0))>=3?14:0
}

// Metres from a machine to the nearest vault door it could empty its pilot at.
export const doorstep=(b,p)=>{let d=1e9;for(const q of b.map.vaults){q.steps??=DOORS.map((_,n)=>gate(q,n,0));for(const g of q.steps)d=Math.min(d,distance(g,p))}return d}
// The vault a point lies in, if any.
export const indoors=(b,p)=>b.raid&&b.zones.find(z=>where(z.vault,p)>=0)||null

// ---- words for the player ----------------------------------------------------------
export function hint(b,c){
 const m=c.me,p=c.pilot,t=b.time,own=b.zones[m.side],foe=b.zones[1-m.side],pct=z=>Math.floor(z.meter*100+1e-6)+'%'
 if(!c.foot){
  if(!m.hp)return ''
  if(own.loader>=0)return '敵がデータを奪取中　'+pct(own)
  const z=[foe,own].find(z=>distance(m.p,z)<64)
  if(!z)return ''
  if(t<OPEN)return '扉が開くまで '+Math.ceil(OPEN-t)+' 秒'
  if(z===own)return own.alarm>t?'敵が侵入中　降機して中へ':''
  return !m.ground||m.air?'着地して降機':m.jet?'加速を止めて降機':'機体は入れない　降機して中へ'
 }
 const core=foe.vault.core
 if(where(foe.vault,p.p)>=0&&Math.abs(p.p.y-core.y)<1.2&&distance(p.p,core)<REACH+.6){
  if(foe.contested)return '敵パイロットを排除せよ'
  if(distance(p.p,core)>REACH)return 'もう一歩データに近づこう'
  if(p.air||p.jet||!p.ground||t-m.fired<.36)return '射撃と噴射を止めて奪取'
  return 'データ奪取中　'+pct(foe)
 }
 if(own.loader>=0)return '敵がデータを奪取中　'+pct(own)
 if(t<OPEN&&distance(p.p,foe)<60)return '扉が開くまで '+Math.ceil(OPEN-t)+' 秒'
 if(!m.hp)return m.wait>0?'代わりの機体まで '+Math.ceil(m.wait)+' 秒':where(foe.vault,p.p)>=0||where(own.vault,p.p)>=0?'機体なし　保管庫の外で再出撃できる':'「本部へ再出撃」で新しい機体に乗れる'
 return ''
}
