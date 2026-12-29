import {STRIDE,leading} from './tread.js'
// Local axes: +X right, +Y up, -Z forward. The combat integrator runs at 120 Hz.
const limit=(v,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,v))
export function drive(){
 return {bend:0,roll:0,twist:0,sink:0,brace:0,db:0,dr:0,dtwist:0,ds:0,dguard:0,
   leg:0,dleg:0,shoulder:0,dshoulder:0,
   power:0,thrust:0,load:0,bank:0,fore:1,side:0,gaitX:0,gaitF:1,turn:0,
   brake:0,brakeX:0,brakeF:0,hover:0,glide:0,ground:true,vy:0,flash:0,
   retro:0,skim:false,lead:-1,plant:0,squat:0,af:0,ax:0,pvx:0,pvz:0,beat:0,
   markX:0,markY:0,markZ:0,shieldHit:false,fire:0,contact:0}
}
// Project the incident velocity and contact into the pelvis frame. Offset hits
// twist the torso. A raised shield transmits only a fraction of the impulse.
export function impact(unit,damage,point,incoming,shield=false){
 const a=unit.drive
 if(!a)return
 const x=point.x-unit.p.x,z=point.z-unit.p.z,h=point.y-unit.p.y
 const c=Math.cos(unit.yaw),s=Math.sin(unit.yaw)
 let dx=incoming?.x??-x,dz=incoming?.z??-z
 const scale=1/(Math.hypot(dx,dz)||1)
 const side=(dx*c-dz*s)*scale,back=(dx*s+dz*c)*scale
 const force=limit(.29+Math.sqrt(damage/39)*.69,.35,1.55)
 const moment=limit(.33+h*.058,.32,1.26)*force*(shield?.25:1)
 const px=x*c-z*s,pz=x*s+z*c
 const torque=limit((pz*side-px*back)*.27)
 a.db=limit(a.db+back*moment*6.35,-11,11)
 a.dr=limit(a.dr-side*moment*6.3,-11,11)
 a.dtwist=limit(a.dtwist+moment*(torque*6.1-side*2.13+(shield?3.21:0)),-9,9)
 a.ds=limit(a.ds+force*(shield?3.5:h<7?15.1:9.5),-4,24)
 if(shield)a.dguard=limit(a.dguard+force*12,-3,20)
 // A lateral hit unloads the struck leg; the opposite foot supports the pelvis.
 // The outer upper plate has independent travel, separate from torso twist.
 else if(h<8)a.dleg=limit(a.dleg+force*limit(px/1.54)*(1-limit((h-6)/2,0,1))*13.4,-19,19)
 else if(h>10.6)a.dshoulder=limit(a.dshoulder+force*limit((Math.abs(px)-1.6)/1.84,0,1)*Math.sign(px)*16,-23,23)
 a.shieldHit=shield
 a.flash=1;a.markX=shield?-3.8:limit(px,-3.9,3.9);a.markY=limit(h,1,17.2);a.markZ=shield?-4:limit(pz,-2.35,2.35)
}
function spring(a,x,dx,k,b,dt){
 a[dx]-=dt*(k*a[x]+b*a[dx])
 a[x]+=dt*a[dx]
 if(Math.abs(a[x])+Math.abs(a[dx])<1e-5)a[dx]=a[x]=0
}
export function stepDrive(u,dt){
 const a=u.drive
 spring(a,'bend','db',163,11.4,dt)
 spring(a,'roll','dr',151,10.95,dt)
 spring(a,'twist','dtwist',132,9.96,dt)
 spring(a,'sink','ds',117,12.91,dt)
 spring(a,'brace','dguard',298,17.46,dt)
 spring(a,'leg','dleg',82,14.4,dt)
 spring(a,'shoulder','dshoulder',156,14.2,dt)
 const c=Math.cos(u.yaw),s=Math.sin(u.yaw)
 let vx=u.vel.x*c-u.vel.z*s,vf=-u.vel.x*s-u.vel.z*c,speed=Math.hypot(vx,vf)
 const ground=u.ground!==false
 const move=(field,target,rate)=>{a[field]+=(target-a[field])*(1-Math.exp(-rate*dt))}
 if(speed>.5){move('gaitX',vx/speed,17);move('gaitF',vf/speed,17)}
 if(ground&&!a.ground&&a.vy<-.95){
    const slam=limit(-a.vy/32,0,1)
    a.ds=Math.min(a.ds+25*slam,29);a.db-=3*slam;a.contact=slam;a.plant=Math.max(a.plant,1.15*slam)
 }
 if(u.jet&&!a.fire){a.ds=Math.min(24,a.ds+10.5);a.load=1}
 const wx=u.wallX||0,wz=u.wallZ||0,collision=Math.hypot(wx,wz)
 const stalled=collision>0&&speed<.1
 const cut=!u.jet&&a.fire&&speed>1
 // The boost is cut close to the ground: the legs swing out ahead, the engines push against the way.
 if(cut&&ground&&speed>STRIDE+2){a.skim=true;a.brakeX=vx/speed;a.brakeF=vf/speed;a.lead=leading(a.brakeX,a.brakeF);a.db+=a.brakeF*2.3;a.dr-=a.brakeX*2.1;a.ds+=4}
 if(a.skim){
    if(u.jet||!ground)a.skim=false
    else if(speed<STRIDE){ // Both feet down. The mass above them goes on for a moment, then settles.
     a.skim=false;a.plant=1;a.ds=Math.min(22,a.ds+12.5);a.db-=a.brakeF*2.9;a.dr+=a.brakeX*2.5
    }else{const k=1-Math.exp(-14*dt);a.brakeX+=(vx/speed-a.brakeX)*k;a.brakeF+=(vf/speed-a.brakeF)*k}
 }
 if(collision>9||cut&&!a.skim){
    const hitWall=collision>9
    a.brake=limit(hitWall?collision/32:speed/29,.16,1)
    a.brakeX=hitWall?(wx*c-wz*s)/collision:a.side
    a.brakeF=hitWall?-(wx*s+wz*c)/collision:a.fore
    a.db+=a.brakeF*2.64*a.brake;a.dr-=a.brakeX*2.64*a.brake
    a.ds+=(hitWall?16:8)*a.brake
 }
 // Every footfall of a walk goes through the frame.
 const beat=Math.floor((u.cycle||0)*2)
 if(beat!==a.beat){if(ground&&!u.jet&&(u.pace||0)>.35)a.ds=Math.min(20,a.ds+2.9*limit(speed/12.5,0,1.15));a.beat=beat}
 // How the mass is being pushed, seen from the chest: 1 is a little more than its own weight.
 {const k=1-Math.exp(-9*dt),g=dt>0?1/(dt*24):0;a.ax+=(limit(((vx-a.pvx)*g),-1.4,1.4)-a.ax)*k;a.af+=(limit(((vf-a.pvz)*g),-1.4,1.4)-a.af)*k;a.pvx=vx;a.pvz=vf}
 a.fire=+!!u.jet
 if(u.jet&&!stalled){
    const fx=collision?vx/speed:u.strafe||0,fz=collision?vf/speed:u.forward||0
    if(a.power<.02){a.fore=fz;a.side=fx}
    move('fore',fz,12.5);move('side',fx,12.5)
 }
 move('power',stalled?0:a.fire,stalled||a.skim?12:a.fire?7.1:5.53)
 move('thrust',stalled?0:a.fire,stalled?15:a.fire?25:14)
 move('hover',+!ground,8.5)
 move('retro',+a.skim,a.skim?15:6.5)
 move('squat',a.plant,17)
 move('glide',limit((speed-13)/25,0,1),7)
 move('turn',u.turn||0,11)
 move('bank',limit((u.turn||0)*speed/27),6.4)
 a.vy=u.vel.y;a.ground=ground
 a.plant=Math.max(0,a.plant-dt*2.1);a.brake*=Math.exp(-dt*3.1);a.load*=Math.exp(-dt*6)
 a.flash=Math.max(0,a.flash-dt*5.8);a.contact=Math.max(0,a.contact-dt*2.13)
}
