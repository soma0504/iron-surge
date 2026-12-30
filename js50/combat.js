import {recordHit,confirm} from './incoming.js'
import {pick,formOf,advance} from './forms.js'
const FALL=26 // how fast a machine that is not flying gathers speed downwards, m/s²
const SPIN_AFTER=.7 // seconds after the boost ends
const RETRO=.9 // seconds during which the engines may push against the way after the boost
import {drive,impact,stepDrive} from './kinetics.js'
import {plan,STRIDE,leading} from './tread.js'
import {crew,walkStep,deployDrone,droneStep,infantry} from './foot.js'
import {T,clamp,mix,v,up,TAU} from './parts.js'
import {suits,roleOf,eyeOf,allowed,weaponFor,nextGun,LOOK,TOSS} from './roles.js'
export {weapons} from './roles.js'
const waves=[[[0,-143,104]], [[-14,-240,141],[19,-290,122]], [[0,-336,282],[-74,-339,100],[86,-325,100]]]
export const shortAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function unit(x,z,hp){return {drive:drive(),ground:true,p:v(x,0,z),vel:v(),yaw:0,pitch:0,hp,max:hp,energy:100,jet:false,air:false,heat:0,jam:false,recoil:0,slash:0,form:0,chain:0,stall:0,cycle:0,pace:0,last:0,dead:0,delay:0,rifleCycle:0,lockout:0,ready:0,guard:0,shield:100,brace:false,shieldDelay:0,cloaked:false,veilDelay:0,sensorDelay:0,toss:0,leftShot:false,drawn:null,sniping:false,queued:false,hold:0,swap:0}}
const ray=new T.Ray(),scratch=v()
export const none={}
// Every round has a number, so that whoever draws it knows it again in the next picture.
let serial=0
export const numbered=(q,look)=>{q.look=look;q.n=serial=(serial+1)%60000;q.o=q.p.clone();return q}
export class Combat{
 constructor(obstacles,emit){
  this.home=obstacles;this.obstacles=obstacles;this.emit=emit;this.reset()
 }
 reset(practice=false,role=0){
  this.battle=null;this.mercy=0;this.obstacles=this.home;this.bounds=null;this.pilot=crew();this.foot=false;this.drone=null;this.droneKills=0;this.footKills=0
  this.hits=[];this.practice=practice;this.blocked=0;this.muzzleFlash=0;this.tracer=0;this.rounds=0;this.connections=0;this.parries=0
  this.me=unit(0,0,320);this.enemies=[];this.shots=[];this.weapon=0;this.t=0;this.stage=0;this.completed=0;this.kills=0;this.result='';this.damage=0;this.hit=0;this.mark=null;this.shake=0;this.next=0;this.nextWarning=0;this.deploy=0
  this.fit(role)
 }
 fit(role){
  const m=this.me
  m.role=roleOf(role);m.max=m.hp=this.suit.hp
  m.weapon=this.weapon=this.lastGun=this.suit.slots[0]
  m.servicing=false;m.hurt=m.fired=-20
 }
 get suit(){return suits[this.me.role]}
 get actor(){return this.foot?this.pilot:this.me}
 get targets(){return this.battle?(this.foot?this.battle.close:this.battle.targets)[1-this.me.side]:this.foot&&this.drone?[...this.enemies,this.drone]:this.enemies}
 get gun(){return weaponFor(this.me.role,this.weapon)}
 get nextGun(){return nextGun(this.me.role,this.weapon)}
 setGun(i){
  if(!allowed(this.me.role,i))return false
  const m=this.me,swapping=m.role===2&&i!==this.weapon
  m.slash=0;this.muzzleFlash=0;m.weapon=this.weapon=i
  // The sniper bolt keeps cycling on the rack. A fast swap can never
  // shorten its reload, nor should it keep both pistols from firing.
  if(swapping){
   m.delay=Math.max(.18,i===2?m.rifleCycle:0)
   m.ready=.12;m.recoil=0
  }else if(m.role===0){
   // The breech goes on closing on the back. The hands need a moment to take the gun or hang it up.
   const was=this.lastGun??0;m.delay=Math.max(i===1?Math.max(.56,m.rifleCycle):was===1?.4:.14,was===1?0:m.delay)
   if(i!==was)m.recoil=0
  }else m.delay=Math.max(.14,m.delay)
  this.lastGun=i;m.trigger=0
  this.emit('status',this.gun.jp+'  /  '+this.gun.title)
  return true
 }
 guard(){
  const m=this.me
  if(m.role===2){
   if(m.cloaked)return this.unveil()
   if(m.energy<20||m.veilDelay>0){this.emit('status','光学迷彩の回復待ち');return}
   m.cloaked=true;m.energy-=6
   this.emit('guard');this.emit('status','光学迷彩　移動で消費増・攻撃で解除')
   return
  }
  if(m.shield<18&&!m.brace){this.emit('status','シールドを充電中');return}
  m.brace=!m.brace
  this.emit('status',m.brace?'シールド展開　正面を防御':'シールド格納')
  this.emit(m.brace?'guard':'unguard')
 }
 wave(){
  deployDrone(this)
  if(this.practice){
   this.stage=1;this.next=0
   this.enemies=[[-12,-85],[11,-148],[0,-224]].map(([x,z])=>{
    let e=unit(x,z,100);e.yaw=Math.PI;e.dummy=true;e.ground=true;return e
   })
   this.emit('status','演習開始　標的は自動で復帰');return
  }
  const phase=waves[this.stage++]
  this.enemies=phase.map(([x,z,hp],i)=>{
   let e=unit(x,z,hp);e.yaw=Math.PI;e.delay=2+i*1.15;e.turn=i%2?1:-1;e.boss=hp>200;return e
  })
  this.next=0;this.emit('wave',this.stage)
 }
 wall(src,dir,dist,skipHull=false){
  if(this.battle){
   dist=this.battle.site.ray(src,dir,dist)
   return this.foot&&!skipHull?this.contact(src,dir,dist,this.me,-.62):dist
  }
  ray.set(src,dir)
  for(let q of this.obstacles){
   if(ray.intersectBox(q,scratch))dist=Math.min(dist,scratch.distanceTo(src))
  }
  if(this.foot&&!skipHull)dist=this.contact(src,dir,dist,this.me,-.62)
  if(dir.y<-.0001)dist=Math.min(dist,-src.y/dir.y)
  return dist
 }
 clear(from,to,skipHull=false){
  const diff=to.clone().sub(from),d=diff.length()
  return this.wall(from,diff.normalize(),d,skipHull)>=d-.05
 }
 unveil(){
  if(!this.me.cloaked)return
  this.me.cloaked=false;this.me.veilDelay=2.6
  this.emit('unguard')
 }
 // The reticle measures the first intersection of the current ray. No
 // target is stored, and it never moves yaw, pitch or a projectile.
 sight(limit=this.foot?infantry[this.pilot.weapon].reach:this.gun.reach){
  const eye=this.actor.p.clone().add(v(0,eyeOf(this.actor),0)),dir=this.direction()
  let distance=this.wall(eye,dir,limit),unit=null
  for(const e of this.targets){
   if(e.hp<=0)continue
   const d=this.contact(eye,dir,distance,e,0)
   if(d<distance){distance=d;unit=e}
  }
  return {eye,dir,distance,unit,point:eye.clone().addScaledVector(dir,distance)}
 }
 // The charge is thrown by hand: it takes a moment to leave, and both hands are busy until the throw is over.
 sensor(){
  const m=this.me
  if(!m.hp||this.foot||m.role!==2||m.sensorDelay>0||m.toss>0)return false
  this.unveil()
  m.toss=.0001;m.sensorDelay=7;m.grace=0;m.fired=this.t
  this.emit('toss')
  return true
 }
 hurl(){
  const m=this.me
  this.unveil()
  // From the open left hand, low in front of the hip, on a line that meets the line of sight. Where cover in front
  // would stop it down there, it starts from the line of sight itself.
  const {eye,dir,distance}=this.sight(160),rise=clamp(m.pitch,-.7,.9)
  const hand=m.p.clone().add(v(-2.8,12.9+3.9*rise,-6).applyAxisAngle(up,m.yaw)),ahead=eye.clone().addScaledVector(dir,Math.max(8,Math.min(60,distance-1))),from=this.clear(eye,hand)&&this.clear(hand,ahead)?hand:eye
  this.shots=this.shots.filter(q=>q.type!==6)
  this.shots.push(numbered({p:from,vel:eye.addScaledVector(dir,Math.max(38,distance)).sub(from).setLength(82),type:6,life:11,age:0,hostile:false},LOOK.SENSOR))
  m.fired=this.t
  this.emit('hurl',from);this.emit('status','センサー弾　着弾地点の周囲を監視')
 }
 // One adhesive grenade per sniper. Direct hits burst immediately. Otherwise
 // settle on the first solid surface and wait for a clear proximity signal.
 sensorStep(q,dt){
  q.age+=dt
  let hit=null
  if(!q.armed){
   q.vel.y-=17.6*dt
   const axis=q.vel.clone().normalize(),step=q.vel.length()*dt
   let d=this.wall(q.p,axis,step)
   for(const e of this.targets)if(e.hp>0){
    const t=this.contact(q.p,axis,d,e,.26)
    if(t<d){d=t;hit=e}
   }
   q.p.addScaledVector(axis,d<step?Math.max(0,d-.17):d)
   if(d<step){q.vel.set(0,0,0);q.armed=true;this.emit('spark',q.p)}
  }
  if(q.armed){
   const nearby=[]
   for(const e of this.targets)if(e.hp>0){
    const point=e.p.clone().add(v(0,e.pilot?1:clamp(q.p.y-e.p.y,2,15),0))
    const r=point.distanceTo(q.p)
    if(hit===e||r<16&&this.clear(q.p,point,true))nearby.push([e,point,r])
   }
   if(nearby.length){
    this.emit('explode',q.p,.69)
    for(const [e,point,r] of nearby)this.strike(e,e===hit?96:Math.round(84-2.4*r),point,point.clone().sub(q.p).normalize())
    return true
   }
  }
  return q.life<=0
 }
 direction(){
  let m=this.actor,c=Math.cos(m.pitch)
  return v(-Math.sin(m.yaw)*c,Math.sin(m.pitch),-Math.cos(m.yaw)*c)
 }
 flight(){
  let m=this.me
  if(m.air){m.air=false;this.emit('status','降下');return}
  if(!this.battle&&m.p.z>-39&&Math.abs(m.p.x)<55){this.emit('status','格納庫の外で飛行可能');return}
  if(m.energy<18){this.emit('status','ブースト回復待ち');return}
  m.air=true;this.emit('lift');this.emit('status','飛行モード  /  もう一度押すと降下')
 }
 collide(body,r,h,dt){
   if(this.battle)return this.battle.site.step(this,body,r,h,dt)
   const {p,vel}=body;let floor=0
   // Resolve each axis after a sub-step. Walking and landing both use feet as origin.
   for(let axis of ['x','z']){
    p[axis]+=vel[axis]*dt
    for(let {min:a,max:b} of this.obstacles){
     if(p.y>=b.y-.002||p.y+h<=a.y||p.x<=a.x-r||p.x>=b.x+r||p.z<=a.z-r||p.z>=b.z+r)continue
     p[axis]=p[axis]<(a[axis]+b[axis])*.5?a[axis]-r:b[axis]+r
     vel[axis]=0
    }
   }
   if(this.bounds){
    for(const k of ["x","z"])if(Math.abs(p[k])>this.bounds[k]){p[k]=Math.sign(p[k])*this.bounds[k];vel[k]=0}
   }else{
   if(p.x < -205||p.x>205){p.x=clamp(p.x,-205,205);vel.x=0}
   if(p.z < -448||p.z>13.3){p.z=clamp(p.z,-448,13.3);vel.z=0}
   }
   let ceiling=Infinity
   for(let {min:a,max:b} of this.obstacles){
    if(p.x<=a.x-r||p.x>=b.x+r||p.z<=a.z-r||p.z>=b.z+r)continue
    if(p.y>=b.y-.002)floor=Math.max(floor,b.y)
    else if(p.y+h<=a.y+.002)ceiling=Math.min(ceiling,a.y-h)
   }
   p.y+=vel.y*dt
   if(p.y>ceiling){p.y=ceiling;vel.y=Math.min(0,vel.y)}
   if(p.y<=floor||(body.pilot&&body.ground&&!body.air&&floor<0&&p.y-floor<.14)){
    if(vel.y< -10&&body===this.me){this.emit('thud');this.shake=.27}
    p.y=floor;vel.y=Math.max(0,vel.y);body.ground=true
   }else body.ground=false
 }
 updateGait(body,dt,speed){
   let old=body.cycle
   body.cycle=(old+Math.min(speed,36)*dt/plan(speed,speed>.5?(body.vel.x*Math.cos(body.yaw)-body.vel.z*Math.sin(body.yaw))/speed:0).length)%1
   body.pace+=(clamp(speed/6)*(body.ground&&!body.jet?1:0)-body.pace)*dt*12
   body.recoil=Math.max(0,body.recoil-(body.weapon===2?3.65:body.role===0&&body.weapon===1?2.7:8.1)*dt)
   if(body===this.me&&body.pace>.45&&(Math.floor(old*2)!=Math.floor(body.cycle*2)))this.emit('step')
 }
 stride(dt,input){
  let m=this.me,vel=m.vel
  const prevYaw=m.lastHeading??m.yaw
  m.yaw+=input.yaw*dt*1.71;m.pitch=clamp(m.pitch+input.pitch*dt,-1.13,1.17)
  m.sensorDelay=Math.max(0,m.sensorDelay-dt);m.veilDelay=Math.max(0,m.veilDelay-dt)
  m.turn=(m.turn||0)+(clamp(shortAngle(m.yaw-prevYaw)/(dt*1.81),-1,1)-(m.turn||0))*(1-Math.exp(-dt*12))
  m.lastHeading=m.yaw
  let jet=!!input.boost&&m.energy>0&&m.lockout<=0
  if(jet&&!m.jet)this.emit('lift')
  // What the machine carries out of a boost: the way it was going and how fast.
  if(!jet&&m.jet){m.retro=RETRO;m.dash=[vel.x,vel.z];if(m.ground&&Math.hypot(vel.x,vel.z)>STRIDE+6)this.emit('brake')}
  else if(jet)m.retro=0
  else if(m.retro>0)m.retro-=dt
  m.jet=jet;m.lockout-=dt
  if(jet)m.jetAt=this.t
  if(m.cloaked){
   const moving=jet||Math.hypot(input.x,input.z)>.08
   m.energy=Math.max(0,m.energy-dt*((moving?19:10)+(jet?13:0)+(m.air?6:0)))
   if(!m.energy)this.unveil()
  }else if(jet)m.energy=Math.max(0,m.energy-dt*(24+(m.air?6.2:0)))
  // Flying burns fuel all the while. It comes back as soon as neither flight nor boost is on, also in the fall.
  else if(m.air)m.energy=Math.max(0,m.energy-dt*6.2)
  else if(!input.boost)m.energy=Math.min(100,m.energy+dt*18)
  if(!m.energy&&(m.air||jet)){m.lockout=.85;m.jet=m.air=false;this.emit('status',input.boost?'推進剤切れ　加速を離すと回復':'推進剤切れ　降下して回復')}
  m.guard+=((m.brace?1:0)-m.guard)*(1-Math.exp(-dt*12))
  m.shieldDelay-=dt
  if(m.brace){
   m.shield=Math.max(0,m.shield-dt*5.75)
   if(m.shield===0){m.brace=false;m.shieldDelay=2.5;this.emit('status','シールド限界　再充電中');this.emit('unguard')}
  }else if(m.shieldDelay<=0)m.shield=Math.min(100,m.shield+dt*14)
  let axis=v(input.x,0,input.z).clampLength(0,1)
  if(m.jet&&axis.lengthSq()<.03)axis.z=-1
  m.forward=-axis.z;m.strafe=axis.x
  let desired=axis.applyAxisAngle(up,m.yaw).multiplyScalar((m.jet?this.suit.boost:m.cloaked?32:m.air?23:this.suit.walk)*(1-.34*m.guard))
  // Water carries most of the weight, drags at the limbs and cools the guns.
  const site=this.battle?.site,sea=site?site.sea:-1e4,sub=m.sub=clamp((sea-m.p.y)/17),
   // In flight the engines work against ordinary weight. Once they are cut a machine drops like one; water still holds it up.
   gravity=m.air?9.81*(1-.7*sub):mix(FALL,2.943,sub)
  if(sub)desired.multiplyScalar(1-.22*sub)
  if(site){
   const g=Math.max(sea,site.at(m.p.x,m.p.z),site.at(m.p.x+vel.x*.9,m.p.z+vel.z*.9))
   m.base=m.base===undefined?g:m.base+clamp(g-m.base,-10*dt,30*dt)
   const under=m.p.y<sea-4
   if(under!==m.under){if(m.under!==undefined&&Math.abs(vel.y)+Math.hypot(vel.x,vel.z)>5)this.emit('splash',v(m.p.x,sea,m.p.z),2);m.under=under}
  }
  let mass=this.suit.mass*1000,traction=m.jet?(m.role===1?4470000:3350000):m.ground?850000:1080000
  // Slowing down. After a boost the engines are turned against the way and the machine stands within a few
  // steps' length; it does not slide on. A walk ends on the next footfall. Cuts keep the swing of the body.
  const pace=Math.hypot(vel.x,vel.z),cutting=m.slash>0&&this.weapon===3
  let grip=6
  if(!m.jet&&pace>.4&&desired.x*vel.x+desired.z*vel.z<pace*pace*.96){
   const kick=m.retro>0?clamp((RETRO-m.retro+.02)/.07):0
   if(cutting){if(m.retro>0||pace>STRIDE)traction=Math.max(traction,mass*52)}
   else if(m.ground&&!m.air){traction=mass*(kick>0&&pace>desired.length()+1?mix(18,(58+(this.suit.boost*3.1-58)*clamp((pace-7)/13)),kick):pace>STRIDE?58:33);grip=mix(8,15,kick)}
   else traction=mass*(m.retro>0?mix(22,46,kick):26)
  }
  const force=desired.sub(v(vel.x,0,vel.z)).multiplyScalar(mass*grip).clampLength(0,traction)
  vel.x+=dt*force.x/mass;vel.z+=dt*force.z/mass
  const targetY=this.battle?m.base+clamp(32+m.pitch*(m.pitch>0?42:16),14,82):clamp(29+m.pitch*15,14,48)
  const lift=m.air?clamp((targetY-m.p.y)*2.28-vel.y*2.45+gravity,0,30)*mass:0
  vel.y+=dt*(lift/mass-gravity)
  if(sub){
   vel.y*=Math.exp(-dt*1.25*sub)
   // Submerged thrust follows the line of sight, so looking up surfaces.
   if(sub>.5&&m.jet&&!m.air)vel.y+=(Math.sin(m.pitch)*this.suit.boost*.6-vel.y)*(1-Math.exp(-dt*3.2))
  }
  // Only the velocity normal to the obstruction is lost. Keep sliding tangentially.
  let push=0
  if(m.slash>0&&this.weapon===3&&!(m.stall>0)){const f=formOf(m);push=-(advance(f,Math.min(1,m.slash+dt/f.rate)*f.dur)-advance(f,m.slash*f.dur))/dt}
  const px=-Math.sin(m.yaw)*push,pz=-Math.cos(m.yaw)*push
  vel.x+=px;vel.z+=pz
  const vx=vel.x,vz=vel.z
  this.collide(m,3.45,18.4,dt)
  m.wallX=vx-vel.x;m.wallZ=vz-vel.z
  if(push){if(vel.x===vx)vel.x-=px;if(vel.z===vz)vel.z-=pz}
  if(Math.hypot(m.wallX,m.wallZ)>12){this.emit('thud');this.shake=.23}
  // The feet come down again: the walk goes on from the foot that lands first.
  {const now=Math.hypot(vel.x,vel.z);if(m.retro>0&&m.ground&&!m.jet&&pace>=STRIDE&&now<STRIDE&&!cutting){const c=Math.cos(m.yaw),s=Math.sin(m.yaw),n=now||1;m.cycle=leading((vel.x*c-vel.z*s)/n,(-vel.x*s-vel.z*c)/n)>0?.41:.91;this.emit('plant',m.p);this.shake=Math.max(this.shake,.085)}}
  this.updateGait(m,dt,Math.hypot(vel.x,vel.z))
  m.delay-=dt
  if(m.toss>0){const was=m.toss;m.toss=was+dt;if(was<TOSS.let&&m.toss>=TOSS.let)this.hurl();if(m.toss>=TOSS.end)m.toss=0}
  if(m.rifleCycle>0)m.rifleCycle=Math.max(0,m.rifleCycle-dt)
  if(m.slash>0&&this.weapon===3)this.sweep(dt)
  const sniper=this.weapon===2&&!this.bot
  if(sniper&&input.shot){
   if(m.jam||m.delay>.55)this.emit('status',m.jam?'銃身冷却中':'装填中　あと '+m.delay.toFixed(1)+' 秒')
   else m.queued=true
  }
  this.shoulder(dt,input)
  // The shot leaves once the rifle is off the back and in the shoulder.
  // The cannon comes down from the carry before it speaks; a short tap is remembered until it has.
  const big=!!this.gun.heavy
  m.trigger=big?input.fire?.6:Math.max(0,(m.trigger||0)-dt):0
  const firing=big?m.trigger>0&&m.ready>.9:this.weapon===2?(sniper?m.queued:input.fire)&&(m.drawn??1)>=.97:input.fire
  m.heat=Math.max(0,m.heat-dt*(m.jam?41:firing?12:23)*(1+1.3*sub))
  if(m.jam&&m.heat<19)m.jam=false
  const engaging=!!(input.focus||m.jet||m.air||m.guard>.025||input.fire||m.trigger>0||m.recoil>.018||this.t-m.last<.86&&this.rounds)
  m.ready+=((engaging?1:0)-m.ready)*(1-Math.exp(-dt*(engaging?12:4.7)))
  if(firing&&m.delay<=0&&!m.jam&&!(m.toss>0&&m.toss<TOSS.free)){m.queued=false;this.fire()}
  m.servicing=m.role===3&&m.brace&&m.guard>.65&&!input.fire&&!jet&&this.t-m.fired>1
  if(!this.battle&&m.servicing&&this.t-m.hurt>2.5)m.hp=Math.min(m.max,m.hp+dt*7)
 }
 // The long rifle rides on the back until it is wanted, and goes back after a pause.
 shoulder(dt,input){
  const m=this.me,rifle=m.role===2&&this.weapon===2
  if(!rifle)m.queued=false
  m.sniping=rifle&&!!(input.focus||input.fire||m.queued||m.hold>0)
  m.hold=rifle?Math.max(0,m.hold-dt):0
  // Pistols go back to the thighs before the hands reach for the rifle.
  m.swap=rifle?Math.max(0,m.swap-dt):.26
  m.drawn=clamp((m.drawn||0)+(m.sniping?m.swap>0?0:dt/.52:rifle?-dt/.8:-dt/.3))
 }
 // Every form is a list of cuts. A cut sweeps an arc in front of the unit during its own
 // slice of the swing and can touch each victim once, so a string of cuts can land one by one.
 sweep(dt){
  const m=this.me,w=this.gun,f=formOf(m)
  // The blade drags for an instant when it bites.
  if(m.stall>0){m.stall-=dt;return}
  const prev=m.slash,t=prev+dt/f.rate,s0=prev*f.dur,s1=Math.min(1,t)*f.dur
  m.slash=t>=1?0:t
  const center=m.p.clone().add(v(0,11.35,0)),heavy=m.role===1
  let left=w.damage
  f.cuts.forEach((c,k)=>{
   const last=k===f.cuts.length-1,damage=last?left:Math.round(w.damage*c.part);left-=damage
   const [t0,t1]=c.at
   if(s1<t0||s0>t1)return
   const at=p=>{const x=clamp((p-t0)/(t1-t0));return c.arc[0]+(c.arc[1]-c.arc[0])*x*x*(3-2*x)}
   const a0=at(s0),a1=at(s1),from=Math.min(a0,a1),to=Math.max(a0,a1)
   if(s0<t0){this.emit('swing',center,m.yaw);this.shake=Math.max(this.shake,heavy?.17:.112)}
   for(const e of this.targets){
    if(e.hp<=0||this.cutHits[k]?.has(e))continue
    const point=e.p.clone().add(v(0,e.pilot?1:10,0))
    const delta=point.clone().sub(center),d=delta.length()
    if(d>w.reach||Math.abs(delta.y)>12.2)continue
    const width=Math.atan2(e.pilot?1.08:4.1,Math.max(d,1)),mid=(from+to)/2
    // A spin passes the same bearing more than once a turn; compare around the swept slice.
    if(Math.abs(shortAngle(Math.atan2(-delta.x,-delta.z)-m.yaw-mid))>(to-from)/2+width||!this.clear(center,point))continue
    this.cutHits[k].add(e)
    this.strike(e,damage,point,delta.normalize())
    m.stall=heavy?.05:.035;m.delay+=m.stall
    this.shake=heavy?.56:.39;this.emit('cleave',point)
   }
   // The last blow of a string goes into the ground.
   if(c.slam&&s0<t1&&s1>=t1&&m.ground&&!m.air){
    this.shake=Math.max(this.shake,.42)
    this.emit('slam',v(-9,0,0).set(0,.4,-10.5).applyAxisAngle(up,m.yaw).add(m.p))
   }
  })
 }
 fire(){
  let m=this.me,w=this.gun,i=this.weapon
  this.unveil()
  m.leftShot=m.role===2&&i===0&&(this.tracer+1)%2===0
  let socket=i!==3&&this.muzzle?this.muzzle(m,i,this.tracer+1,this.t):null
  m.ready=1;m.last=this.t
  this.rounds++;this.muzzleFlash=.115;this.tracer++;m.delay=w.rate;m.heat=Math.min(100,m.heat+w.heat);m.recoil=1
  if(i===2){m.rifleCycle=w.rate;m.hold=2.6}
  if(w.heavy){m.rifleCycle=w.rate;m.trigger=0}
  if(m.heat>=100){m.jam=true;this.emit('status','オーバーヒート')}
  const sight=this.sight(),direct=sight.eye
  const muzzle=socket||m.p.clone().add(v(m.leftShot?-3.42:3.42,11.64,-6.3).applyAxisAngle(up,m.yaw))
  let aim=sight.point
  if(this.bot&&this.fireTarget){
   const target=this.fireTarget
   aim=target.p.clone().add(v(0,target.pilot?1:10,0))
   if(w.speed)aim.addScaledVector(target.vel,muzzle.distanceTo(aim)/w.speed)
   aim.add(this.error)
  }
  const dir=aim.clone().sub(muzzle).normalize()
  m.fired=this.t
  if(this.battle)m.grace=0
  this.emit('fire',i)
  if(i===3){
   // Consecutive cuts run on: the next form starts from where the last one stopped.
   const on=m.slash>0&&m.role!==1
   m.chain=on?m.chain+1:0
   // Letting go of the boost keeps the spin on offer for a moment: one thumb can do both.
   m.form=pick(m.role,m.jet||this.t-m.jetAt<=SPIN_AFTER,m.chain)+(on?16:0)
   const f=formOf(m)
   // A spin out of a boost still has the way of it.
   if(f.id===1&&!m.jet&&m.retro>0&&m.dash){const d=Math.hypot(...m.dash)||1,k=Math.min(34,d);if(Math.hypot(m.vel.x,m.vel.z)<k){m.vel.x=m.dash[0]/d*k;m.vel.z=m.dash[1]/d*k}}
   m.slash=.0001;m.stall=0;m.recoil=0;this.muzzleFlash=0;m.delay=f.again
   this.cutHits=f.cuts.map(()=>new Set())
   return
  }
  this.shake=i===2?.42:w.heavy?.5:.068
  if(!this.clear(direct,muzzle)){
   const toward=muzzle.clone().sub(direct)
   this.emit('spark',direct.clone().addScaledVector(toward.clone().normalize(),this.wall(direct,toward.normalize(),muzzle.distanceTo(direct))))
   return
  }
  if(socket)this.emit('discharge',muzzle,i)
  if(i===2){
   // Only the ray inside the sight can hit. The bore still needs an
   // unobstructed path, even when a long barrel sticks past cover.
   let end=aim,obj=sight.unit
   if(this.bot){
    let span=this.wall(muzzle,dir,w.reach);obj=null
    for(const e of this.targets)if(e.hp>0){
     const d=this.contact(muzzle,dir,span,e,0)
     if(d<span){obj=e;span=d}
    }
    end=muzzle.clone().addScaledVector(dir,span)
   }else{
    const d=muzzle.distanceTo(aim),free=this.wall(muzzle,dir,d)
    if(free<d-.01){obj=null;end=muzzle.clone().addScaledVector(dir,free)}
   }
   this.emit('beam',muzzle,end)
   if(obj)this.strike(obj,w.damage,end,this.bot?dir:sight.dir)
   else if(sight.distance<w.reach||end!==aim)this.emit('spark',end)
  }else if(w.pellets){
   const right=v(1,0,0).applyAxisAngle(up,m.yaw),vertical=right.clone().cross(dir).normalize()
   for(let n=0;n<w.pellets;n++){
    const a=n*Math.PI/3+this.tracer*.41,spread=n?.076:0
    const vel=dir.clone().addScaledVector(right,spread*Math.cos(a)).addScaledVector(vertical,spread*Math.sin(a)).setLength(w.speed)
    this.shots.push(numbered({p:muzzle.clone(),vel,type:0,damage:w.damage,life:w.reach/w.speed,hostile:false},LOOK.SHOT))
   }
  }else this.shots.push(numbered({p:muzzle,vel:dir.multiplyScalar(w.speed),type:i,damage:w.damage,splash:w.splash,life:w.reach/w.speed,hostile:false},i===1?(w.heavy?LOOK.SHELL:LOOK.SALVO):[LOOK.RIFLE,LOOK.SHOT,LOOK.PISTOL,LOOK.PULSE][m.role]))
 }
 contact(start,dir,span,unit,pad){
   let q=unit.p.clone().sub(start),dx=q.x,dz=q.z,a=dir.x*dir.x+dir.z*dir.z,b=dx*dir.x+dz*dir.z
   const radius=unit.pilot?.33:unit.drone?.93:3.94,h=unit.pilot?1.84:unit.drone?1.07:this.battle?.controllers[unit.id]?.foot?13.2:17
   if(unit.drone)q.y-=h*.5
   let c=dx*dx+dz*dz-(radius+pad)**2
   if(a<1e-9){
    if(c>0)return span
    const entry=dir.y>0?q.y:-q.y-h
    return entry>=-h?clamp(entry,0,span):span
   }
   let disc=b*b-a*c
   if(disc<0)return span
   const k=Math.sqrt(disc),near=(b-k)/Math.max(a,.000001),far=(b+k)/Math.max(a,.000001)
   let y0=q.y/(dir.y||1e-8),y1=(q.y+h)/(dir.y||1e-8)
   const begin=Math.max(0,near,Math.min(y0,y1)),end=Math.min(span,far,Math.max(y0,y1))
   return begin<end?begin:span
 }
 strike(unit,damage,pos,incoming){
  if(this.battle)return this.battle.damage(this,unit,damage,pos,incoming)
  if(unit.pilot&&unit.grace>0)return
  if(unit.cloaked)this.unveil()
  impact(unit,damage,pos,incoming)
  if(unit!==this.actor)this.connections++;else if(this.mercy)damage=Math.max(1,Math.round(damage*this.mercy)) // the easy way through the story
  damage=Math.min(unit.hp,damage);unit.hp-=damage
  if(unit===this.actor){recordHit(this,incoming,unit,pos);this.me.hurt=this.t;this.damage=.75;this.shake=this.foot?.106:.27;this.emit('hurt');if(!unit.hp)this.result='lost'}
  else{
    this.hit=.15;this.emit('impact');confirm(this,unit,damage,unit.hp?'hit':'kill')
    if(!unit.hp){
     if(unit.drone){this.droneKills++;this.emit('explode',unit.p.clone(),.23)}
     else{this.kills++;if(this.foot)this.footKills++;this.emit('explode',unit.p.clone().add(v(0,8,0)))}
    }
  }
  if(unit.hp)this.emit(unit.pilot||unit.drone?'spark':'struck',pos,damage)
 }
 tickProjectiles(dt){
  for(let i=this.shots.length-1;i>=0;i--){
   let q=this.shots[i];q.life-=dt
   if(q.type===6){if(this.sensorStep(q,dt))this.shots.splice(i,1);continue}
   if(q.type===0)q.vel.y-=9.81*dt
   let dir=q.vel.clone().normalize(),span=q.vel.length()*dt,dist=this.wall(q.p,dir,span),obj=null
   for(let e of q.hostile?[this.actor]:this.targets){
     if(e.hp<=0)continue
     let hit=this.contact(q.p,dir,dist,e,.26)
     if(hit<dist){dist=hit;obj=e}
   }
   q.p.addScaledVector(dir,dist)
   if(dist<span||q.life<=0){
    if(obj===this.me&&obj.guard>.7&&obj.shield>0&&dir.x*Math.sin(obj.yaw)+dir.z*Math.cos(obj.yaw)>.5){
     obj.shield=Math.max(0,obj.shield-q.damage*1.17);obj.shieldDelay=1.5
     impact(obj,q.damage,q.p,dir,true)
     this.blocked=.31;this.shake=.078;this.parries++;this.emit('block',q.p.clone())
    }else if(obj)this.strike(obj,q.damage,q.p,dir)
    if(q.type===1||q.type===5){
     this.emit('explode',q.p,q.splash?.62:.46)
     for(let e of this.targets){
      const mid=e.p.clone().add(v(0,e.pilot?1:e.sentry?0:8,0));if(e!==obj&&e.hp>0&&mid.distanceTo(q.p)<18&&this.clear(q.p,mid))this.strike(e,q.splash||38,q.p)
     }
    }else if(!obj&&dist<span)this.emit('spark',q.p)
    this.shots.splice(i,1)
   }
  }
 }
 enemy(e,dt){
  if(!e.hp){
   e.dead+=dt
   if(e.dummy&&e.dead>4.5&&e.p.distanceTo(this.actor.p)>10){e.hp=e.max;e.dead=0}
   return
  }
  if(e.dummy)return
  const m=this.actor,delta=m.p.clone().sub(e.p),range=delta.length()
  e.yaw=Math.atan2(-delta.x,-delta.z);e.pitch=Math.atan2(delta.y,Math.max(1,range))
  let muzzle=e.p.clone().add(v(3.28,12,-6.45).applyAxisAngle(up,e.yaw))
  let dest=m.p.clone().add(v(0,this.foot?1.05:10,0)),los=(!m.cloaked||range<18)&&this.clear(muzzle,dest)
  if(los){
   let forward=range>(e.boss?68:86)?1:range<38?-.58:0
   e.vel.set(Math.cos(this.t*.63)*.67*e.turn,0,-forward).applyAxisAngle(up,e.yaw).multiplyScalar(e.boss?8:6)
  }else{
   const row=-106-Math.round((-e.p.z-106)/86)*86,street=92*Math.round(e.p.x/92)
   const goAcross=Math.abs(e.p.x-m.p.x)>32&&Math.abs(row-e.p.z)<11
   const pos=goAcross?v(m.p.x,0,row):v(street,0,e.p.z+Math.sign(delta.z||1)*18)
   e.vel.copy(pos.sub(e.p)).normalize().multiplyScalar(8)
  }
  if(range<10)e.vel.copy(delta).setY(0).normalize().multiplyScalar(-12)
  e.vel.y=-.2
  this.collide(e,3.6,18,dt);this.updateGait(e,dt,Math.hypot(e.vel.x,e.vel.z))
  e.delay-=dt
  if(los&&range<270&&e.delay<=0){
    e.delay=(e.boss?1.25:2.18)+Math.random()*.63;e.recoil=1
    let speed=e.boss?99:81
    dest.addScaledVector(m.vel,.5*range/speed);dest.x+=(Math.random()-.5)*(this.foot?1.5:5)
    this.shots.push(numbered({p:muzzle,vel:dest.sub(muzzle).setLength(speed),type:4,damage:e.boss?24:14,life:4.12,hostile:true},LOOK.RIFLE))
    this.emit('hostile',range)
  }
 }
 tick(dt,input){
  if(this.result)return
  if(this.battle)return this.battle.step(dt,input)
  this.t+=dt;this.blocked=Math.max(0,this.blocked-dt);this.muzzleFlash=Math.max(0,this.muzzleFlash-dt);this.damage=Math.max(0,this.damage-dt*1.47);this.hit=Math.max(0,this.hit-dt);this.shake*=Math.exp(-9*dt)
  if(this.foot){this.shoulder(dt,none);walkStep(this,dt,input)}
  else this.stride(dt,input)
  if(this.stage===0&&(this.actor.p.z< -40||Math.abs(this.actor.p.x)>57))this.wave()
  droneStep(this,dt)
  for(let e of this.enemies)this.enemy(e,dt)
  if(!this.foot)for(let e of this.enemies){
   if(!e.hp||Math.abs(this.me.p.y-e.p.y)>17.2)continue
   const dx=this.me.p.x-e.p.x,dz=this.me.p.z-e.p.z,r=Math.hypot(dx,dz)
   if(r<8.1&&r>.0001){
    let vx=this.me.vel.x,vz=this.me.vel.z
    this.me.vel.x=dx*(8.1-r)/(dt*r);this.me.vel.z=dz*(8.1-r)/(dt*r)
    let vy=this.me.vel.y;this.me.vel.y=0
    this.collide(this.me,3.45,18.4,dt)
    let vn=Math.min(0,(vx*dx+vz*dz)/(r*r))
    this.me.vel.set(vx-vn*dx,vy,vz-vn*dz)
   }
  }
  this.tickProjectiles(dt)
  stepDrive(this.me,dt)
  for(const e of this.enemies)stepDrive(e,dt)
  if(!this.practice&&this.stage&&this.enemies.every(e=>!e.hp)){
    if(!this.next){this.next=this.t+2.4;this.completed=this.stage;this.actor.hp=Math.min(this.actor.max,this.actor.hp+(this.foot?23:36));this.emit('status',this.foot?'エリア制圧  /  HP回復':'エリア制圧  /  装甲回復')}
    if(this.t>=this.next&&!this.result){if(this.stage===waves.length)this.result='win';else this.wave()}
  }
 }
}
