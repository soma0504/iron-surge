import {recordHit,confirm} from './incoming.js'
import {MATCH,raidStep,vaultZones,shutters,census,exposed,perimeter,smash,canRecall,raidGoal,raidWay,settleDown,botLeaves,raidFoot} from './raid.js'
import {huntGoal,felled,rendezvous,stalk,bailOut,scoutInput} from './hunt.js'
import {Combat,unit,shortAngle} from './combat.js'
import {roleOf,eyeOf,chooseGun} from './roles.js'
import {v,up,clamp,seed} from './parts.js'
import {crew,walkStep,onFoot} from './foot.js'
import {stepDrive,impact} from './kinetics.js'
import {layout,spawn,navigation,distance,RADIUS,RANGE,TARGET,LIMIT} from './fields.js'
const QUIET=Object.freeze({x:0,z:0,yaw:0,pitch:0,boost:false,fire:false})
const RESET=7
export const sign=s=>s?-1:1
const code=(side,n)=>(side?'R':'B')+(n+1)
const sideOf=value=>value>0?0:1
const noSound=()=>{}
export function settings(o={}){
 const count=n=>clamp(Math.trunc(+n)||3,2,5)
 return {a:count(o.a),b:count(o.b),field:clamp(Math.trunc(+o.field)||0,0,2),role:roleOf(o.role),rule:['raid','hunt'].includes(o.rule)?o.rule:'control'}
}
export class Battle{
 constructor(local,config={},slot=0,online=null){
  this.config=settings(config)
  this.raid=this.config.rule==='raid';this.hunt=this.config.rule==='hunt';this.target=this.raid?100:this.hunt?huntGoal(this.config):TARGET;this.limit=this.raid?MATCH:LIMIT
  const {a,b,field}=this.config,map=this.map=layout(field,this.raid)
  this.local=local;this.slot=slot;this.link=online
  this.guest=slot!==0;this.time=0;this.score=[0,0];this.order=[null,null]
  this.visible=new Set();this.seen=new Set();this.fx=[];this.events=[];this.winner=-1
  this.teams=[[],[]];this.all=[];this.controllers=[];this.missiles=[]
  this.random=seed(177+field+333*a+11*b)
  this.routes=navigation(map);if(this.hunt)this.hops=rendezvous(this)
  this.site=map.site;this.obstacles=[];this.sweep=[0,0]
  this.relays=map.relays.map(r=>({...r,ready:0,meter:0,side:-1}))
  if(this.raid)shutters(this)
  this.zones=this.raid?vaultZones(map):map.zones.map(p=>({...p,owner:-1,loader:-1,resetAt:0,meter:0,seconds:0,contested:false,inside:[[],[]]}))
  for(let i=0;i<a+b;i++){
   const side=+(i>=a),index=side?i-a:i
   const c=i===slot?local:new Combat(this.obstacles,noSound)
   const m=c.me
   Object.assign(m,{side,index,id:i,code:code(side,index),stats:{caps:0,ko:0,assist:0,down:0,link:0,damage:0},lastHit:new Map()})
   c.battle=this;c.obstacles=this.obstacles;c.bounds=map;c.stage=1;c.squad=i;c.error=v()
   c.bot=i!==slot&&!online?.has(i)
   c.fit(i===slot?this.config.role:c.bot?[0,1,3,2,0][index]:online?.peers?.get(i)?.role)
   this.all.push(m);this.teams[side].push(m);this.controllers.push(c)
   if(c!==local)c.emit=(event,p,q)=>{
    if(event==='fire')local.emit('hostile',distance(m.p,local.me.p))
    if(['beam','swing','cleave','slam','explode','spark','struck','splash'].includes(event)||event==='trace'&&p.distanceToSquared(local.actor.p)<220**2)local.emit(event,p,q)
   }
   if(online&&!this.guest){
    const emit=c.emit
    c.emit=(key,p,q)=>{
     if((['beam','swing','cleave','slam','explode','struck','splash'].includes(key)||key==='trace')&&this.events.length<(key==='trace'?20:32))this.events.push([key,p.toArray(),q?.isVector3?q.toArray():q])
     emit(key,p,q)
    }
   }
   this.revive(c,true)
  }
  for(let c of this.controllers){
    c.enemies=this.teams[1-c.me.side];c.allies=this.teams[c.me.side].filter(m=>m!==c.me)
  }
  this.side=local.me.side;this.friends=local.allies;this.rivals=local.enemies
  this.refreshTargets();this.refresh(true)
 }
 revive(c,first=false){
  const m=c.me,p=spawn(this.map,m.side,m.index,!first)
  c.foot=false;c.path=null;c.shots=c.shots.filter(q=>q.type!==6)
  Object.assign(c.pilot,crew(),{side:m.side,id:m.id,code:m.code+' P',goalPos:null})
  Object.assign(m,unit(p.x,p.z,c.suit.hp),{yaw:p.yaw,grace:first?0:3.4,wait:0,fired:-20,hurt:-20,servicing:false,
    link:false,running:false,job:'',door:-1,standOf:-1,standAt:0,stand:null,arrived:0,onFootSince:0,shield:100,nextThink:0,waypoint:null,holding:-1,goal:1,burst:0,gripTime:0,ready:0,bailed:false,detour:null,prey:-1,preyAt:0,far:0,fell:''})
  m.p.y=this.site.floor(p.x,p.z,this.map.bases[m.side].y+4);m.base=m.under=undefined;m.dodge=m.stuck=0;m.post=null
  c.hits=[];m.lastHit.clear()
  if(first)c.weapon=c.suit.slots[0]
  m.weapon=c.weapon;c.fireTarget=null;c.intent=QUIET;c.damage=0;c.blocked=0
  if(!first)this.refreshTargets()
  if(!first&&c===this.local)c.emit('status','再出撃　射撃または3秒で保護解除')
 }
 refreshTargets(){
  this.targets=this.teams.map(team=>team.flatMap(u=>{
   const c=this.controllers[u.id]
   return c.foot?[u,c.pilot]:[u]
  }))
  // A pilot on foot can also shoot the guns that watch a vault.
  this.close=this.raid?this.targets.map((list,i)=>[...list,...this.zones[i].guns]):this.targets
 }
 canBoard(c){
  const u=c.pilot,m=c.me
  return c.foot&&m.hp>0&&!u.ride&&m.p.distanceTo(u.p)<=14&&Math.abs(u.p.y-m.p.y)<5&&
   c.clear(u.p.clone().add(v(0,1.5,0)),m.p.clone().add(v(0,2,0)),true)
 }
 canRecall(c){return canRecall(this,c)}
 guide(c){c.path=null}
 pilotInput(c,axis){return axis}
 transfer(c){
  const u=c.pilot,m=c.me
  if(!m.hp){
   if(this.raid&&c.foot&&canRecall(this,c)){if(this.guest)this.link.action('board');else{this.revive(c);this.refresh(true)};return true}
   if((this.hunt||this.raid)&&c.foot)c.emit('status',m.wait>0?'代わりの機体まで '+Math.ceil(m.wait)+' 秒':this.time-(u.hurt??-9)<=2.5?'撃たれている間は再出撃できない':'保管庫の外に出てから再出撃しよう')
   return false
  }
  if(this.guest){this.link.action(c.foot?'board':'exit');return true}
  if(c.foot){
   if(!this.canBoard(c)){c.emit('status','機体と同じ階で14 m以内に近づこう');return false}
   c.foot=false;c.path=null;u.jet=u.air=false
   for(const a of this.controllers){
    if(a.fireTarget===u)a.fireTarget=null
   }
  }else{
   if(!m.ground||m.air||m.jet){c.emit('status','着地してから降りよう');return false}
   let end=null
   for(const angle of [0,.8,-.8,1.57,-1.57,2.36,-2.36,Math.PI]){
    const a=m.p.clone().add(v(0,0,-8).applyAxisAngle(up,m.yaw+angle))
    if(Math.abs(a.x)>this.map.x-2||Math.abs(a.z)>this.map.z-2)continue
    a.y=this.site.floor(a.x,a.z,m.p.y+2.2)
    if(Math.abs(a.y-m.p.y)>3.4||this.site.slope(a.x,a.z).m>1.2||!this.site.vacant(a.x,a.y,a.z,.5,1.9))continue
    if(!c.clear(m.p.clone().add(v(0,2.4,0)),a.clone().add(v(0,1.5,0))))continue
    if(this.all.some(q=>q.hp&&q!==m&&q.p.distanceTo(a)<5))continue
    end=a;break
   }
   if(!end){c.emit('status','足場の広い場所で降りよう');return false}
   onFoot(c,end,m.yaw);u.grace=this.raid||this.hunt?.8:0;m.grace=0;m.ready=0
  }
  this.refreshTargets();this.refresh(true)
  return true
 }
 get range(){return this.sensorRange(this.local.actor)}
 sensorRange(m){
  // Keep the opening approach; long-range optics come online at first contact.
  return !m.pilot&&m.role===2&&this.time>=15?560:RANGE
 }
 sighted(m,e){
  if(!m.hp||!e.hp||m.p.distanceToSquared(e.p)>this.sensorRange(m)**2)return false
  if(e.cloaked&&m.p.distanceToSquared(e.p)>18**2)return false
  if(e.pilot&&!this.controllers[e.id].foot)return false
  // The surface hides whatever is wholly beneath it from anyone above.
  const sea=this.site.sea,deep=e.p.y+(e.pilot?1.9:17.4)<sea,wet=m.p.y+(m.pilot?1.6:13)<sea
  if((deep||wet)&&m.p.distanceToSquared(e.p)>(deep&&wet?170:deep?85:150)**2)return false
  return this.local.clear(v(m.p.x,m.p.y+eyeOf(m),m.p.z),v(e.p.x,e.p.y+(e.pilot?1:10),e.p.z),true)
 }
 refresh(full=false){
  const me=this.local.actor,rivals=this.targets[1-this.side]
  this.visible.clear()
  for(let e of rivals)if(this.sighted(me,e))this.visible.add(e)
  if(full){
   this.seen.clear()
   for(let e of rivals)if(this.sweep[this.side]>this.time&&e.hp||this.visible.has(e)||this.friends.some(f=>this.sighted(this.controllers[f.id].actor,e))||this.raid&&exposed(this,e))this.seen.add(e)
  }
 }
 // A ping directs one wingman, leaving the rest free to cover other lanes.
 command(index,by=this.slot){
  const m=this.all[by];if(!m||!Number.isInteger(index)||index< -1||index>(this.raid?1:2))return
  if(this.guest){this.link.sendCommand(index);return}
  let side=m.side,team=this.teams[side],p=index<0?m.p:this.zones[this.raid?index?side:1-side:index],wing=null
  for(let a of team)if(this.controllers[a.id].bot&&(!wing||distance(a.p,p)+(!a.hp?200:0)<distance(wing.p,p)+(!wing.hp?200:0)))wing=a
  this.order[side]={by,index,unit:wing?.id??-1,until:this.time+30}
  if(wing)wing.nextThink=0
  if(this.raid)this.assignAt=null
  if(side===this.side)this.local.emit('status',this.orderText(side))
 }
 orderText(side=this.side){
  const o=this.order[side]
  if(!o)return '分散展開'
  const wing=this.all[o.unit]
  if(this.raid)return (wing?wing.code+' ':'')+(['データの奪取へ','保管庫の防衛へ'][o.index]??this.all[o.by].code+' 援護')
  const key=this.zones[o.index]?.key
  return (wing?wing.code+' ':'全機 ')+(key?key+(this.hunt?' へ集合':this.zones[o.index].owner===side?' 防衛':' 確保'):this.all[o.by].code+' 援護')
 }
 choose(m){
  if(this.raid)return raidGoal(this,m)
  const side=m.side,o=this.order[side]
  if(o?.unit===m.id){
   if(o.index>=0)return o.index
   let leader=this.controllers[o.by].actor
   if(leader.hp){
    let z=this.zones.reduce((a,b)=>distance(b,leader.p)<distance(a,leader.p)?b:a)
    return this.zones.indexOf(z)
   }
  }
  // Spread across three lanes. Re-evaluate when a rival enters friendly ground
  // or an undefended control point can be taken quickly.
  if(this.time<18)return [1,side?2:0,side?0:2,side?2:0,side?0:2][m.index]
  let best=-Infinity,choice=m.goal
  for(let [i,z] of this.zones.entries()){
   let defenders=this.teams[side].filter(a=>a!==m&&a.hp&&(a.goal===i&&this.controllers[a.id].bot||distance(a.p,z)<58)).length
   let invaders=z.inside[1-side].length
   let value=(z.owner===side?0:78)+(invaders?68:0)+Math.min(2,invaders)*18
     -Math.max(0,defenders-Math.min(1,invaders))*66-distance(m.p,z)*.29
     +(m.goal===i?22:0)+(i===1?7:0)
   if(m.holding===i&&z.owner!==side)value+=80
   if(value>best){choice=i;best=value}
  }
  return choice
 }
 think(c){
  const m=c.me,t=this.time,r=this.random,o=this.order[m.side],index=m.goal=this.choose(m)
  const z=this.zones[index],leader=o?.unit===m.id&&o.index===-1?this.controllers[o.by].actor:null
  const escort=leader?.hp&&this.local.clear(m.p.clone().add(v(0,4,0)),leader.p.clone().add(v(0,3,0)),true)
  const prey=escort?null:this.hunt?stalk(this,c):this.raid?raidWay(this,c):null
  let dest=escort?leader.p:prey||this.routes.next(m.p,index)
  // Marksmen work from high ground once the lines have formed.
  let post=null
  if(m.role===2&&!o&&!this.raid&&t>4){
   const list=this.map.perches[m.side]
   // With nothing in the sights for a while, try the other vantage point.
   if(this.hunt&&m.post&&t-Math.max(m.fired,m.postAt||0)>24){m.post=list[(list.indexOf(m.post)+1)%list.length];m.postAt=t}
   post=m.post??=(m.postAt=t,list[(m.id+m.stats.down)%list.length])
   dest=distance(m.p,post)<9?post:this.routes.toward(m.p,post)
  }
  // Keep a stable perpendicular offset in the ring to avoid piling up.
  const goto=v(dest.x,0,dest.z)
  if(!post&&!prey&&dest===this.map.zones[index]&&t>17)goto.x+=9*Math.sin(m.id*7)
  if(escort)goto.x+=15*sign(m.side)
  m.waypoint=goto
  let target=null,d=1e4,rank=1e4
  for(let e of c.targets){
   if(!this.sighted(m,e))continue
   // A watchman keeps to his own ground instead of duelling across the whole field.
   if(this.raid&&m.job==='guard'&&distance(e.p,z)>240)continue
   const range=m.p.distanceTo(e.p),score=range+e.hp*.13+(e.pilot?24:0)-(e.holding===m.goal?34:0)+(e.grace>0?145:0)
   if(score<rank){target=e;rank=score;d=range}
  }
  if(!target||c.fireTarget!==target)m.gripTime=t+.31+r()*.45
  c.fireTarget=target
  const desired=target?chooseGun(m.role,d):c.suit.slots[0]
  if(c.weapon!==desired){c.weapon=desired;m.delay=Math.max(m.delay,m.role===0&&desired===1?.56:.24)}
  let aim=target?target.p:goto
  m.head=Math.atan2(m.p.x-aim.x,m.p.z-aim.z)
  m.aim=target?Math.atan2(aim.y-m.p.y-(target.pilot?12:3),d):0
  // Imperfect tracking, spread and burst cooldown give targets room to react.
  let spread=1.9+d*(m.role===2?.022:.049)
  c.error.set((r()-.5)*spread*1.59,(r()-.5)*spread,(r()-.5)*spread)
  if(m.burst<=t&&target){m.burst=t+1.6+r()*.94;m.cease=t+.62+r()*.66}
  let duck=target&&m.shield>25&&t-m.hurt<1.6&&t>m.cease
  m.brace=m.role!==2&&!!(duck&&d<185)
  if(m.role===2&&target&&d<85&&m.sensorDelay<=0)c.sensor()
  if(m.role===3&&m.shield>18&&(m.hp<m.max*.7||c.allies.some(a=>a.hp>0&&a.hp<a.max*.82&&a.p.distanceToSquared(m.p)<85**2)))m.brace=true
  let onPoint=this.hunt?!!target&&m.role!==1&&!post&&!escort&&d<(m.role===3?120:95):this.raid?!escort&&m.far<16:distance(m.p,z)<RADIUS-6
  let axis=goto.clone().sub(m.p).setY(0)
  if(axis.length()<6)axis.set(0,0,0)
  else axis.normalize()
  if(target&&m.role===1&&d<92&&!escort&&!onPoint)axis.copy(target.p).sub(m.p).setY(0).normalize()
  if(target&&m.role===2&&d>165&&t>16&&m.cease>t&&!escort)axis.multiplyScalar(.09)
  if(target&&onPoint){
   const lateral=v(Math.cos(m.head),0,-Math.sin(m.head)).multiplyScalar(.83*Math.sin(1.55*t+m.id*3))
   axis.multiplyScalar(.48).add(lateral)
  }
  if(post&&distance(m.p,post)<9){axis.set(0,0,0);if(!target){const q=this.zones[1];m.head=Math.atan2(m.p.x-q.x,m.p.z-q.z)}}
  // Step round, or hop over, whatever a straight walk has caught on.
  if(!m.trail||t-m.trail.t>1.5){
   const wanted=axis.lengthSq()>.3&&!target&&!onPoint
   if(m.trail&&wanted&&m.trail.wanted&&m.p.distanceTo(m.trail.p)<3.2){m.dodge=t+1;m.turnBy=r()<.5?1.35:-1.35;m.stuck=(m.stuck||0)+1;if(m.stuck>1&&m.energy>40){m.air=true;m.landAt=t+3.4;m.stuck=0}}
   else if(wanted)m.stuck=0
   m.trail={t,p:m.p.clone(),wanted}
  }
  if(m.air&&t>(m.landAt||0))m.air=false
  if(m.dodge>t&&!m.air)axis.applyAxisAngle(up,m.turnBy)
  if(m.hp&&t>6&&m.energy>63&&(this.hunt||this.raid&&!escort?m.far:distance(m.p,z))>84&&!m.brace&&m.burn<t)m.burn=t+1.28
  if(m.burn===undefined)m.burn=0
  if(this.raid&&!escort)settleDown(this,c,axis)
  m.steer=axis;m.nextThink=t+.165+r()*.095
 }
 botInput(c,dt){
  const m=c.me
  if(this.raid&&c.foot)return raidFoot(this,c)
  if(this.hunt&&(c.foot||bailOut(this,c)))return scoutInput(this,c)
  if(m.nextThink<=this.time)this.think(c)
  if(this.raid&&botLeaves(this,c))return raidFoot(this,c)
  const diff=shortAngle(m.head-m.yaw)
  const steer=m.steer.clone().applyAxisAngle(up,-m.yaw)
  return {x:steer.x,z:steer.z,yaw:clamp(diff*5,-1,1),pitch:clamp((m.aim-m.pitch)*5,-1,1),
    boost:m.burn>this.time&&steer.lengthSq()>.1,
    // Take the rifle off the back as soon as somebody is in sight.
    focus:c.weapon===2&&!!c.fireTarget?.hp,
    fire:!!c.fireTarget?.hp&&m.p.distanceTo(c.fireTarget.p)<=c.gun.reach&&this.time>m.gripTime&&this.time<m.cease&&Math.abs(diff)<.18&&!m.brace}
 }
 damage(c,victim,damage,pos,dir){
  if(victim.sentry){smash(this,c,victim,damage,pos);return}
  const source=c.me,target=this.controllers[victim.id]
  if(!victim.hp||!target.me.hp&&!((this.hunt||this.raid)&&target.foot)||victim.side===source.side||victim.grace>0)return
  if(victim.pilot&&!target.foot)return
  if(victim.cloaked)target.unveil()
  let incoming=dir||victim.p.clone().sub(source.p).normalize()
  let facing=incoming.x*Math.sin(victim.yaw)+incoming.z*Math.cos(victim.yaw)
  if(facing>.5&&victim.guard>.68&&victim.shield>0){
   victim.shield=Math.max(0,victim.shield-damage*.68);victim.shieldDelay=2
   target.blocked=.28;target.parries++;target.emit('block',pos.clone());impact(victim,damage,pos,incoming,true);confirm(c,victim,0,'block')
   if(!victim.shield)victim.brace=false
   return
  }
  const back=!victim.pilot&&facing<-.57;if(back)damage=Math.round(damage*1.25)
  if(this.raid&&target.foot&&!victim.pilot)damage=Math.max(1,Math.round(damage*.5))
  damage=Math.min(victim.hp,damage)
  victim.hp-=damage;victim.hurt=this.time;target.me.hurt=this.time;target.me.lastHit.set(source,this.time)
  source.stats.damage+=damage;c.hit=.16;c.connections++
  recordHit(target,dir,victim,dir?c.actor.p:pos)
  target.damage=.68;target.shake=.23
  target.emit('hurt');c.emit('impact');impact(victim,damage,pos,incoming);confirm(c,victim,damage,!victim.hp?'kill':back?'back':'hit')
  if(victim.hp){c.emit(victim.pilot?'spark':'struck',pos,damage);return}
  target.slain={by:source.id,foot:!!c.foot,hull:!victim.pilot}
  if(this.hunt||this.raid){felled(this,c,victim);return}
  // A squad slot has one life, whether the occupied suit or its parked hull falls.
  if(target.foot){
   target.pilot.hp=0;target.foot=false;target.path=null;target.me.hp=0
   this.refreshTargets()
  }
  victim=target.me
  for(let [u,when] of victim.lastHit)if(u!==source&&this.time-when<9)u.stats.assist++
  victim.stats.down++;source.stats.ko++;c.kills++;this.score[source.side]+=3
  victim.wait=RESET;victim.vel.set(0,0,0);victim.jet=victim.air=victim.brace=false
  c.emit('explode',victim.p.clone().add(v(0,8,0)))
  for(const x of this.controllers){
   if(x.fireTarget?.id===victim.id)x.fireTarget=null
  }
  if(c===this.local)c.emit('status',victim.code+' 撃破　+3')
 }
 objectives(dt){
  for(let u of this.all){u.holding=-1;u.link=false}
  if(this.raid)raidStep(this,dt)
  else if(!this.hunt)for(let [i,z] of this.zones.entries()){
   const [blue,red]=z.inside
   blue.length=red.length=0
   for(const c of this.controllers){
    const a=c.actor,u=c.me
    if(u.hp&&a.ground&&Math.abs(a.p.y-z.y)<4&&distance(a.p,z)<=RADIUS){
     z.inside[u.side].push(u);u.holding=i;u.grace=0
    }
   }
   z.contested=!!(blue.length&&red.length)
   if(z.contested)continue
   const active=blue.length?0:red.length?1:-1
   if(active!==-1&&z.owner!==active){
    let weight=z.inside[active].length>1?1.67:1
    z.meter=clamp(z.meter+dt*sign(active)*weight/5,-1,1)
    if(z.meter*sign(active)>=-1e-8){z.owner=-1;z.seconds=0}
    if(Math.abs(z.meter)>.999999&&sideOf(z.meter)===active){
     z.meter=sign(active);z.owner=active
     for(let u of z.inside[active])u.stats.caps++
     this.local.emit('status',(active===this.side?'味方':'敵')+'が '+z.key+' を確保')
    }
   }else if(active===-1)z.meter+=clamp((z.owner===-1?0:sign(z.owner))-z.meter,-dt*.075,dt*.075)
   else z.meter+=clamp(sign(active)-z.meter,-dt*.2,dt*.2)
   if(z.owner!==-1&&(active===-1||active===z.owner)){
    z.seconds+=dt
    if(z.seconds>=1-1e-7){z.seconds-=1;this.score[z.owner]++}
   }
  }
  // A shielded relay actively repairs allies in sight. One repair stream
  // per recipient, with the original proximity link as a fallback.
  for(let u of this.all)if(!this.controllers[u.id].foot&&u.hp&&u.hp<u.max){
   const relay=this.teams[u.side].find(a=>a!==u&&a.hp&&a.servicing&&!this.controllers[a.id].foot&&a.p.distanceToSquared(u.p)<=85**2&&this.local.clear(a.p.clone().add(v(0,10,0)),u.p.clone().add(v(0,10,0)),true))
   if(relay){
    const gain=Math.min(16*dt,u.max-u.hp)
    u.hp+=gain;relay.stats.link+=gain;u.link=relay.link=true
    continue
   }
   if(u.servicing&&this.time-u.hurt>2.5){u.hp=Math.min(u.max,u.hp+7*dt);continue}
   if(this.time-u.hurt<=4||this.time-u.fired<=2)continue
   const partner=this.teams[u.side].find(a=>!this.controllers[a.id].foot&&a!==u&&a.hp&&a.p.distanceToSquared(u.p)<36**2&&this.local.clear(a.p.clone().add(v(0,10,0)),u.p.clone().add(v(0,10,0)),true))
   if(partner){
    const gain=Math.min(9*dt,u.max-u.hp)
    u.hp+=gain;partner.stats.link+=gain;u.link=partner.link=true
   }
  }
  // Intelligence consoles inside the walk-in buildings.
  for(const q of this.relays){
   if(q.ready>this.time)continue
   const c=this.controllers.find(c=>c.foot&&c.pilot.hp>0&&c.pilot.ground&&Math.abs(c.pilot.p.y-q.y)<1.2&&distance(c.pilot.p,q)<1.9)
   q.meter=c?Math.min(1,q.meter+dt/2):0;q.side=c?c.me.side:-1
   if(q.meter<1)continue
   q.ready=this.time+50;q.meter=0;q.side=-1
   this.sweep[c.me.side]=this.time+20
   c.pilot.hp=c.pilot.max;c.pilot.mag=[30,2];c.pilot.reload=0
   if(c.me.side===this.side)this.local.emit('status',q.name+' の監視端末を起動　敵の位置を20秒表示')
   c.emit('ready')
  }
  const [a,b]=this.score,lead=a>b?0:1,delta=Math.abs(a-b)
  if(Math.max(a,b)>=this.target-1e-7||this.time>=this.limit){
   if(delta===0){
    if(!this.extra)this.local.emit('status',this.raid?'延長戦　先に少しでも多く奪った側の勝ち':'延長戦　先に1点差をつけろ')
    this.extra=true
   }else{
    this.winner=lead
    for(const c of this.controllers)c.result=c.me.side===lead?'win':'lost'
   }
  }
 }
 separate(){
  for(let i=0;i<this.all.length;i++){
   const u=this.all[i];if(!u.hp)continue
   for(let j=0;j<i;j++){
    const q=this.all[j]
    if(!q.hp||Math.abs(q.p.y-u.p.y)>17)continue
    let dx=q.p.x-u.p.x,dz=q.p.z-u.p.z,rr=dx*dx+dz*dz
    if(rr>=8.1**2)continue
    if(rr<1e-6){dx=.01;rr=.0001}
    const d=Math.sqrt(rr),k=(8.12-d)/(2*d)
    for(const a of [q,u]){
     let s=a===q?1:-1,temp=v(s*dx*k,0,s*dz*k)
     const body={p:a.p,vel:temp};this.local.collide(body,3.45,18.4,1)
    }
   }
  }
 }
 step(dt,input){
  if(this.local.result)return
  if(this.guest){this.link.receive(this,dt,input);return}
  this.time+=dt
  for(let i=0;i<2;i++)if(this.order[i]?.until<this.time)this.order[i]=null
  for(let c of this.controllers){
   c.t=this.time
   const m=c.me
   c.blocked=Math.max(0,c.blocked-dt);c.damage=Math.max(0,c.damage-dt*1.47)
   c.hit=Math.max(0,c.hit-dt);c.shake*=Math.exp(-9*dt);c.muzzleFlash=Math.max(0,c.muzzleFlash-dt)
   if(!m.hp){
    m.dead+=dt;m.wait=Math.max(0,m.wait-dt)
    const afoot=c.foot&&c.pilot.hp>0
    if(!m.wait&&!(this.raid&&afoot))this.revive(c)
    else if(!((this.hunt||this.raid)&&afoot))continue
   }
   m.grace=Math.max(0,m.grace-dt)
   const axis=c===this.local?input:c.bot?this.botInput(c,dt):this.link.control(c,dt)
   m.weapon=c.weapon
   if(c.foot){m.servicing=false;c.shoulder(dt,{});walkStep(c,dt,this.pilotInput(c,axis))}
   else c.stride(dt,axis)
   if(c.bot&&m.recoil===1&&c.weapon===2)m.delay+=.38
   stepDrive(m,dt)
  }
  this.separate()
  if(this.raid)perimeter(this)
  this.missiles.length=0
  for(let c of this.controllers){
   c.tickProjectiles(dt)
   for(const q of c.shots)this.missiles.push({type:q.type,look:q.look,n:q.n,o:q.o,p:q.p,vel:q.vel,hostile:c.me.side!==this.side})
  }
  this.objectives(dt)
  if(!this.nextScan||this.nextScan<=this.time){this.nextScan=this.time+.08;this.refresh(true)}
  if(this.link)this.link.publish(this,dt)
 }
}
