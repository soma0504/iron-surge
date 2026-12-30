import {targetSpeed,locomotion} from './gait.js'
import {v,clamp,up} from './parts.js'
import {LOOK,TOSS} from './roles.js'
import {numbered} from './combat.js'
export const infantry=[
 {jp:'カービン',title:'K-9',size:30,rate:.089,damage:6,reach:175,reload:1.25},
 {jp:'対メカ弾',title:'AT-2',size:2,rate:.8,damage:118,reach:390,reload:2.2}
]
export function crew(){
 return {pilot:true,speed:0,strideSpeed:0,moveF:1,moveX:0,lean:0,turn:0,flight:0,climb:0,thrust:0,landing:0,touchdown:0,brake:0,aiming:0,scope:0,p:v(),vel:v(),yaw:0,pitch:0,ground:true,cycle:0,pace:0,hp:100,max:100,energy:100,jet:false,air:false,weapon:0,mag:[30,2],reload:0,delay:0,flash:0,lockout:0,recoil:0,grace:0}
}
export function onFoot(c,pos,yaw){
 const u=c.pilot
 u.p.copy(pos);u.vel.set(0,0,0);u.yaw=yaw;u.pitch=.052;u.grace=1.65
 Object.assign(u,{speed:0,strideSpeed:0,moveF:1,moveX:0,turn:0,lean:0,flight:0,climb:0,thrust:0,landing:0,touchdown:0,brake:0,aiming:0,scope:0,previousYaw:yaw,cycle:0})
 u.air=u.jet=false;u.ground=true;u.pace=0;u.flash=u.recoil=0
 c.foot=true;c.me.cloaked=false;c.me.slash=0;c.damage=0;c.shake=0;c.muzzleFlash=0
 if(c.me.toss>0&&c.me.toss<TOSS.let)c.me.sensorDelay=0 // never thrown
 c.me.toss=0;c.me.brace=false;c.me.guard=0;c.me.pitch=0;c.me.turn=0;c.me.vel.set(0,0,0);c.me.pace=0
 if(!c.battle&&c.stage&&!c.drone)deployDrone(c)
}
export function deployDrone(c){
 if(!c.foot)return
 const p=c.pilot.p.clone(),z=clamp(p.z-31,-424,-77)
 // Patrol over the closest open avenue.
 const x=[-177,-92,0,92,177].sort((a,b)=>Math.abs(p.x-a)-Math.abs(p.x-b))[0]
 c.drone={drone:true,p:v(x+5,4,z),vel:v(),hp:38,max:38,yaw:0,dead:0,delay:2.8,origin:v(x+5,4,z)}
}
export function droneStep(c,dt){
 const d=c.drone
 if(!d||!c.foot)return
 if(!d.hp){
  if(c.practice&&(d.dead+=dt)>4.6){d.dead=0;d.hp=d.max}
  return
 }
 const u=c.pilot
 d.p.set(d.origin.x+Math.sin(c.t*1.2)*4,d.origin.y+Math.cos(c.t*1.7)*.8,d.origin.z+Math.sin(c.t*.95)*4)
 const dest=u.p.clone().add(v(0,1.05,0)),dir=dest.clone().sub(d.p),r=dir.length()
 d.yaw=Math.atan2(-dir.x,-dir.z)
 d.delay-=dt
 if(!c.practice&&r<98&&d.delay<=0&&c.clear(d.p,dest)){
  d.delay=2.4
  c.shots.push(numbered({p:d.p.clone(),vel:dir.setLength(48),type:7,damage:7,hostile:true,life:2.2},LOOK.DRONE))
 }
}
export function switchSidearm(c,i=1-c.pilot.weapon){
 const u=c.pilot
 if(i!==0&&i!==1)return
 u.weapon=i;u.delay=Math.max(.14,u.delay);u.flash=0;u.reload=0
 c.emit('status',infantry[i].title+'  /  '+infantry[i].jp)
 c.emit('equip')
}
export function suitLift(c){
 const u=c.pilot
 if(!u.air&&(u.energy<14||u.lockout>0)){c.emit('status','スラスター冷却中');return}
 u.air=!u.air
 if(u.air)u.launchY=c.battle?Math.max(u.p.y,c.battle.site.sea):Math.max(0,u.p.y)
 c.emit(u.air?'lift':'unguard')
 c.emit('status',u.air?'スーツ噴射　もう一度押すと降下':'降下')
}
function reload(c){
 const u=c.pilot,w=infantry[u.weapon]
 if(u.reload>0||u.mag[u.weapon]===w.size)return
 u.reload=w.reload;c.emit('reload')
}
function shoot(c){
 const u=c.pilot,i=u.weapon,w=infantry[i]
 if(u.reload>0||u.delay>0||!u.mag[i])return
 u.delay=w.rate;u.mag[i]--;u.flash=.068;u.recoil=1;c.rounds++
 if(c.battle){c.me.fired=c.t;c.me.grace=0;c.tracer++}
 const {eye,point}=c.sight()
 const start=eye.clone().add(v(.165,-.17,-.46).applyAxisAngle(up,u.yaw))
 const dir=point.clone().sub(start).normalize()
 c.emit(i?'launch':'burst')
 c.shake=i?.135:.033
 if(!c.clear(eye,start)){c.emit('spark',start)}
 else if(i){
  c.shots.push(numbered({p:start,vel:dir.multiplyScalar(88),type:5,damage:w.damage,life:w.reach/88,hostile:false},LOOK.DART))
 }else{
  let span=c.wall(start,dir,w.reach),obj=null
  for(const e of c.targets)if(e.hp>0){
    const distance=c.contact(start,dir,span,e,.038)
    if(distance<span){span=distance;obj=e}
  }
  let hit=start.clone().addScaledVector(dir,span)
  c.emit('trace',start,hit)
  if(obj)c.strike(obj,obj.drone?11:w.damage,hit,dir)
  else if(span<w.reach)c.emit('spark',hit)
 }
 if(!u.mag[i])reload(c)
}
export function walkStep(c,dt,input){
 const m=c.pilot
 m.grace-=dt;m.delay-=dt;m.lockout-=dt
 if(c.bot&&input.focus)input={...input,focus:false}
 m.aiming=+!!(input.focus&&!m.jet&&!(m.reload>0))
 m.recoil=Math.max(0,m.recoil-11*dt);m.flash=Math.max(0,m.flash-dt)
 if(m.reload>0){
  m.reload=Math.max(0,m.reload-dt)
  if(!m.reload){m.mag[m.weapon]=infantry[m.weapon].size;c.emit('equip')}
 }else if(input.reload||!m.mag[m.weapon])reload(c)
 m.yaw+=input.yaw*dt*2.21;m.pitch=clamp(m.pitch+input.pitch*dt*1.4,-1.18,1.25)
 const site=c.battle?.site,sea=site?site.sea:-1e4,sub=m.sub=clamp((sea-m.p.y-.7)/1.1)
 const riding=!!site&&site.lift(m,dt)
 const jet=!riding&&input.boost&&m.energy>0&&m.lockout<=0
 if(jet&&!m.jet)c.emit('lift')
 m.jet=jet
 if(m.jet||m.air)m.energy=Math.max(0,m.energy-dt*((m.jet?18:0)+(m.air?9:0)))
 else if(!input.boost)m.energy=Math.min(100,m.energy+dt*23)
 if(!m.energy&&(m.air||jet)){m.jet=m.air=false;m.lockout=1.1;c.emit('status',input.boost?'推進剤切れ　加速を離すと回復':'推進剤切れ　降下して回復')}
 if(riding){
  m.forward=m.strafe=0;m.speed=0
  locomotion(m,dt,true,0,c.emit)
  if(input.fire)shoot(c)
  return
 }
 const axis=v(input.x,0,input.z).clampLength(0,1)
 if(m.jet&&axis.lengthSq()<.03)axis.z=-1
 m.forward=-axis.z;m.strafe=axis.x
 const desired=axis.applyAxisAngle(up,m.yaw).multiplyScalar(targetSpeed(m,input)*(1-.42*sub))
 const braking=desired.lengthSq()<m.vel.x**2+m.vel.z**2
 const dv=desired.sub(v(m.vel.x,0,m.vel.z)).clampLength(0,(m.jet?63:m.air?27:m.speed>6?46:braking?21:13.6)*dt)
 m.vel.add(dv)
 if(site&&m.air)m.launchY=Math.max(m.launchY||-1e4,site.at(m.p.x,m.p.z),sea)
 const target=clamp(10+13*m.pitch,4,24)+(c.battle?(m.launchY||0):0)
 if(m.air)m.vel.y+=dt*clamp((target-m.p.y)*5-3.1*m.vel.y,-15,21)
 else if(sub>.4&&m.jet)m.vel.y+=(Math.sin(m.pitch)*13-m.vel.y)*(1-Math.exp(-dt*4))
 else m.vel.y=Math.max(-21*(1-.84*sub),m.vel.y-9.81*(1-.6*sub)*dt)
 if(site&&(m.under=m.p.y+1<sea)!==m.wasUnder){if(m.wasUnder!==undefined&&Math.abs(m.vel.y)>2)c.emit('splash',m.p.clone().setY(sea),.35);m.wasUnder=m.under}
 const old=m.ground,vertical=m.vel.y
 c.collide(m,.34,1.84,dt)
 for(const e of c.battle?c.battle.all:[c.me,...c.enemies]){
   if(!e.hp||m.p.y-e.p.y>17.2||e.p.y-m.p.y>1.8)continue
   let d=m.p.clone().sub(e.p).setY(0),r=d.length()
   if(r<3.72){
    if(!r)d.z=1
    let vel=m.vel.clone();m.vel.copy(d.setLength((3.72-r)/dt));c.collide(m,.34,1.84,dt)
    d.normalize();m.vel.copy(vel).addScaledVector(d,-Math.min(0,vel.dot(d)))
   }
 }
 locomotion(m,dt,old,vertical,c.emit)
 if(input.fire)shoot(c)
}

