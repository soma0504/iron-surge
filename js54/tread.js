// Where a machine puts its feet. A sole that carries weight stays on its spot of ground until it is
// lifted again, however the body above it speeds up, brakes or turns. The hips follow the feet, not
// the other way round. Nothing here is part of the fight: every device works it out for the picture,
// for its own machine and for everybody else's, from the place, speed and rhythm it already knows.
import {clamp,ease,mix} from './parts.js'

export const SOLE=1.04
const SPREAD=[.32,.86,.72,.32] // sidesteps need more room, most of all between broad shins
const TOE=2.25,HEEL=1.3 // how far the edges of the sole are from the ankle
// Up to this speed the legs carry the machine. Above it the soles are off the ground and it glides.
export const STRIDE=15.5
// One whole cycle, left foot to left foot: metres, and the share of it during which a foot stands.
// `side` is how much of the way goes sideways: those steps are shorter and quicker.
export function plan(speed,side=0){
 const length=(6.4+.46*Math.min(speed,20))*(1-.24*Math.min(1,Math.abs(side)))
 return {length,contact:Math.min(.62-.0085*Math.min(speed,20),6.5/length)}
}
// The foot that comes down first when the machine stops: the one on the side it is going to.
export const leading=(side,fore)=>side>.5?1:side<-.5?-1:fore<-.3?1:-1
const turnTo=a=>Math.atan2(Math.sin(a),Math.cos(a))
const near=(rate,dt)=>1-Math.exp(-rate*dt)
const half=s=>1.40+1.92*(1-s) // from the middle of the machine to the ankle, walking and standing

// A tilted sole turns about the edge that touches: how far that carries the ankle forward, and its height.
const edge=th=>{const q=Math.abs(th),C=Math.cos(q),S=Math.sin(q);return th<0?[TOE-TOE*C+SOLE*S,SOLE*C+TOE*S]:[HEEL*C-SOLE*S-HEEL,SOLE*C+HEEL*S]}

