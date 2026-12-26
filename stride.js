import {v,clamp,ease,mix,TAU} from './parts.js'

export const WALK=1.75,RUN=5.6,DASH=24
// One complete gait cycle goes from one heel strike to the next on the
// same foot. Speed controls both cadence and double support.
export function gait(speed){
 const run=ease((speed-1.86)/2.42)
 const length=mix(.88+.32*Math.min(1.9,speed),2.13+.125*Math.min(speed,RUN),run)
 const contact=mix(.59,.278,run)
 return {length,contact,run}
}
export function targetSpeed(m,input){
 if(m.jet)return DASH
 if(m.air)return 11.5
 const amount=Math.min(1,Math.hypot(input.x,input.z))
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
// Sole points are measured from the Blender boot's ankle origin, in metres.
// First place both boot targets, then lower the pelvis enough to keep the
// supporting leg in reach without scaling a thigh or a shin.
export function bodyPose(u,t){
 const step=u.cycle*TAU,walk=u.pace||0
 const {run,contact,length}=gait(u.strideSpeed??5)
 const f=u.moveF??u.forward??1,x=u.moveX??u.strafe??0,turn=u.turn||0
 const flight=u.flight??+!u.ground,thrust=u.thrust??+u.jet,climb=u.climb||0
 const suspended=Math.max(flight,thrust),brake=u.brake||0
 const landing=compression(u)
 const bank=clamp(x*(.09*walk+.27*flight+.36*thrust)-turn*(.08+.27*suspended),-.58,.58)
 const phase=step-Math.PI*contact
 const weight=-Math.cos(phase)*walk,hipYaw=-.14*Math.sin(phase)*walk-.26*x*walk
 const dip=walk*(.043+.041*run+(.017+.017*run)*Math.cos(phase*2)*(2*run-1))
 const hip=v(weight*(.034-run*.019)+bank*.074,.942-dip-.154*landing+thrust*(1-flight)*.102,brake*.073)
 const feet=[]
 for(const sign of [-1,1]){
  const p=(u.cycle+(sign>0?.5:0))%1
  const swing=clamp((p-contact)/(1-contact)),swingArc=Math.sin(Math.PI*swing)
  const heel=ease(1-p/.094),toe=ease((p-contact*.75)/(contact*.25))*(1-ease(swing/.44))
  const travel=(p<contact?p-contact*.5:contact*.5*Math.cos(Math.PI*swing)+.038*Math.sin(TAU*swing))*length*walk
  let pitch=walk*(.135*heel-.39*toe-swingArc*(.088+.38*run)*Math.cos(swing*Math.PI)+.14*ease((swing-.78)/.22))
  const sole=.109*Math.cos(pitch)+Math.max(.085*Math.sin(pitch),-.209*Math.sin(pitch))
  const y=sole+walk*swingArc**1.55*(.097+.18*run+.067*Math.cos(swing*Math.PI))
  const ankle=v(sign*Math.max(.078,.122-sign*travel*x*.79),y,travel*f+x*.1*sign*walk)
  const tuck=(sign<0?.1:-.076)+.026*Math.sin(3*t+sign)
  const spread=thrust*(1-.72*brake),dive=clamp(-climb)
  const trail=v(sign*(.163+.066*brake)-x*(.19*flight+.24*thrust),
    .258+tuck+.113*climb+.19*spread-.065*dive,
    .07+tuck+f*(.18*flight+.313*spread)-.178*brake)
  ankle.lerp(trail,suspended)
  pitch=mix(pitch,-.38-.51*spread+.21*dive+.08*sign,suspended)
  const anchor=v(sign*.095,0,0).applyAxisAngle(v(0,1,0),hipYaw)
  const dx=ankle.x-hip.x-anchor.x,dz=ankle.z-hip.z-anchor.z
  hip.y=Math.min(hip.y,ankle.y+Math.sqrt(Math.max(.02,.838**2-dx*dx-dz*dz)))
  feet.push({ankle,pitch,anchor,yaw:-sign*.10-.31*x*walk-.19*turn,roll:-bank*.42*suspended})
 }
 // Keep the eye line independent of the chest. Under forward thrust the
 // pack leads and the boots trail. Braking swings both legs back under it.
 const pitch=-.054-.155*run*walk-.11*(u.lean||0)-.27*landing+.19*brake-.17*f*flight-(f>0?.64:.32)*f*thrust+.13*climb
 return {hip,hipYaw,weight,pitch,bank,feet,walk,run,thrust,flight,landing,climb,turn,brake}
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
