// Elimination. Only kills score: a machine is worth two, its pilot one, and both go
// together while the pilot is aboard. Climbing down in time therefore saves a point,
// and a pilot who loses the machine fights on until a new one is ready.
import {v,up,clamp} from './parts.js'
import {distance} from './fields.js'
import {switchSidearm} from './foot.js'
export const POINTS={both:3,hull:2,pilot:1},REFIT=12,DOWN=7
export const ruleName={control:'三拠点制圧戦',raid:'データ奪取戦',hunt:'撃破戦'}
export const huntGoal=({a,b})=>[,,30,50,60,75][Math.max(a,b)]
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const quiet=Object.freeze({x:0,z:0,yaw:0,pitch:0,fire:false,boost:false})
export const alive=c=>c.me.hp>0||c.foot&&c.pilot.hp>0

// In the data raid the same rules decide who is out, but nothing is scored. A sentry gun has no name.
export function felled(b,c,victim){
 const source=c?.me,target=b.controllers[victim.id],m=target.me,kind=target.foot?victim.pilot?'pilot':'hull':'both',points=b.hunt?POINTS[kind]:0
 for(const [u,when] of m.lastHit)if(u!==source&&b.time-when<9)u.stats.assist++
 m.lastHit.clear()
 m.stats.down++;if(source){source.stats.ko++;source.stats.caps+=points;c.kills++;b.score[source.side]+=points}
 m.vel.set(0,0,0);m.jet=m.air=m.brace=false;m.fell=kind
 if(!c)target.slain={by:-1,foot:false,hull:!victim.pilot}
 if(kind==='hull')m.wait=REFIT
 else{
  m.wait=DOWN
  // The parked machine shuts down with its pilot, and that costs nothing more.
  if(target.foot){target.foot=false;target.path=null;target.pilot.hp=0;m.hp=0;b.refreshTargets()}
 }
 if(c&&kind!=='pilot')c.emit('explode',m.p.clone().add(v(0,8,0)))
 for(const x of b.controllers)if(x.fireTarget&&!x.fireTarget.hp)x.fireTarget=null
 const what={both:m.code+' を撃破',hull:m.code+' の空の機体を破壊',pilot:m.code+' のパイロットを撃破'}[kind]+(points?'　+'+points:'')
 if(c===b.local){b.spoke=b.time;c.emit('status',what)}
 else if(target===b.local){if(kind==='hull'){b.spoke=b.time;target.emit('status',b.raid?'機体を失った　'+REFIT+'秒後から本部へ戻れる':'機体を失った　'+REFIT+'秒で代わりが届く',4)}}
 else if(b.time-(b.spoke??-9)>2.5)b.local.emit('status',source?(source.side===b.side?'味方 ':'敵 ')+source.code+' が '+what:(m.side===b.side?'味方 ':'敵 ')+m.code+' が自動砲に倒された')
}