export class Tread{
 constructor(){this.feet=[-1,1].map(sign=>({sign,x:0,y:0,z:0,yaw:0,pitch:0,tp:0,tr:0,down:true,s:0,T:.4,fx:0,fy:0,fz:0,fyaw:0,tx:0,ty:0,tz:0,tyaw:0,rested:9,local:[0,SOLE,0,0,0,0]}))
  this.w=0;this.hip=0;this.rate=0;this.who=null;this.n=0;this.falls=[];this.go=false;this.moving=0;this.landed=9;this.reach=0;this.wide=0}
 // Both feet where a machine at this moment of its walk would have them, without any history.
 snap(o){
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),sp=Math.hypot(o.vx,o.vz),{length,contact}=plan(sp,this.beside(o,sp)),on=sp>1.2&&o.pace>.1&&!o.jet&&o.ground;this.yaw=o.yaw;this.rate=o.rate||0;this.moving=on?1:0;this.go=on;this.hip=on?this.heading(o,sp):0;this.wide=on?Math.abs(this.beside(o,sp)):0;this.falls.length=0
  for(const f of this.feet){
   const w=(half(this.moving)+SPREAD[o.role||0]*this.wide)*f.sign,z0=on?0:-.248*f.sign,h=this.hip,cx=on?Math.cos(o.yaw+h):c,sx=on?Math.sin(o.yaw+h):s
   f.x=o.x+w*cx+z0*sx;f.z=o.z-w*sx+z0*cx;f.y=o.y;f.tp=f.tr=f.gp=f.gr=0;f.plant=f.quick=f.flat=false;f.yaw=o.yaw+(on?h:this.out(f,0));f.pitch=0;f.down=true;f.s=1;f.rested=9
   if(on){
    const ph=(o.cycle+(f.sign>0?.5:0))%1,t=length/sp
    if(ph<contact){const k=(contact/2-ph)*t,g=this.fore(f,o,sp);f.x+=o.vx*k;f.z+=o.vz*k;f.pitch=(g>0?-.62*g:-.10*g)*ease((ph/contact-.60)/.42)}
    else{const u=(ph-contact)/(1-contact),a=(contact/2-ph)*t,b=(1+contact/2-ph)*t;f.down=false;f.s=u;f.fx=f.x+o.vx*a;f.fz=f.z+o.vz*a;f.fy=o.y;f.fyaw=f.yaw;f.tx=f.x+o.vx*b;f.tz=f.z+o.vz*b;f.ty=o.y;f.tyaw=f.yaw;f.x=mix(f.fx,f.tx,ease(u));f.z=mix(f.fz,f.tz,ease(u));f.y=o.y+this.high(f)*Math.sin(Math.PI*u**.82);f.pitch=this.swingPitch(f,u,o,sp)}
   }
  }
 }
 // The legs turn into a sidestep, so that they go on striding forward under a chest that keeps its aim.
 heading(o,sp){
  if(sp<.6)return this.hip
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=(o.vx*c-o.vz*s)/sp,f=(-o.vx*s-o.vz*c)/sp
  return -x*(f>-.02?1.08-.50*Math.max(0,f):Math.max(-.62,1.08+3.6*f))*clamp(sp/5)
 }
 beside(o,sp){return sp<.5?0:(o.vx*Math.cos(o.yaw)-o.vz*Math.sin(o.yaw))/sp}
 out(f,m){return -f.sign*(.05+.34*(1-m))}
 fore(f,o,sp){return sp<.5?0:(-o.vx*Math.sin(f.yaw)-o.vz*Math.cos(f.yaw))/sp*clamp(sp/9)}
 swingPitch(f,u,o,sp){const k=this.fore(f,o,sp);return mix(k>0?-.62*k:-.10*k,k>0?.21*k:.22*k,ease((u-.22)/.62))-.20*Math.sin(Math.PI*u)*Math.max(.35,k)}
 // o: x y z yaw vx vy vz jet ground cycle pace dt guard, floor(x,z,y) or nothing on a flat deck,
 // soles: where the last picture had the two feet, seen from the machine.
 step(o){
  const {dt}=o,sp=Math.hypot(o.vx,o.vz),c=Math.cos(o.yaw),s=Math.sin(o.yaw),stands=o.ground&&!o.jet&&(sp<STRIDE||o.still),A=this.feet
  this.falls.length=0
  if(this.who!==o.who||o.cut||Math.hypot(o.x-this.px,o.z-this.pz)>6+sp*dt*2.5){this.who=o.who;this.snap(o);this.w=stands?1:0;this.was=stands;this.landed=9;this.yaw=o.yaw;this.base=o.y}
  this.px=o.x;this.pz=o.z
  if(dt>0){const r=clamp(turnTo(o.yaw-this.yaw)/dt,-2.4,2.4);this.rate+=(r-this.rate)*near(14,dt);this.yaw=o.yaw}
  const across=this.beside(o,sp),{length,contact}=plan(sp,across),freq=sp/length
  this.wide+=((stands&&this.go?Math.abs(across):0)-this.wide)*near(9,dt)
  this.go=sp>(this.go?.9:1.7)&&o.pace>.08
  this.moving+=((stands&&this.go?clamp(sp/5):0)-this.moving)*near(9,dt)
  this.hip+=((stands&&this.go?this.heading(o,sp):0)-this.hip)*near(6.5,dt)
  if(!stands){
   // Off the ground: the feet go with the machine and the flying pose takes over.
   if(this.was)for(const f of A)this.keep(f,o,c,s)
   this.was=false;this.w*=1-near(8.5,dt);if(this.w<.002)this.w=0
   const h=!o.ground&&o.vy<-3&&o.floor?o.y-o.floor(o.x,o.z,o.y+1):99;this.reach+=((h<90?ease(1.25-h/(-o.vy*.42)):0)-this.reach)*near(22,dt)
   this.write(o,c,s,true);return this
  }
  this.reach*=1-near(20,dt)
  if(!this.was){
   // Back on the ground. The feet start from wherever the picture last had them.
   const lead=sp>4?leading((o.vx*c-o.vz*s)/sp,(-o.vx*s-o.vz*c)/sp):0
   for(const f of A){
    const q=o.soles?.[f.sign>0?1:0]||f.local,[a,r]=edge(q[3]),x=q[0]+Math.sin(q[4])*a,z=q[2]+Math.cos(q[4])*a;f.x=o.x+x*c+z*s;f.z=o.z-x*s+z*c;f.y=o.y+q[1]-r;f.pitch=q[3];f.yaw=o.yaw+q[4];f.tp=0;f.tr=q[5]
    this.lift(f,lead?f.sign===lead?.10:.27:.09);f.plant=lead===f.sign;f.flat=true
   }
   this.was=true;this.w=1;this.landed=0;this.base=o.y
  }
  this.w=1;this.landed+=dt
  const [L,R]=A,tick=(this.n++&3)===0
  for(const f of A){
   const other=f===L?R:L,ph=(o.cycle+(f.sign>0?.5:0))%1
   // Seen from the hip: how far behind or ahead the foot stands.
   const dx=f.x-o.x,dz=f.z-o.z
   if(f.down){
    f.rested+=dt
    const goal=this.neutral(f,o,sp,.10,0),far=Math.hypot(goal[0]-f.x,goal[1]-f.z),turned=Math.abs(turnTo(goal[2]-f.yaw))
    if(this.go){
     if(ph>=contact&&ph<.94&&(other.down||contact<.5)||(Math.hypot(dx,dz)>4.9||Math.abs(f.y-o.y)>1.9)&&other.down)this.lift(f,.3)
    }else if(other.down&&other.rested>.035&&f.rested>.05&&(far>.62&&this.landed>.55||turned>.24)){
     // Standing: small steps, one foot at a time, the worse one first.
     const g=this.neutral(other,o,sp,.10,0),worse=Math.hypot(g[0]-other.x,g[1]-other.z)+2.6*Math.abs(turnTo(g[2]-other.yaw))
     if(far+2.6*turned>=worse-.01)this.lift(f,clamp(.46-.115*Math.abs(this.rate),.25,.46))
    }
    // Weight on the sole: flat at once, and the heel comes up as the machine passes over it.
    const k=this.go?this.fore(f,o,sp):0,u=ph/contact,roll=this.go&&ph<contact?ease((u-.60)/.42):0
    f.pitch+=((k>0?-.62*k:-.10*k)*roll-f.pitch)*near(roll>0?26:20,dt)
   }
   if(!f.down){
    let left
    if(this.go&&!f.plant&&ph>=contact*.9&&this.landed>.3){left=Math.max(dt,(1-ph)/Math.max(.2,freq));f.s=Math.min(1,f.s+Math.min(dt/.17,Math.max((1-f.s)*Math.min(1,dt/left),dt/.62)))}
    else{left=Math.max(0,(1-f.s)*f.T);f.s=Math.min(1,f.s+dt/f.T)}
    const goal=this.neutral(f,o,sp,left,this.go?contact/Math.max(.2,freq)/2:0)
    // The spot is chosen early; close to the ground it hardly moves any more.
    {const k=f.ty===null?1:near(26*(1-f.s)**2+1.5,dt);f.tx+=(goal[0]-f.tx)*k;f.tz+=(goal[1]-f.tz)*k;f.tyaw+=turnTo(goal[2]-f.tyaw)*k}
    if(tick||f.s>=1||f.ty===null){const h=this.height(o,f.tx,f.tz);f.ty=h===null?this.base:h}
    const e=ease(f.s),high=f.plant||f.quick?.1:f.flat?.45:this.high(f)
    f.x=mix(f.fx,f.tx,e);f.z=mix(f.fz,f.tz,e);f.y=mix(f.fy,f.ty,e)+high*Math.sin(Math.PI*Math.min(1,f.s**.82))
    f.yaw=f.fyaw+turnTo(f.tyaw-f.fyaw)*ease((f.s-.08)/.8)
    f.pitch+=((f.flat?.16*this.fore(f,o,sp)*(1-f.s):this.go?this.swingPitch(f,f.s,o,sp):-.24*Math.sin(Math.PI*f.s))-f.pitch)*near(30,dt)
    f.tp*=1-near(12,dt);f.tr*=1-near(12,dt)
    if(f.s>=1){
     f.down=true;f.rested=0;f.x=f.tx;f.z=f.tz;f.y=f.ty;f.gp=f.gr=0
     if(o.floor){ // lay the sole on the slope
      const cy=Math.cos(f.yaw),sy=Math.sin(f.yaw),h=(a,b)=>{const q=this.height(o,f.x+a*cy+b*sy,f.z-a*sy+b*cy);return q===null?f.y:q}
      f.gp=clamp(Math.atan2(h(0,-1.9)-h(0,1.2),3.1),-.34,.34);f.gr=clamp(Math.atan2(h(1,0)-h(-1,0),2),-.26,.26)
     }
     this.falls.push({x:f.x,y:f.y,z:f.z,sign:f.sign,force:f.plant?1.6:f.quick?1.1:this.go?clamp(sp/13,.3,1):.3,plant:!!f.plant});f.plant=f.quick=f.flat=false
    }
   }else{const k=near(24,dt);f.tp+=((f.gp||0)-f.tp)*k;f.tr+=((f.gr||0)-f.tr)*k}
  }
  // Steps are taken by the machine, not by the camera: the ground under the hips rises and sinks smoothly.
  this.base+=(o.y-this.base)*near(18,dt)
  this.write(o,c,s,false);return this
 }
 high(f){return clamp(.5+.16*Math.hypot(f.tx-f.fx,f.tz-f.fz),.5,1.6)}
 lift(f,T){f.down=false;f.s=0;f.T=T;f.fx=f.x;f.fy=f.y;f.fz=f.z;f.fyaw=f.yaw;f.quick=T<.095;f.ty=null}
 height(o,x,z){
  if(!o.floor)return o.y
  const h=o.floor(x,z,o.y+2.4);return Math.abs(h-o.y)>2.1?null:h
 }
 // Where this foot belongs `ahead` seconds from now, half a stance in front of the hip.
 neutral(f,o,sp,ahead,rest){
  const m=this.moving,brake=o.slow?.45:1,yaw=o.yaw+this.rate*Math.min(.4,ahead+rest),h=yaw+this.hip,cx=Math.cos(h),sx=Math.sin(h),t=ahead*brake+rest*(o.slow?.6:1)
  const w=(half(m)+SPREAD[o.role||0]*this.wide+.07*(o.guard||0))*f.sign,z=-.248*f.sign*(1-m)
  return [o.x+o.vx*t+w*cx+z*sx,o.z+o.vz*t-w*sx+z*cx,h+this.out(f,m)]
 }
 keep(f,o,c,s){const x=f.x-o.x,z=f.z-o.z;f.lx=x*c-z*s;f.lz=x*s+z*c;f.ly=f.y-o.y;f.lyaw=turnTo(f.yaw-o.yaw)}
 // The ankle, seen from the machine. A sole that is tilted turns about the edge that touches.
 write(o,c,s,held){
  for(const f of this.feet){
   if(!held)this.keep(f,o,c,s)
   const th=f.pitch,[along,rise]=edge(th)
   const l=f.local;l[0]=f.lx-Math.sin(f.lyaw)*along;l[1]=clamp(f.ly,-1.9,2.3)+rise;l[2]=f.lz-Math.cos(f.lyaw)*along;l[3]=th+f.tp;l[4]=f.lyaw;l[5]=f.tr
  }
 }
 // One moment of a steady walk, whatever came before: for the film and for tests.
 still(o){this.who=null;this.snap(o);this.w=1;this.reach=0;this.write(o,Math.cos(o.yaw),Math.sin(o.yaw),false);return this}
 // The feet were moved by something else (a cut, a kneel): go on from there.
 follow(o,soles){const c=Math.cos(o.yaw),s=Math.sin(o.yaw);for(const f of this.feet){const q=soles[f.sign>0?1:0];f.x=o.x+q[0]*c+q[2]*s;f.z=o.z-q[0]*s+q[2]*c;f.y=o.y;f.yaw=o.yaw+q[4];f.pitch=0;f.down=true;f.s=1;f.rested=9;f.gp=f.gr=f.tp=f.tr=0;f.plant=false}this.write(o,c,s,false)}
}
