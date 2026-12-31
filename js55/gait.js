import {v,clamp,ease,mix,TAU} from './parts.js'

export const WALK=1.75,RUN=5.6,DASH=24
// One complete gait cycle goes from one heel strike to the next on the
// same foot. Up to a brisk walk the step grows with speed. Beyond that the
// cadence climbs slowly, 1.2 to 1.7 cycles a second, and the stride opens up.
export function gait(speed){
 const run=ease((speed-1.86)/2.42)
 const length=speed<=WALK?.88+.32*speed:speed/(1.215+(speed-WALK)*.1235)
 // The planted foot covers no more ground than a leg can span.
 const contact=Math.min(mix(.59,.26,run),.865/length)
 return {length,contact,run}
}
export function targetSpeed(m,input){
 if(m.jet)return DASH
 const aims=input.focus&&!m.jet,most=m.weapon===1?2.3:3.2 // with the eye at the sight nobody runs
 if(m.air)return aims?most*2.6:11.5
 const amount=Math.min(1,Math.hypot(input.x,input.z))
 if(aims&&amount>.001)return Math.min(most/amount,WALK/Math.min(.54,amount))
 const forward=-input.z/Math.max(.001,Math.hypot(input.x,input.z))
 const cap=forward>0?4.24+1.36*forward:4.24+.84*forward
 if(input.slow||amount<.001)return WALK
 if(amount<=.54)return WALK/.54
 return mix(WALK,cap,(amount-.54)/.46)/amount
}
// Animation parameters are integrated at the simulation rate. Consume
// actual displacement after contacts, so pushing a wall makes no steps.
export function locomotion(m,dt,wasGround,vy,emit){
 const damp=(key,x,rate)=>m[key]+=(x-m[key])*(1-Math.exp(-dt*rate))
 const speed=Math.hypot(m.vel.x,m.vel.z)
 const stride=m.ground&&!m.air&&!m.jet
 const c=Math.cos(m.yaw),s=Math.sin(m.yaw)
 const side=m.vel.x*c-m.vel.z*s,forward=-m.vel.x*s-m.vel.z*c
 const accel=(speed-m.speed)/dt
 m.speed=speed
 damp('strideSpeed',stride?Math.min(speed,RUN):0,14)
 const rate=gait(m.strideSpeed)
 if(speed>.07){
  const base=m.air&&!m.jet?Math.max(speed,3.6):speed
  damp('moveX',side/base,16)
  damp('moveF',forward/base,16)
 }else if(!m.jet){
  // Come upright again instead of holding the last strafe angle in hover.
  damp('moveX',0,7.5);damp('moveF',m.air?.12:1,7.5)
 }
 const change=Math.atan2(Math.sin(m.yaw-(m.previousYaw??m.yaw)),Math.cos(m.yaw-(m.previousYaw??m.yaw)))
 m.previousYaw=m.yaw
 damp('turn',clamp(change/dt*.32,-1,1),9)
 damp('pace',stride?clamp(speed/.82):0,stride?17:11)
 damp('flight',+(!m.ground||m.air),m.ground?18:8)
 damp('thrust',+m.jet,m.jet?10:6)
 damp('climb',clamp(m.vel.y*.10,-1,1),8)
 damp('brake',clamp(-accel/24)*clamp(speed/2),14)
 damp('lean',clamp(accel/19,-1,1),9)
 if(!wasGround&&m.ground){
  m.touchdown=clamp((-vy-.55)/10)
  m.landing=1;m.flight=Math.min(.25,m.flight)
  if(m.touchdown>.08)emit('land')
 }
 m.landing=Math.max(0,m.landing-dt*3.25)
 if(stride){
  const before=m.cycle
  m.cycle=(m.cycle+Math.min(speed,RUN)*dt/rate.length)%1
  if(m.pace>.25&&Math.floor(before*2)!==Math.floor(m.cycle*2))emit('footstep')
 }
}
// The impulse controls compression depth, independently of its duration.
export const compression=u=>(u.touchdown??1)*Math.sin(Math.PI*(u.landing||0))**2
// Joint angles of the free leg from toe-off (0) to the next strike (1), in
// degrees: thigh forward of vertical, knee flexion, sole (toes up positive).
// The runner's heel comes up behind the thigh, the knee drives forward and
// the shin swings out only then. A walker's foot just clears the floor.
const FREE=[
 [[0,-6,36,-34],[.25,12,58,-37],[.5,25,50,-16],[.75,29,24,5],[.92,25,6,15],[1,23,5,16]],
 [[0,-22,20,-39],[.2,-13,80,-86],[.4,19,114,-90],[.6,47,104,-56],[.78,53,64,-12],[.92,40,24,9],[1,28,15,6]]
].map(keys=>{
 const slope=(i,c)=>{const a=keys[Math.max(0,i-1)],b=keys[Math.min(keys.length-1,i+1)];return (b[c]-a[c])/(b[0]-a[0])}
 return Array.from({length:49},(_,n)=>{
  const s=n/48;let i=0;while(i<keys.length-2&&s>keys[i+1][0])i++
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],t=(s-a[0])/h,q=t*t,w=q*t
  return [1,2,3].map(c=>((2*w-3*q+1)*a[c]+(w-2*q+t)*h*slope(i,c)+(3*q-2*w)*b[c]+(w-q)*h*slope(i+1,c))*Math.PI/180)
 })
})
const THIGH=.43,SHIN=.41,SOLE=.109,TOE=.209,HEEL=.085
function free(s,run){
 const x=clamp(s)*48,i=Math.min(47,Math.floor(x)),k=x-i
 const at=c=>mix(mix(FREE[0][i][c],FREE[0][i+1][c],k),mix(FREE[1][i][c],FREE[1][i+1][c],k),run)
 const a=at(0),b=a-at(1)
 return {z:-THIGH*Math.sin(a)-SHIN*Math.sin(b),y:-THIGH*Math.cos(a)-SHIN*Math.cos(b),pitch:at(2)}
}
const rest=pitch=>SOLE*Math.cos(pitch)+Math.max(HEEL*Math.sin(pitch),-TOE*Math.sin(pitch))
// Height of the hips. A runner sinks onto the bent leg and leaves the ground
// after toe-off; a walker rises over a straight leg.
const hipLine=(p,run)=>mix(.914-.017*Math.cos(TAU*(2*p-.12)),.909-.030*Math.cos(TAU*(2*p-.2)),run)
// The planted foot. It rolls over the heel, then the toe, and whichever
// touches stays where it is on the ground.
function planted(p,contact,length,run,ahead){
 const u=p/contact,back=clamp(-ahead)
 const roll=ease((u-mix(.55,.46,run))/mix(.62,.70,run))
 const pitch=mix(mix(.29,.10,run)*ease(1-u/.2)-mix(.92,.90,run)*roll,-.26*ease(1-u/.35)-.20*roll,back)
 const c=Math.cos(pitch),s=Math.sin(pitch)
 const lever=pitch<0?SOLE*s+TOE*c-TOE:SOLE*s-HEEL*c+HEEL
 return {along:(p-contact*mix(mix(.45,.35,run),.54,back))*length,lever,y:rest(pitch),pitch}
}
// First place both boot targets, then lower the pelvis enough to keep the
// supporting leg in reach without scaling a thigh or a shin.
export function bodyPose(u,t){
 const walk=u.pace||0
 const {run,contact,length}=gait(u.strideSpeed??5)
 const f=u.moveF??u.forward??1,x=u.moveX??u.strafe??0,turn=u.turn||0
 const flight=u.flight??+!u.ground,thrust=u.thrust??+u.jet,climb=u.climb||0
 const suspended=Math.max(flight,thrust),brake=u.brake||0
 const landing=compression(u)
 const bank=clamp(x*(.055*walk+.27*flight+.36*thrust)-turn*(.08+.27*suspended),-.58,.58)
 // Hips and knees turn into a sidestep, so the legs still stride forward.
 const heading=x*(f>0?1.07-.43*f:Math.max(-.75,1.07+3*f))*walk*(1-suspended)
 const ch=Math.cos(heading),sh=Math.sin(heading),ahead=f*ch+x*sh,aside=x*ch-f*sh
 const phase=u.cycle*TAU-Math.PI*contact
 const weight=-Math.cos(phase)*walk
 // The hip of the leading thigh goes with it; the shoulders answer.
 const lead=Math.cos(TAU*(u.cycle-.86))*walk
 const hipYaw=-heading*.60-mix(.075,.115,run)*lead*clamp(ahead,-1,1)
 const hip=v(weight*mix(.030,.016,run)+bank*.074,mix(.942,hipLine(u.cycle,run),walk)-.154*landing+thrust*(1-flight)*.102,brake*.073)
 const feet=[],stride=clamp(ahead*1.7-.25),side=v()
 for(const sign of [-1,1]){
  const p=(u.cycle+(sign>0?.5:0))%1
  const anchor=v(sign*.095,0,0).applyAxisAngle(v(0,1,0),hipYaw)
  let along,lever,y,pitch,gap=mix(.088,.060,run)
  if(p<contact)({along,lever,y,pitch}=planted(p,contact,length,run,ahead))
  else{
   const s=(p-contact)/(1-contact),arc=Math.sin(Math.PI*s),q=s*s,w=q*s
   const from=planted(contact-1e-6,contact,length,run,ahead),to=planted(0,contact,length,run,ahead)
   // A low swing for sidesteps and backing up. It leaves and meets the
   // ground at the ground's own speed.
   const rate=length*(1-contact)*.62
   const low=(2*w-3*q+1)*from.along+(w-2*q+s)*rate+(3*q-2*w)*to.along+(w-q)*rate
   const e0=(1-s)**3,e1=w,h=hipLine(p,run),now=free(s,run),a=free(0,run),b=free(1,run),h0=hipLine(contact,run),h1=hipLine(0,run)
   const joint=now.z+(from.along+from.lever-a.z)*e0+(to.along+to.lever-b.z)*e1
   const rise=h+now.y+(from.y-h0-a.y)*e0+(to.y-h1-b.y)*e1
   const sole=now.pitch+(from.pitch-a.pitch)*e0+(to.pitch-b.pitch)*e1
   const flat=from.pitch*(1-ease(s/.45))+to.pitch*ease((s-.6)/.4)
   along=low;lever=mix(from.lever*(1-ease(s/.45))+to.lever*ease((s-.6)/.4),joint-low,stride)
   pitch=mix(flat,sole,stride)
   y=Math.max(mix(rest(flat)+arc**1.4*mix(.085,.17,run),rise,stride),rest(pitch)+.016*arc)
   gap+=arc*mix(.018,.055,run)
  }
  // Along the legs, across them, then turned with them.
  const ax=sign*gap-along*aside*walk,az=along*ahead+lever*(ahead<0?1:Math.max(.35,ahead))
  const ankle=v(sign*.122,SOLE,0).lerp(side.set(ax*ch-az*sh,y,az*ch+ax*sh),walk)
  pitch*=walk
  const tuck=(sign<0?.1:-.076)+.026*Math.sin(3*t+sign)
  const spread=thrust*(1-.72*brake),dive=clamp(-climb)
  const trail=v(sign*(.163+.066*brake)-x*(.19*flight+.24*thrust),
    .258+tuck+.113*climb+.19*spread-.065*dive,
    .07+tuck+f*(.18*flight+.313*spread)-.178*brake)
  ankle.lerp(trail,suspended)
  pitch=mix(pitch,-.38-.51*spread+.21*dive+.08*sign,suspended)
  const dx=ankle.x-hip.x-anchor.x,dz=ankle.z-hip.z-anchor.z
  if(p<contact||suspended>.02||walk<.98)hip.y=Math.min(hip.y,ankle.y+Math.sqrt(Math.max(.02,.838**2-dx*dx-dz*dz)))
  feet.push({ankle,pitch,anchor,yaw:-heading-sign*mix(.10,.045,run*walk)-.19*turn,roll:-bank*.42*suspended})
 }
 // Keep the eye line independent of the chest. Under forward thrust the
 // pack leads and the boots trail. Braking swings both legs back under it.
 const pitch=-.054-walk*(run*(.215*clamp(ahead,-.35,1)*clamp(f,-.5,1)-.022*Math.cos(phase*2))+(1-run)*.03)-.11*(u.lean||0)-.27*landing+.19*brake-.17*f*flight-(f>0?.64:.32)*f*thrust+.13*climb
 return {hip,hipYaw,lead,phase,weight,pitch,bank,feet,walk,run,ahead,heading,thrust,flight,landing,climb,turn,brake}
}
// The hangar uses the same pose inputs and timing as the field.
export function previewPilot(u,t,mode,weapon){
 const flying=mode==='fly',dash=mode==='dash',walk=mode==='walk',run=mode==='run'
 const speed=walk?WALK:run?RUN:0
 return {...u,weapon,cycle:(t*speed/gait(speed).length)%1,pace:+(walk||run),
  pitch:.025,yaw:0,jet:dash,air:flying||dash,ground:!(dash||flying),flight:+(dash||flying),
  thrust:dash?.94+.06*Math.sin(4*t):0,climb:flying?.4*Math.cos(3*t):0,moveF:flying?.12:1,
  moveX:dash?.42*Math.sin(2*t):0,turn:dash?.37*Math.cos(2*t):0,strideSpeed:speed,
  landing:0,lean:0,brake:0,flash:0,recoil:0,reload:0}
}
