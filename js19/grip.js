import * as T from '../vendor/three.core.min.js'
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
// Offsets in the same local coordinate system as the Blender receivers.
export function barrelPoint(q,weapon,tracer=0,role=0){
 if(role===0&&weapon===1)return q.set(1.36,-.2,-8.78)
 if(role===2&&weapon===2)return q.set(0,1.27,-17.088)
 if(role===2&&weapon===0)return q.set(0,.95,-2.62)
 if(weapon===0)return q.set(0,.994,-5.032)
 if(weapon===1)return q.set(tracer%2?.394:-.394,1.47+(tracer%4<2?.38:-.38),-4.64)
 if(weapon===2)return q.set(0,1.27,-8.53)
 return q.set(0,8.83,0)
}
const vertical=vec().set(0,1,0)
const labels=['rifle','pod','rail','blade']
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const ramp=t=>{t=clamp(t);return t*t*(3-2*t)}
// Attack is elapsed cycle, not a sinusoid. Keep the pose, contact and
// recovery on the same clock in the cockpit, inspection bay and battle.
export const cutStart=.285,cutEnd=.605
export function cutPose(t){
 const wind=ramp(t/cutStart),arc=ramp((t-cutStart)/(cutEnd-cutStart)),recover=ramp((t-.64)/.36)
 const draw=wind*(1-arc),follow=arc*(1-recover),weight=wind*(1-recover)
 return {draw,follow,weight,arc,drive:Math.sin(arc*Math.PI),turn:-.63*draw+.89*follow}
}
// Two swords. One attack is two cuts: the right falls first, the hips swing
// back and the left follows through the opening. Every row is a pose in the
// chest frame, mirrored for the left arm: upper-arm-to-wrist direction, elbow
// bend, blade direction, elbow flare and drop.
export const TWO={
 idle:[[.42,-.88,-.12,1.0, .36,-.52,-.78, .15,0],[.44,-.90,.04,.8, .40,-.66,-.62, .1,0]],
 ready:[[.42,-.70,-.55,1.25, .18,.62,-.76, .2,0],[.46,-.82,-.32,1.1, .10,-.12,-.98, .2,0]],
 run:[[.60,-.76,.36,.6, .74,-.42,-.12, 0,0],[.60,-.76,.36,.6, .74,-.42,-.12, 0,0]],
 guard:[[.10,-.28,-.95,1.35, -.62,.76,-.16, .5,0],[.34,-.42,-.80,1.62, -.58,.80,-.10, .5,0]],
 right:[[0,'ready'],[.27,[.78,.42,.10,1.45, .30,.72,.62, .6,-.6]],[.43,[.22,-.16,-1,.35, .02,.30,-.95, .5,0]],[.585,[-.40,-.58,-.84,.5, -.86,-.22,-.46, .45,0]],[.74,[.62,-.76,-.06,.85, .55,-.42,-.70, .2,0]],[.86,[.60,-.78,.10,.9, .60,-.30,-.60, .2,0]],[1,'ready']],
 left:[[0,'ready'],[.27,[.72,-.60,.12,1.0, .62,.05,-.62, .2,0]],[.54,[.80,.40,.12,1.45, .30,.72,.62, .6,-.6]],[.69,[.22,-.16,-1,.35, .02,.30,-.95, .5,0]],[.83,[-.40,-.58,-.84,.5, -.86,-.22,-.46, .45,0]],[1,'ready']],
 turn:[[0,0],[.27,-.60],[.43,.12],[.585,.80],[.69,-.05],[.83,-.78],[1,0]]
}
const pick=(row,i)=>typeof row==='string'?TWO[row][i]:row
function along(keys,t,i,out){
 let k=0
 while(k<keys.length-2&&t>=keys[k+1][0])k++
 const at=n=>pick(keys[clamp(n,0,keys.length-1)][1],i),a=at(k-1),b=at(k),c=at(k+1),d=at(k+2)
 const f=clamp((t-keys[k][0])/(keys[k+1][0]-keys[k][0]))
 if(typeof b==='number')return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)
 for(let n=0;n<9;n++)out[n]=.5*(2*b[n]+(c[n]-a[n])*f+(2*a[n]-5*b[n]+4*c[n]-d[n])*f*f+(3*b[n]-a[n]-3*c[n]+d[n])*f*f*f)
 return out
}
export function dualCut(t){
 const hump=(x,w)=>Math.exp(-(((t-x)/w)**2)),on=t>0&&t<1?1:0
 return {turn:on*along(TWO.turn,t,0),weight:on*ramp(t/.24)*(1-ramp((t-.82)/.18)),draw:on*ramp(t/.27)*(1-ramp((t-.3)/.14)),
         follow:on*ramp((t-.34)/.22)*(1-ramp((t-.84)/.16)),drive:on*Math.min(1,hump(.43,.09)+hump(.69,.09))}
}
// The IS-03 cleaver is carried in reverse grip: the blade emerges from
// the little-finger end of the closed fist. The entire slash keeps this grip.
const cleaverAxis=vec(),cleaverZ=vec(),cleaverX=vec(),cleaverBasis=new T.Matrix4()
const reverseGrip=quat().setFromAxisAngle(vec().set(0,0,1),Math.PI)
export function reverseCleaverPose(direction,hand,weapon,cut,aim=0,step=0,push=0,elevation=0,floor=null){
 const {draw,follow,drive}=cut
 const recovery=4*follow*(1-cut.weight)
 const lift=.36+.20*aim+.05*step+.12*push+.12*elevation+1.32*draw+.43*follow+.49*drive+.38*recovery
 direction.set(.36+.64*draw-.80*follow,-Math.cos(lift),-Math.sin(lift)).normalize()
 // In the carry pose the blade slopes outward and back, with the tip well
 // clear of the shin. Wind up behind the shoulder before sweeping across.
 const az=1.06-.48*draw+3.22*follow+1.05*drive
 const pitch=-.84+.99*draw+1.12*follow+.87*drive+.16*push+.10*aim
 const axis=cleaverAxis.set(Math.cos(pitch)*Math.sin(az),Math.sin(pitch),Math.cos(pitch)*Math.cos(az))
 // When the suspension squats or banks, retain clearance to the deck.
 // The estimated wrist uses the same arm segment lengths as the IK solve.
 if(floor){
   const {up,height,shoulder,length}=floor
   const wristHeight=height+shoulder.dot(up)+direction.dot(up)*length
   const minY=clamp((1.18-wristHeight)/9.24,-.99,.35)
   const slope=axis.dot(up)
   if(slope<minY)axis.addScaledVector(up,-slope).normalize().multiplyScalar(Math.sqrt(1-minY*minY)).addScaledVector(up,minY)
 }
 const y=axis.negate()
 const z=cleaverZ.copy(direction).negate().addScaledVector(y,direction.dot(y)).normalize()
 const x=cleaverX.crossVectors(y,z).normalize()
 hand.setFromRotationMatrix(cleaverBasis.makeBasis(x,y,z))
 weapon.copy(hand).multiply(reverseGrip)
}
// Solve completely in the rotating chest frame. Segment lengths and grip centres
// are read from the very same baked model that the player sees.
function limb(j,side,offset){
 const arm=j['arm'+side],elbow=j['elbow'+side],hand=j['hand'+side]
 const a=elbow.position.length(),b=hand.position.length()
 const shortest=Math.sqrt(a*a+b*b+2*a*b*Math.cos(2.48)),longest=Math.sqrt(a*a+b*b+2*a*b*Math.cos(.33))
 const sign=side==='R'?1:-1
 const palm=vec().fromArray(offset);palm.x*=sign
 const axis=vec(),pole=vec(),reach=vec(),y=vec(),z=vec(),x=vec()
 const rotation=quat(),fore=quat(),basis=new T.Matrix4(),mid=vec()
 const wrist=vec(),q=quat()
 function anchor(grip,gun,yaw){
   q.copy(gun).multiply(rotation.setFromAxisAngle(vertical,yaw))
   wrist.copy(palm).applyQuaternion(q).negate().add(grip)
 }
 function constrain(origin){
   reach.subVectors(wrist,arm.position)
   const d=reach.length()
   if(d>longest||d<shortest)origin.addScaledVector(reach,clamp(d,shortest,longest)/Math.max(.0001,d)-1)
 }
 function extend(direction,angle,orientation){
   wrist.copy(direction).setLength(Math.sqrt(a*a+b*b+2*a*b*Math.cos(angle))).add(arm.position)
   q.copy(orientation)
 }
 function solve(flare,drop,straight=false){
   axis.subVectors(wrist,arm.position)
   const d=clamp(axis.length(),shortest,straight?a+b-.0001:longest)
   axis.normalize()
   const along=(a*a-b*b+d*d)/(2*d)
   pole.set(sign*(.531+flare),-1,.383+drop)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   mid.copy(arm.position).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
   y.subVectors(arm.position,mid).normalize()
   x.crossVectors(pole,axis).normalize()
   z.crossVectors(x,y).normalize()
   arm.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
   elbow.rotation.set(Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1)),0,0)
   fore.copy(arm.quaternion).multiply(elbow.quaternion)
   hand.quaternion.copy(fore).invert().multiply(q)
 }
 return {anchor,wrist,q,solve,constrain,fore,mid,extend}
}
// The cannon at the side: where the fist is carried (up: muzzle high, at: levelled), the two places it
// passes on its way from the back, and how the elbow and the free arm sit.
export const CARRY={a:[2.6,.75,3.3],b:[4.05,.35,1.5],up:[4.0,1.5,-2.2],at:[3.75,.62,-2.35],rise:.86,yaw:-.10,cant:-.05,flare:-.42,drop:.35,wrist:-.12,
 left:[-4.35,-1.05,-1.15],shield:[-.10,.42,-.10]}