// ---- computer pilots ----------------------------------------------------------
// Nine rendezvous points cover the map; their paths are worked out behind the loading screen.
export function rendezvous(b){
 const m=b.map,list=m.zones.flatMap(z=>[-.45,0,.45].map(k=>({x:z.x,z:z.z+k*m.z})))
 for(const p of list)b.routes.flow.to(p)
 return list
}
// Where to go next to close with a rival. Wingmen spread over different ones.
export function stalk(b,c){
 const m=c.me,t=b.time
 if(t<14||b.order[m.side]?.unit===m.id){m.far=distance(m.p,b.zones[m.goal]);return null}
 let prey=b.controllers[m.prey]
 if(!prey||!alive(prey)||t>m.preyAt){
  let best=1e9
  for(const r of b.teams[1-m.side]){
   const k=b.controllers[r.id];if(!alive(k))continue
   const hunters=b.teams[m.side].filter(a=>a!==m&&a.prey===r.id&&a.hp).length
   const score=distance(m.p,r.hp?r.p:k.pilot.p)+90*hunters-(r.id===m.prey?40:0)
   if(score<best){best=score;m.prey=r.id;prey=k}
  }
  m.preyAt=t+5+3*b.random()
 }
 if(!prey||!alive(prey))return null
 const p=prey.me.hp?prey.me.p:prey.pilot.p;m.far=distance(m.p,p)
 if(m.far<90&&b.local.clear(m.p.clone().add(v(0,4,0)),p.clone().add(v(0,4,0)),true))return p
 const w=b.hops.reduce((a,q)=>distance(q,p)<distance(a,p)?q:a)
 if(m.far>150&&distance(m.p,w)>60)return b.routes.toward(m.p,w)
 // Close, but a wall or a drop lies between: work out the way round to where the rival stands.
 const q={x:Math.round(p.x/24)*24,z:Math.round(p.z/24)*24},key=q.x+'/'+q.z,fields=b.routes.flow.fields
 if(!fields.has(key)){
  if(t<(b.pathAt||0))return b.routes.toward(m.p,m.detour||w)
  b.pathAt=t+.3;b.routes.flow.to(q);(b.paths??=[]).push(key)
  if(b.paths.length>10)fields.delete(b.paths.shift())
 }
 m.detour=q
 return b.routes.flow.next(m.p,q)
}
// Two in five leave a machine that is about to blow up.
export function bailOut(b,c){
 const m=c.me
 if(m.bailed||!m.hp||m.hp>m.max*.27||b.time-m.hurt>1.2||!m.ground||m.air||m.jet)return false
 m.bailed=true
 if(b.random()>.42||!b.transfer(c))return false
 c.fireTarget=null;m.onFootSince=b.time;m.servicing=false
 Object.assign(c.pilot,{pitch:0,look:0,shootAt:b.time+1.1,mark:null,threat:null,trail:null,veer:0})
 return true
}
export function scoutInput(b,c){
 const m=c.me,p=c.pilot,t=b.time
 if(!(p.look>t)){
  p.look=t+.2;p.mark=p.threat=null;let near=1e9,best=1e9
  for(const r of b.teams[1-m.side]){
   const k=b.controllers[r.id]
   for(const u of k.foot?[k.pilot,r]:[r]){
    if(!u.hp)continue
    const d=distance(u.p,p.p),empty=!u.pilot&&k.foot
    if(d>260||!b.sighted(p,u))continue
    if(!u.pilot&&!empty&&d<near){near=d;p.threat=u}
    const rank=d+(empty?80:0)-(u.pilot&&d<60?50:0)
    if(rank<best){best=rank;p.mark=u}
   }
  }
 }
 const foe=p.mark?.hp?p.mark:null,threat=p.threat?.hp?p.threat:null,near=threat?distance(threat.p,p.p):1e9
 const home=m.hp>0&&(t-m.hurt>7&&near>130||t-m.onFootSince>18)
 if(home&&b.canBoard(c)){b.transfer(c);m.nextThink=0;return quiet}
 const move=v()
 if(home)move.set(m.p.x-p.p.x,0,m.p.z-p.p.z).normalize()
 else if(threat){ // back off from guns that are close, otherwise keep crossing their line of fire
  move.set(p.p.x-threat.p.x,0,p.p.z-threat.p.z).normalize()
  if(near>65)move.set(move.z,0,-move.x).multiplyScalar(Math.floor(t/3.2+m.id)%2?1:-1)
 }else if(m.hp>0&&distance(m.p,p.p)<20)move.set(p.p.x-m.p.x,0,p.p.z-m.p.z).normalize()
 else{const f=b.teams[m.side].filter(a=>a!==m&&a.hp).sort((a,d)=>distance(a.p,p.p)-distance(d.p,p.p))[0];if(f&&distance(f.p,p.p)>28)move.set(f.p.x-p.p.x,0,f.p.z-p.p.z).normalize()}
 for(const a of b.all){
  if(!a.hp||a.p.y-p.p.y>1.8||home&&a===m)continue
  const rx=a.p.x-p.p.x,rz=a.p.z-p.p.z,s=rx*move.x+rz*move.z,side=move.x*rz-move.z*rx
  if(s>.01&&s<7&&Math.abs(side)<4.1){move.applyAxisAngle(up,side>0?1.14:-1.14);break}
 }
 if(!p.trail||t-p.trail.t>1){
  if(p.trail?.want&&distance(p.trail,p.p)<1.4)p.veer=t+1.1
  p.trail={x:p.p.x,z:p.p.z,t,want:move.lengthSq()>.1}
 }
 if(p.veer>t)move.applyAxisAngle(up,m.id%2?1.5:-1.5)
 // The rocket is for armour, the carbine for people.
 const want=foe&&!foe.pilot?1:0
 if(foe&&p.weapon!==want)switchSidearm(c,want)
 let yaw=move.lengthSq()>.1?Math.atan2(-move.x,-move.z):p.yaw,lift=-.03,close=false
 if(foe){
  const d=distance(foe.p,p.p),lead=want?d/88*.85:0,off=want?.022:.007
  const x=foe.p.x+foe.vel.x*lead+Math.sin(t*1.7+m.id)*d*off-p.p.x,z=foe.p.z+foe.vel.z*lead+Math.cos(t*1.3+m.id)*d*off-p.p.z
  yaw=Math.atan2(-x,-z);lift=Math.atan2(foe.p.y+(foe.pilot?1.1:9)-p.p.y-1.61,d)
  close=Math.abs(angle(yaw-p.yaw))<.05&&Math.abs(lift-p.pitch)<.05
 }
 let fire=false
 if(close&&t>(p.shootAt||0)){fire=true;if(want)p.shootAt=t+2.5+1.5*b.random();else if((t+m.id*.21)%1.3>.7)fire=false}
 const local=move.applyAxisAngle(up,-p.yaw)
 return {x:local.x,z:local.z,yaw:clamp(angle(yaw-p.yaw)*6,-1,1),pitch:clamp((lift-p.pitch)*7,-1,1),boost:p.energy>30&&(near<60||home&&distance(m.p,p.p)>25)&&!fire,fire}
}