export const FLARE={a:.7,b:.6,c:1,tilt:-1.45,p:0,q:.8,dz:0,x:.34,z:-.12,y:0,yaw:-.28,ax:.7,az:-.5}
// Clearances for the medium and support machines, whose chests are deep and whose
// forearms are wide: how far the grip stands off, how far the elbow is held out.
export const FIT={mx:2,mz:1.8,fl2:1.1,my:0.6,fl:0.6,ax:0.07,ay:0.44,az:-1.3,fa:1.03,fu:1.2,gx:-0.82,gz:0.03,lx:0,ly:0,sx:0.71,sy:1.52,la:0,yaw:0,ty:-0.16,sz:-0.61,bs:0,ba:0.17,ex:0.33,ey:1.12,ez:1.11,px:0.72,py:1.19,sk:.95,s0:.14,rk:.8,r0:.05,fk:.8,ws:.55,sh:-0.7,so:1.07}
export function gripRig(j,info,cannon=null){
 const right=limb(j,'R',info.handOffset),left=limb(j,'L',info.handOffset)
 const front=labels.map(k=>vec().fromArray(info.foregrips[k]||[0,0,0]))
 const main=vec(),support=vec(),spare=vec(),gun=quat(),free=quat(),rot=new T.Euler()
 const shield=quat(),p=vec(),release=vec(),carry=vec(),lowered=quat()
 // A long rifle that lives on a rack behind the right shoulder. The rack turns
 // its grip to the front; the hand then swings it round the outside of the
 // shoulder and seats the stock in front of it.
 const keys=[0,1,2,3].map(()=>({p:vec(),q:quat()})),kept=vec()
 keys[1].p.set(6.6,1.45,.83);keys[1].q.setFromEuler(new T.Euler(1.4,.231,-.155,'YXZ'))
 keys[2].p.set(3.5,3.38,-3.65);keys[2].q.setFromEuler(new T.Euler(-.089,.321,.056,'YXZ'))
 const spline=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
 function sweep(t){
  const at=t<.36?t/.36:t<.68?1+(t-.36)/.32:2+(t-.68)/.32,i=Math.min(2,Math.floor(at)),f=at-i
  const [A,B,C,D]=[keys[Math.max(0,i-1)],keys[i],keys[i+1],keys[Math.min(3,i+2)]]
  for(const n of ['x','y','z'])main[n]=spline(A.p[n],B.p[n],C.p[n],D.p[n],f)
  gun.copy(B.q).slerp(C.q,f)
 }
 const floor={up:vec(),height:0,shoulder:j.armR.position,length:j.elbowR.position.length()+j.handR.position.length()}
 const invChest=quat(),chest=vec()
 // IS-07's cannon. It leaves the back muzzle up, swings out behind the shoulder on its carrier arm, and is
 // taken at the side. There it is carried muzzle high; it comes level at the hip to fire. All in the chest frame.
 const haulKeys=[0,1,2,3].map(()=>({p:vec(),q:quat()})),HT=[0,.2,.42,1],haulNow={p:vec(),q:quat()},level=quat(),high=quat(),spot=vec(),bend=quat()
 if(cannon){
  haulKeys[0].p.fromArray(cannon.stow.p);haulKeys[0].q.fromArray(cannon.stow.q)
  haulKeys[1].p.set(CARRY.a[0],CARRY.a[1],CARRY.a[2]);haulKeys[1].q.setFromEuler(new T.Euler(1.5,0,-.1,'YXZ'))
  haulKeys[2].p.set(CARRY.b[0],CARRY.b[1],CARRY.b[2]);haulKeys[2].q.setFromEuler(new T.Euler(1.32,-.05,-.06,'YXZ'))
 }
 function haulTo(t){
  let i=0;while(i<2&&t>=HT[i+1])i++
  const f=ramp((t-HT[i])/(HT[i+1]-HT[i])),g=(t-HT[i])/(HT[i+1]-HT[i])
  const [A,B,C,D]=[haulKeys[Math.max(0,i-1)],haulKeys[i],haulKeys[i+1],haulKeys[Math.min(3,i+2)]],e=i===1?g:f
  for(const n of ['x','y','z'])haulNow.p[n]=spline(A.p[n],B.p[n],C.p[n],D.p[n],clamp(e))
  haulNow.q.copy(B.q).slerp(C.q,clamp(e));return haulNow
 }
 // Turn the fist about the grip so the wrist stays in line with the forearm.
 const crook=vec(),side=vec(),aft=vec()
 function wristYaw(t){
  crook.copy(j.armR.position);crook.x+=1.9;crook.y-=1.5;crook.z+=.5;crook.sub(main)
  side.set(1,0,0).applyQuaternion(gun);aft.set(0,0,1).applyQuaternion(gun)
  const a=clamp(Math.atan2(crook.dot(side),crook.dot(aft)),-.2,1.5)
  return a+(.51-a)*ramp((t-.6)/.4)
 }
 function shoulderCannon({aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens}){
  const c=CARRY,step=wave*gait,block=ramp(guard*1.3),el=clamp(pitch,-1.05,1.1)
  invChest.copy(j.pelvis.quaternion).multiply(j.thorax.quaternion).invert()
  // The barrel answers to the horizon, not to the chest, so a lean or a stride never drags the aim along.
  // Seen from the head camera a barrel standing that high would cross the picture, so there it is held lower.
  const lift=c.rise*(1-.35*push)*(1-.45*block)*(lens?.42:1)
  high.setFromEuler(rot.set(lift+.35*el+.025*step+.006*breath,c.yaw,c.cant+.05*step,'YXZ'))
  level.setFromEuler(rot.set(el+.085*recoil,0,-.25*roll+.08*bank,'YXZ'))
  const K=haulKeys[3];K.q.copy(high).slerp(level,aim).premultiply(invChest)
  K.p.set(c.up[0],c.up[1],c.up[2]).lerp(spot.set(...c.at),aim)
  K.p.x+=.10*step+.25*Math.max(0,slide);K.p.y+=.10*step-.035*breath+.55*Math.max(0,el)*aim-.35*Math.max(0,-el)*aim+.2*crouch
  K.p.z+=.62*recoil+.55*Math.max(0,el)*aim-.10*push
  const at=haulTo(hauled);main.copy(at.p);gun.copy(at.q)
  // The fist turns about the bar until the wrist lies in line with the arm.
  crook.copy(j.armR.position);crook.x+=.7;crook.y-=1.9;crook.z+=.4;crook.sub(main)
  side.set(1,0,0).applyQuaternion(gun);aft.set(0,0,1).applyQuaternion(gun)
  const natural=clamp(Math.atan2(crook.dot(side),crook.dot(aft)),-2.7,.35),settled=ramp((hauled-.62)/.38),wrist=natural+(c.wrist-natural)*settled*.6
  kept.copy(main)
  for(let i=0;i<3;i++){right.anchor(main,gun,wrist);if(hauled>=1)right.constrain(main)}
  main.lerp(kept,hauled>=1?0:1);right.anchor(main,gun,wrist)
  if(hauled<.42){
   // Until the carrier arm has brought it round, the hand is on its way back to meet it.
   const reach=ramp(hauled/.42);at.p.copy(haulKeys[2].p);bend.copy(haulKeys[2].q)
   side.set(1,0,0).applyQuaternion(bend);aft.set(0,0,1).applyQuaternion(bend);crook.copy(j.armR.position);crook.x+=.7;crook.y-=1.9;crook.z+=.4;crook.sub(at.p)
   right.anchor(at.p,bend,clamp(Math.atan2(crook.dot(side),crook.dot(aft)),-2.7,.35))
   free.setFromEuler(rot.set(-1.309,-.137,.117,'YXZ'));release.set(4.2,-1.35+.3*crouch,-.75+.2*step)
   right.wrist.lerpVectors(release,right.wrist,reach);right.q.copy(free.slerp(right.q,reach));right.wrist.x+=1.1*reach*(1-reach)
   haulTo(hauled)
  }
  right.solve(c.flare+.5*(1-settled)+.12*Math.max(0,plateShock),c.drop+.2*recoil)
  // The free arm keeps the shield out to the side, elbow a little bent, and swings it in front to block.
  release.set(c.left[0]+2.6*block,c.left[1]+3.23*block+.3*crouch,c.left[2]-3.5*block+.57*brace-.22*step)
  release.y+=.12*aim;release.z-=.25*aim*(1-block)
  free.setFromEuler(rot.set(-1.2+1.117*block,.10-.617*block,-.16-.10*block,'YXZ'))
  left.wrist.copy(release);left.q.copy(free);left.solve(.18+.29*block+.19*Math.max(0,-plateShock),.25)
  j.indexR.rotation.y=-.45+.15*recoil
  j.handR.quaternion.copy(right.fore).invert().multiply(right.q);j.pod.quaternion.copy(right.q).invert().multiply(gun)
  shield.setFromEuler(rot.set(-.318+.186*brace+c.shield[0]*(1-block),-.136-1.636*guard+c.shield[1]*(1-block),-.134-.171*guard-.156*roll+c.shield[2]*(1-block),'YXZ'))
  j.shield.quaternion.copy(left.fore).invert().multiply(shield)
  p.lerpVectors(left.mid,left.wrist,.52);p.x-=.532-.275*guard;p.z+=.91-1.576*guard+.529*brace;p.y+=.926-.275*guard
  p.addScaledVector(spot.set(-1,0,0).applyQuaternion(shield),FIT.so+.24*guard)
  j.shield.position.copy(p).sub(left.mid).applyQuaternion(free.copy(left.fore).invert())
 }
 const row=[0,0,0,0,0,0,0,0,0],dir=vec(),f=vec(),h=vec(),n=vec(),fist=quat(),sword=quat(),base=new T.Matrix4()
 const trail=quat(),knuckles=quat().setFromRotationMatrix(new T.Matrix4().makeBasis(vec().set(0,0,1),vec().set(0,1,0),vec().set(-1,0,0)))
 // Put a blade that should point along h into a fist on the forearm f, within what the wrist can give.
 function seat(out,give){
   let c=h.dot(f);n.copy(h).addScaledVector(f,-c).normalize();c=clamp(c,-give,give)
   h.copy(f).multiplyScalar(c).addScaledVector(n,Math.sqrt(1-c*c))        // blade
   n.copy(f).addScaledVector(h,-c).normalize()                               // knuckles, and the edge
   dir.crossVectors(n,h);out.setFromRotationMatrix(base.makeBasis(n,h,dir))
 }
 // Both arms at once. The grip stays square to the knuckles; when a pose asks
 // for more than the wrist can give, the blade yields and not the wrist.
 function pair({aim,pitch,attack,guard,push,gait,wave,breath,crouch,plateShock,dual,kata}){
   const elevation=clamp(pitch-.76*(j.thorax.rotation.x+.046),-1,1.08),block=ramp(guard*1.3),dash=ramp(push*1.4)*(attack>0?.15:1)
   for(const [i,chain,sign] of [[0,right,1],[1,left,-1]]){
     const cutting=!kata&&attack>0&&attack<1,K=kata?(i?kata.L:kata.R):null,W=kata?kata.w:0,A=TWO.idle[i],B=cutting?along(i?TWO.left:TWO.right,attack,i,row):TWO.ready[i]
     const C=TWO.run[i],D=TWO.guard[i],w=n_=>{let x=A[n_]+(B[n_]-A[n_])*(cutting?1:aim);x+=(C[n_]-x)*dash;return x+(D[n_]-x)*block}
     const step=sign*wave*gait
     dir.set(sign*w(0),w(1),w(2)+.13*step).normalize();if(K)dir.multiplyScalar(1-W).addScaledVector(n.set(sign*K[0],K[1],K[2]).normalize(),W).normalize()
     const lift=(elevation>0?.55:.3)*elevation*Math.max(aim,+cutting)*(1-dash)+.012*breath
     dir.applyAxisAngle(n.set(1,0,0),lift)
     let bend=clamp(w(3)+.05*step,.34,2.3);if(K)bend+=(clamp(K[3],.34,2.3)-bend)*W
     chain.extend(dir,bend,free.identity())
     chain.solve(K?w(7)+(K[8]-w(7))*W:w(7)+.3*Math.max(0,sign*plateShock),K?w(8)+(K[9]-w(8))*W:w(8),false)
     f.subVectors(chain.wrist,chain.mid).normalize()
     const give=.8-.12*Math.max(+cutting,block)-.24*dash*(1-block)
     h.set(sign*w(4),w(5),w(6)).normalize().applyAxisAngle(n.set(1,0,0),lift);seat(sword,give)
     if(K){// the blade trails the fist on the side away from the cut
      n.set(sign*K[4],K[5],K[6]);n.addScaledVector(f,-n.dot(f)).normalize();const b=K[7]
      h.copy(f).multiplyScalar(Math.cos(b)).addScaledVector(n,-Math.sin(b)).normalize();seat(trail,give)
      // Turn from one hold to the other at an even pace, never by way of the wrist flipping over.
      sword.slerp(trail,W)
     }
     fist.copy(sword).multiply(knuckles)
     const side=i?'L':'R',held=i?dual:j.blade
     j['hand'+side].quaternion.copy(chain.fore).invert().multiply(fist)
     held.quaternion.copy(fist).invert().multiply(sword)
   }
   j.indexR.rotation.y=0
   j.shield.quaternion.identity();j.shield.position.set(-1.0,-1.34,.06)
 }
 // One sword and a shield. The form takes over the sword arm; the wrist obeys the same limits.
 const own=quat(),was=quat()
 function single(K,W,elevation,aim){
   const a=j.elbowR.position.length(),b=j.handR.position.length()
   dir.subVectors(right.wrist,j.armR.position);const d=dir.length(),bend=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
   const lift=(elevation>0?.55:.3)*elevation
   dir.normalize().multiplyScalar(1-W).addScaledVector(h.set(K[0],K[1],K[2]).normalize().applyAxisAngle(n.set(1,0,0),lift),W).normalize()
   own.copy(right.q);was.copy(gun)
   right.extend(dir,clamp(bend+(K[3]-bend)*W,.34,2.3),own);right.solve(.2+(K[8]-.2)*W,K[9]*W,false)
   f.subVectors(right.wrist,right.mid).normalize()
   n.set(K[4],K[5],K[6]).applyAxisAngle(side.set(1,0,0),lift);n.addScaledVector(f,-n.dot(f)).normalize()
   h.copy(f).multiplyScalar(Math.cos(K[7])).addScaledVector(n,-Math.sin(K[7])).normalize()
   const c=clamp(h.dot(f),-.7,.7);n.copy(h).addScaledVector(f,-h.dot(f)).normalize()
   h.copy(f).multiplyScalar(c).addScaledVector(n,Math.sqrt(1-c*c));n.copy(f).addScaledVector(h,-c).normalize()
   dir.crossVectors(n,h);sword.setFromRotationMatrix(base.makeBasis(n,h,dir))
   f.copy(n).negate();dir.crossVectors(h,f);fist.setFromRotationMatrix(base.makeBasis(dir,h,f))
   // The sword turns in the fist only as far as the grip changes, whatever way the wrist goes.
   right.q.copy(own).slerp(fist,W);was.premultiply(own.invert()).slerp(sword.premultiply(fist.invert()),W);gun.copy(right.q).multiply(was)
   j.handR.quaternion.copy(right.fore).invert().multiply(right.q)
 }
 const brace_=braceWeapon;brace_.haul=t=>t<=0?(haulNow.p.copy(haulKeys[0].p),haulNow.q.copy(haulKeys[0].q),haulNow):haulTo(clamp(t))
 return brace_
 function braceWeapon({role,aim,pitch,recoil,attack,guard,brace,weapon,push,plateShock,twist,bend,roll,breath,gait,wave,bank,open,crouch,leftShot,rack=null,draw=0,forward=false,long=0,dual=null,kata=null,slide=0,hauled=null,lens=false}){
   const plain=role===0||role===3
   const S=kata&&!dual?kata:null
   if(S)guard=Math.max(guard,S.L[0]*S.w)
   if(hauled!==null)return shoulderCannon({aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens})
   if(weapon===3&&dual)return pair({aim,pitch,attack,guard,push,gait,wave,breath,crouch,recoil,plateShock,dual,kata})
   const blade=weapon===3,twin=role===2&&weapon===0,offhand=blade||twin?1:ramp(guard*1.49)
   const both=plain&&!blade
   const cut=blade?cutPose(attack):null
   // First bring the rifle up clear of the thigh. The left wrist does
   // not pick up the foregrip until it passes inside its reach envelope.
   const low=blade?0:1-ramp(aim/.73)
   const stored=!!rack&&weapon===2,reach=ramp((draw-.03)/.25),swing=ramp((draw-.28)/.72)
   const releaseWeight=stored?1-ramp((swing-.62)/.36):Math.max(offhand,ramp(open*1.62),1-(plain?ramp((aim-.2)/.75):ramp((aim-.52)/.235)))
   const step=wave*gait,travel=Math.max(guard,open),shock=Math.abs(plateShock)
   const elevation=clamp(pitch-.76*(j.thorax.rotation.x+.046),-1,1.08)
   const yaw=.814-.299*aim-.484*twist-.095*step-.377*guard+.113*open+.069*plateShock
   const tilt=-.478+.518*aim+elevation*(.3+.61*aim)+.066*recoil-.061*push-.15*open
   const cant=-.063+.086*aim-.47*roll+.111*bank+.049*step
   if(blade&&role===1&&!forward){
     invChest.copy(j.pelvis.quaternion).multiply(j.thorax.quaternion).invert()
     floor.up.copy(vertical).applyQuaternion(invChest)
     floor.height=chest.copy(j.thorax.position).applyQuaternion(j.pelvis.quaternion).add(j.pelvis.position).y
     reverseCleaverPose(main,free,gun,cut,aim,step,push,elevation,floor)
     right.extend(main,.065+.14*cut.draw+.051*cut.follow,free)
   }else if(blade){
     // Extend the wrist along the upper arm. A very small elbow angle
     // avoids the pole singularity while preserving the full lever length.
     const {draw,follow,drive}=cut
     const wide=plain?Math.max(0,slide):0,raise=.235+FIT.bs*wide+.19*aim+.062*step+.08*push+.239*elevation
     const az=-.22-FIT.ba*wide-.88*draw+1.22*follow
     const lift=raise+1.45*draw+.52*follow+.43*drive
     main.set(.24+FIT.ba*wide+.74*draw-.78*follow,-Math.cos(lift),-Math.sin(lift))
     free.setFromEuler(rot.set(-1.34+.28*aim+.57*draw+.178*follow+.23*elevation,az,-.19+.21*draw-.69*follow,'YXZ'))
     right.extend(main,.065+.14*draw+.051*follow,free)
     gun.setFromEuler(rot.set(-1.763+.34*aim+.969*draw-.29*follow+.31*elevation,az,-.155+.29*draw-1.118*follow,'YXZ'))
   }else if(twin){
     const h=ramp(aim),tilt=-1.276*(1-h)+elevation*h
     for(const sign of [1,-1]){
       const kick=(leftShot?sign<0:sign>0)?recoil:0
       const angle=tilt+.222*kick-.075*push+.052*sign*step
       const dir=sign>0?gun:free
       dir.setFromEuler(rot.set(angle,sign*(.036*h-.103*(1-h))-.18*twist,-sign*(.075+.076*kick),'YXZ'))
       main.set(sign*(.276-.409*h),Math.sin(angle)-.047,-Math.cos(angle))
       ;(sign>0?right:left).extend(main,1.116-.422*h+.412*kick,dir)
     }
   }else if(stored){
     keys[0].p.fromArray(rack.p2);keys[0].q.fromArray(rack.q2)
     const lift=clamp(elevation,0,.62),low_=clamp(-elevation,0,.7)
     keys[3].p.set(-.17+.06*step-.25*low_,3.02+3.2*lift-1.6*low_-.12*push-.02*breath,-3.42+.248*recoil+1.05*lift-.15*low_)
     keys[3].q.setFromEuler(rot.set(.04+.91*elevation+.066*recoil-.061*push,.905-.484*twist-.03*step,.023-.47*roll+.111*bank+.02*step,'YXZ'))
     sweep(swing)
   }else{
     main.set(.575-.816*aim+2.25*travel+.136*step+.195*recoil,
         1.01+1.399*aim+.517*elevation-.323*push+.078*step-.023*breath-1.55*open-.19*shock,
         -3.21-.046*aim-.33*travel+.248*recoil-.123*push+.095*shock)
     gun.setFromEuler(rot.set(tilt,yaw,cant,'YXZ'))
     const heavy=weapon===2?1:0
     carry.set(3.933+.233*guard+.091*step,-1.91+.376*heavy+.158*step+.375*crouch,-1.159+.211*step-.576*heavy)
     lowered.setFromEuler(rot.set(-.988+.354*heavy+.049*step,-.28-.094*heavy,-.068+.051*step,'YXZ'))
     if(role===2&&heavy){
       carry.set(5.18+.13*step,.13+.52*crouch+.16*step,-2.14)
       lowered.setFromEuler(rot.set(1.545+.031*step,-.09,.056,'YXZ'))
     }
     // Broad chests need the grip carried a little wider and flatter.
     if(forward){main.x+=FLARE.ax*aim;main.z+=FLARE.az*aim+FLARE.dz*push;main.y+=FLARE.q*push;carry.x+=FLARE.x;carry.z+=FLARE.z;carry.y+=FLARE.y;lowered.setFromEuler(rot.set(FLARE.tilt+.049*step,FLARE.yaw,-.068+.051*step,'YXZ'))}
     if(plain){
       gun.setFromEuler(rot.set(tilt,yaw+(FIT.ty+FIT.yaw)*aim*(1-guard*.88),cant,'YXZ'))
       main.x+=FIT.ax*aim+FIT.gx*travel;main.y+=FIT.ay*aim;main.z+=FIT.az*aim+FIT.gz*travel
       const rise=Math.max(0,elevation)*aim,out=Math.max(0,slide)
       main.x+=FIT.ex*rise+FIT.px*push*aim;main.y+=FIT.ey*rise+FIT.py*push*aim;main.z+=FIT.ez*rise
       carry.x+=FIT.lx+FIT.sx*out;carry.y+=FIT.ly+FIT.sy*out;carry.z+=FIT.sz*out
     }
     main.lerp(carry,low)
     main.z-=1.04*low*(1-low)*4
     gun.slerp(lowered,low)
   }
   const mainYaw=stored?wristYaw(swing):blade?.061:(both?FIT.my*aim:0)+(.083+.427*aim-.206*travel)*(1-low)+.137*low
   const auxYaw=-1.073+.253*aim
   // Project the stock into the common workspace of both shoulders before
   // the cosine law solve. Move the weapon as a rigid body, never stretch a bone.
   spare.copy(stored?release.fromArray(rack.hold):front[weapon]).applyQuaternion(gun)
   kept.copy(main)
   if(!blade&&!twin)for(let pass=0;pass<6;pass++){
     right.anchor(main,gun,mainYaw)
     right.constrain(main)
     if(releaseWeight>=1)break
     support.addVectors(main,spare)
     left.anchor(support,gun,auxYaw)
     left.constrain(main)
   }
   if((stored||plain&&!blade)&&releaseWeight>0)main.lerp(kept,releaseWeight)
   if(!blade&&!twin)right.anchor(main,gun,mainYaw)
   if(stored&&reach<1){
     // Hands hang beside the holsters until the rifle is called for.
     free.setFromEuler(rot.set(-1.309,-.137,.117,'YXZ'))
     release.set(4.76+.2*push,-1.42+.32*crouch+.25*push,-.62+.197*step+1.5*push)
     right.wrist.lerp(release,1-reach);right.q.slerp(free,1-reach)
     right.wrist.x+=3.4*reach*(1-reach)
   }
   if(stored)right.solve(.1+.13*reach*(1-swing)+(.57-.2*clamp(elevation)+2.3*clamp(-elevation,0,.7))*swing,.26*(1-swing)+.14*recoil)
   else right.solve(.198-.319*low+.18*push+.19*Math.max(0,plateShock)+(forward&&!blade?FLARE.a+FLARE.p*push+FLARE.b*low+FLARE.c*clamp(-elevation,0,.7):plain&&!blade?(FIT.fa+FIT.fu*Math.abs(elevation))*(1-low):0),.14*recoil+.316*low,blade)
   if(S)single(S.R,S.w,elevation,aim)
   support.addVectors(main,spare)
   if(!twin)left.anchor(support,gun,auxYaw)
   if(!twin&&releaseWeight>0){
     release.set(-3.974+2.224*guard,-1.516+3.695*guard+.32*crouch,-.758-3.882*guard+.57*brace-.197*step)
     if(role===2)release.x-=(stored?.55+.25*push:.73)*(1-guard)
     if(stored){release.y+=.25*push;release.z+=1.5*push}
     if(blade){
       const own=S?1-S.w:1
       release.x-=own*cut.weight*.83;release.y+=own*cut.weight*1.96
       release.z+=own*(-cut.draw*1.82+cut.follow*2.34)
     }
     if(S){release.x-=S.L[1]*S.w;release.y+=S.L[2]*S.w;release.z+=S.L[3]*S.w}
     left.wrist.lerp(release,releaseWeight)
     // On its way to the foregrip the hand swings round the hip and not through it.
     if(both){const mid=4*releaseWeight*(1-releaseWeight)*(1-guard);left.wrist.x-=FIT.mx*mid;left.wrist.z-=FIT.mz*mid}
     free.setFromEuler(rot.set(-1.309+1.226*guard,.137-.654*guard,-.117-.142*guard,'YXZ'))
     left.q.slerp(free,releaseWeight)
   }
   left.solve(-.101*(1-aim)+(both?FIT.fl2*aim*(1-guard):0)+.29*guard+.19*Math.max(0,-plateShock)+(S?FIT.fl*S.w:0),-.04+.286*releaseWeight)
   j.indexR.rotation.y=blade?0:-.532-mainYaw*.445+.118*recoil
   const held=j[labels[weapon]]
   held.quaternion.copy(right.q).invert().multiply(gun)
   // The shield is on a telescoping cradle. It counter-rotates on the forearm,
   // leaving the supporting hand free to drop back as the shield comes forward.
   shield.setFromEuler(rot.set(-.318+.327*aim+.186*brace,-.136+.467*aim-1.636*guard+(both?FIT.sh*aim*(1-guard):0),
         -.134+.244*aim-.171*guard-.156*roll,'YXZ'))
   j.shield.quaternion.copy(left.fore).invert().multiply(shield)
   p.lerpVectors(left.mid,left.wrist,.52)
   p.x-=(role===2?.34:.532)-.275*guard;p.z+=(role===2?.42:.91)-.659*aim-1.576*guard+.529*brace
   p.y+=(role===2?.21:.926)-.688*aim-.275*travel
   if(plain)p.addScaledVector(n.set(-1,0,0).applyQuaternion(shield),FIT.so+.24*guard)
   j.shield.position.copy(p).sub(left.mid).applyQuaternion(free.copy(left.fore).invert())
   if(dual){j.shield.quaternion.identity();j.shield.position.set(-1.0,-1.34,.06)}
   else if(forward){
     // A cradle on the outside of the forearm: the shield stays flat beside the
     // arm, turns about the pivot to keep upright, and swings in front to guard.
     const k=ramp(guard*1.2),u=j.shield.quaternion,a=2*Math.atan2(u.x,u.w)
     const turn=(a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a)*.3
     free.set(Math.sin(turn/2),0,0,Math.cos(turn/2));u.copy(free.slerp(u,Math.max(k,ramp(aim))))
     p.set(-1.08,0,0).applyQuaternion(u);p.y-=1.34;p.z+=.06;j.shield.position.lerp(p,1-k)
   }
 }
}
