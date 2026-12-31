import * as T from '../vendor/three.core.min.js'
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
// Offsets in the same local coordinate system as the Blender receivers.
export function barrelPoint(q,weapon,tracer=0,role=0){
 if(role===0&&weapon===1)return q.set(.12,-1.82,-8.78)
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
// The left arm in a throw from below: the hand takes the charge at the back of the hip, swings on to the rear, comes
// down past the thigh and lets go in front, palm up. t in seconds, wrist from the shoulder in chest coordinates (left
// is -x, forward -z), the turn of the hand, how far the elbow stands out and trails, and what the body adds: twist,
// lean (forward is -) and how low the hips go.
//        t    wrist                hand (YXZ)            flare drop  twist  lean  dip
const THROW=[
 [0,    [-1.35,-6.0,-.35],[-1.31,.14,-.12],  .10,.25,   0,   0,   0],
 [.20,  [-.75,-4.65,2.20],[-1.95,.10,1.20],  .30,1.6,  .16,-.05, .10],
 [.32,  [-1.35,-3.65,3.30],[-2.35,.05,1.75], .30,2.6,  .32,-.13, .38],
 [.43,  [-1.70,-2.70,4.00],[-2.62,.0,2.10],  .25,2.8,  .36,-.17, .55],
 [.52,  [-2.00,-4.80,.25],[-1.68,.0,2.55],   .20,1.8,  .10,-.15, .52],
 [.62,  [-1.00,-1.60,-4.70],[-.24,-.05,2.90],.10,.5,  -.22,-.03, .06],
 [.74,  [-.25,1.55,-4.70],[.45,-.10,2.95],   .15,.2,  -.32, .06,-.03],
 [.90,  [-.60,-1.90,-4.35],[-.45,.0,1.90],   .20,.15, -.18, .02, .03],
 [1.04, [-1.15,-4.6,-2.10],[-1.02,.10,.55],  .15,.2,  -.06, .0,  .01],
 [1.18, [-1.35,-6.0,-.35],[-1.31,.14,-.12],  .10,.25,   0,   0,   0]]
export function throwAt(t,out={p:[0,0,0],r:[0,0,0]}){
 let i=1;while(i<THROW.length-1&&t>THROW[i][0])i++
 const K=k=>THROW[Math.max(0,Math.min(THROW.length-1,k))],a=K(i-1),b=K(i),z=K(i-2),c=K(i+1),h=b[0]-a[0],u=clamp((t-a[0])/h)
 // A smooth curve through the keys: the arm never stops at one of them.
 const at=(z0,a0,b0,c0)=>{const m0=(b0-z0)/Math.max(.001,b[0]-z[0])*h,m1=(c0-a0)/Math.max(.001,c[0]-a[0])*h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a0+(u3-2*u2+u)*m0+(3*u2-2*u3)*b0+(u3-u2)*m1}
 for(let k=0;k<3;k++){out.p[k]=at(z[1][k],a[1][k],b[1][k],c[1][k]);out.r[k]=at(z[2][k],a[2][k],b[2][k],c[2][k])}
 out.flare=at(z[3],a[3],b[3],c[3]);out.drop=at(z[4],a[4],b[4],c[4]);out.twist=at(z[5],a[5],b[5],c[5]);out.lean=at(z[6],a[6],b[6],c[6]);out.dip=at(z[7],a[7],b[7],c[7])
 out.w=ramp(t/.16)*(1-ramp((t-.96)/.22));return out
}
const thrown={p:[0,0,0],r:[0,0,0]}
// Solve completely in the rotating chest frame. Segment lengths and grip centres
// are read from the very same baked model that the player sees.
function limb(j,side,offset){
 const arm=j['arm'+side],elbow=j['elbow'+side],hand=j['hand'+side]
 let a,b,shortest,longest
 function measure(){a=elbow.position.length();b=hand.position.length();shortest=Math.sqrt(a*a+b*b+2*a*b*Math.cos(2.48));longest=Math.sqrt(a*a+b*b+2*a*b*Math.cos(.33))}
 measure()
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
 // `lean` names the way the upper arm points; without it the elbow falls where it naturally would.
 function solve(flare,drop,straight=false,lean=null){
   axis.subVectors(wrist,arm.position)
   const d=clamp(axis.length(),shortest,straight?a+b-.0001:longest)
   axis.normalize()
   const along=(a*a-b*b+d*d)/(2*d)
   pole.set(sign*(.531+flare),-1,.383+drop)
   if(lean)pole.copy(lean)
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
 return {anchor,wrist,q,solve,constrain,fore,mid,extend,measure}
}
// The cannon under the arm. The fist holds a grip on top of it and the forearm lies along its spine, so the
// two move as one piece. side/back: how the upper arm hangs (out, and to the rear when level); rise: how far
// the muzzle is lifted when it is only being carried; a, take: the way round from the back into the hand.
export const CARRY={side:[.42,.38],back:.22,climb:.80,rise:.66,yaw:[-.13,-.03],cant:-.04,
 a:[4.8,1.0,5.3],via:[3.6,-.7,1.0],take:{arm:[.30,-.85,.46],q:[1.4,0,-.06],wrist:-1.25},
 left:[-4.35,-1.05,-1.15],shield:[-.10,.42,-.10]}
export const FLARE={a:.7,b:.6,c:1,tilt:-1.45,p:0,q:.8,dz:0,x:.34,z:-.12,y:0,yaw:-.28,ax:.7,az:-.5}
// Clearances for the medium and support machines, whose chests are deep and whose
// forearms are wide: how far the grip stands off, how far the elbow is held out.
export const FIT={mx:2,mz:1.8,fl2:1.1,my:0.6,fl:0.6,ax:0.07,ay:0.44,az:-1.3,fa:1.03,fu:1.2,gx:-0.82,gz:0.03,lx:0,ly:0,sx:0.71,sy:1.52,la:0,yaw:0,ty:-0.16,sz:-0.61,bs:0,ba:0.17,ex:0.33,ey:1.12,ez:1.11,px:0.72,py:1.19,sk:.95,s0:.14,rk:.8,r0:.05,fk:.8,ws:.55,sh:-0.7,so:1.07}
// 07 is slimmer: the shield comes in closer.
export const FIT7={...FIT,so:.62,ax:.18,ay:.56,az:-1.13,fa:1.01,fu:1.28,gx:-.81,lx:-.05,ly:.14,ex:.36,ey:1.08,ez:1.10,px:.67,py:1.21,ty:-.06,fl2:.35,lw:.07,lt:-.29,yaw:.17}
// Its shield is bolted to the outside of the left forearm (`at`, in the frame of the elbow) by the box on its back
// (`clip`). It turns freely in the plane of the plate and leans no more than `give` out of it, so it never leaves
// the arm. To block, the forearm comes across the chest (`wrist`, `pole`), its outside to the front.
export const HUG={at:[-.93,-1.30,-.07],clip:[.10,.80,0],give:.80,wrist:[-1.0,1.75,-3.1],pole:[-.25,-.85,-.45]}
const BROAD=FIT
// Bodies that come with a skin have shoulders and forearms of their own: what differs in the way they hold things.
export const POSE={ordis:{...FIT7,kp:.80,ky:.35,s1:.05,s2:1,s3:.17,s4:.5,f1:.8,f2:.5},kagenui:{...FIT,rk:1.08,r0:0,s1:-.25,s2:1.12,s3:.6,s4:.5,f1:.7,f2:.3},nebel:{...FIT,s1:-.25,s2:1.12,s3:.6,s4:0,f1:1.1,f2:.8}}
export const CLASP={ordis:{...HUG,at:[-.86,-1.25,-.05],clip:[.62,0,0],give:.55,wrist:[-.9,1.55,-3.0],kneel:-1.0}}
// A cannon held under the arm: its rear end is shut between the upper arm and the ribs and turns about that place
// (`pin`, chest frame, carried and aimed; `arm`: from there to the outer handle, in the frame of the gun). The right
// fist is on the handle on its outer side, the left one on the handle on its inner side, further forward (`fore`).
// `out`, `open`: how it comes in from the side and how the upper arm is lifted for it; `turn`: the way round the back.
export const WAIST={pin:[[2.40,1.24,.10],[2.40,1.34,.10]],arm:[1.14,0,-2.62],fore:[-2.28,0,-1.24],wrist:-.12,left:-1.05,rise:-.10,yaw:[.16,0],lean:[.66,-.74,.28],open:[1,.60,-.35],
 out:[1.53,-.21,-.15],turn:[5.8,.6,3.0,.96],via:[5.36,-2.39,-2.12],elbow:[.75,0],shield:[-.80,.42,-.10],slip:2.6}
export function gripRig(j,info,cannon=null){
 let HUG_=HUG,shape=null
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
 // IS-07's cannon. It leaves the back muzzle up and swings out behind the shoulder on its carrier arm. The hand
 // takes it from the inside, brings it forward and turns it in under the forearm. All in the chest frame.
 const palm7=vec().fromArray(info.handOffset),reach7=()=>{LA=j.elbowR.position.length();LB=j.handR.position.length()};let LA,LB;reach7()
 const haulKeys=[0,1,2].map(()=>({p:vec(),q:quat()})),haulNow={p:vec(),q:quat()},HANDS=[0,.2,.42],HIPS=[0,.30,.62];let HT=HANDS
 const level=quat(),high=quat(),spot=vec(),upper=vec(),along7=vec(),took=vec(),tookQ=quat(),lean=vec()
 // Upper arm, gun and wrist angle in, wrist and grip out: the fist turns about its grip and about nothing else,
 // so the forearm always keeps the same height above the gun.
 function hold(arm,q,wrist,grip){
  right.q.copy(q).multiply(turnY.setFromAxisAngle(vertical,wrist))
  right.wrist.copy(j.armR.position).addScaledVector(arm,LA).addScaledVector(along7.set(0,0,-1).applyQuaternion(right.q),LB)
  grip.copy(palm7).applyQuaternion(right.q).add(right.wrist)
 }
 const turnY=quat()
 if(cannon){
  haulKeys[0].p.fromArray(cannon.stow.p);haulKeys[0].q.fromArray(cannon.stow.q)
  haulKeys[1].p.fromArray(CARRY.a);haulKeys[1].q.setFromEuler(new T.Euler(1.5,0,-.1,'YXZ'))
  took.fromArray(CARRY.take.arm).normalize();tookQ.setFromEuler(new T.Euler(...CARRY.take.q,'YXZ'));meet()
 }
 function meet(){hold(took,tookQ,CARRY.take.wrist,haulKeys[2].p);haulKeys[2].q.copy(tookQ)}
 function haulTo(t){
  const i=t<HT[1]?0:1,g=clamp((t-HT[i])/(HT[i+1]-HT[i])),e=i?g:ramp(g)
  const [A,B,C,D]=[haulKeys[Math.max(0,i-1)],haulKeys[i],haulKeys[i+1],haulKeys[2]]
  for(const n of ['x','y','z'])haulNow.p[n]=spline(A.p[n],B.p[n],C.p[n],D.p[n],e)
  if(HT===HIPS&&!i){const k=e*(1-e)*(1-e);haulNow.p.z+=6.5*k;haulNow.p.y-=9*k} // back out of its cradle before it goes round
  if(i)haulNow.p.x+=(HT===HIPS?1.1:2.6)*e*(1-e) // wide of the arm that is coming to meet it
  haulNow.q.copy(B.q).slerp(C.q,e);return haulNow
 }
 // Turn the fist about the grip so the wrist stays in line with the forearm.
 const crook=vec(),side=vec(),aft=vec()
 function wristYaw(t){
  crook.copy(j.armR.position);crook.x+=1.9;crook.y-=1.5;crook.z+=.5;crook.sub(main)
  side.set(1,0,0).applyQuaternion(gun);aft.set(0,0,1).applyQuaternion(gun)
  const a=clamp(Math.atan2(crook.dot(side),crook.dot(aft)),-.2,1.5)
  return a+(.51-a)*ramp((t-.6)/.4)
 }
 function shoulderCannon({low7,aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens}){
  if(cannon.hold==='hip')return hipCannon({low7,aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens})
  const c=CARRY,step=wave*gait,block=ramp(guard*1.3),el=clamp(pitch,-1.05,1.1)
  invChest.copy(j.pelvis.quaternion).multiply(j.thorax.quaternion).invert()
  // The barrel answers to the horizon, not to the chest, so a lean or a stride never drags the aim along.
  // Seen from the head camera a barrel standing that high would cross the picture, so there it is held lower.
  const lift=c.rise*(1-.35*push)*(1-.45*block)*(lens?.42:1)
  high.setFromEuler(rot.set(lift+.35*el+.025*step+.006*breath,c.yaw[0],c.cant+.04*step,'YXZ'))
  level.setFromEuler(rot.set(el+.085*recoil,c.yaw[1],-.25*roll+.08*bank,'YXZ'))
  gun.copy(high).slerp(level,aim).premultiply(invChest)
  // Muzzle up: the elbow comes forward. Muzzle level: it goes back beside the ribs, and so it does with the recoil.
  const rise=along7.set(0,0,-1).applyQuaternion(gun).y,out=c.side[0]+(c.side[1]-c.side[0])*aim
  upper.set(out+.42*Math.max(0,-slide)+.42*Math.max(0,-rise)+.16*recoil+.05*step+.12*Math.max(0,plateShock),-.92,
   c.back-c.climb*Math.max(0,rise)-.25*Math.min(0,rise)+.07*step*(1-.5*aim)+.18*recoil).normalize()
  const s=clamp((hauled-HT[2])/(1-HT[2])),e=ramp(s)
  if(s<1){upper.lerpVectors(took,spot.copy(upper),e).normalize();gun.slerp(tookQ,1-e)}
  hold(upper,gun,c.take.wrist*(1-e),main);lean.copy(upper)
  if(hauled<HT[2]){
   // Until the carrier arm has brought it round, the hand is on its way back to meet it.
   // It goes back close to the ribs first and then out to the grip, so it never crosses the gun.
   const t=(hauled/HT[2])**1.7,a=(1-t)*(1-t),b=2*t*(1-t),step_=.2*step
   free.setFromEuler(rot.set(-1.309,-.137,.117,'YXZ'));release.set(4.2,-1.35+.3*crouch,-.75+step_)
   right.wrist.multiplyScalar(t*t).addScaledVector(release,a).addScaledVector(spot.fromArray(c.via),b);right.q.copy(free.slerp(right.q,ramp(t)))
   lean.set(.4,-1,.6).normalize().lerp(took,t);haulTo(hauled);main.copy(haulNow.p);gun.copy(haulNow.q)
  }else{haulNow.p.copy(main);haulNow.q.copy(gun)}
  right.solve(0,0,true,lean)
  // The free arm keeps the shield out to the side, elbow a little bent, and swings it in front to block.
  release.set(c.left[0],c.left[1]+.3*crouch,c.left[2]+.57*brace-.22*step)
  release.y+=.12*aim+1.1*low7;release.z-=.25*aim*(1-block)+.6*low7
  free.setFromEuler(rot.set(-1.2+1.117*block,.10-.617*block,-.16-.10*block,'YXZ'))
  left.wrist.copy(release);left.q.copy(free);{const f=.18+.19*Math.max(0,-plateShock),p7=shieldArm(block,f,.25);left.solve(f,.25,false,p7)}
  j.indexR.rotation.y=-.45+.15*recoil
  j.handR.quaternion.copy(right.fore).invert().multiply(right.q);j.pod.quaternion.copy(right.q).invert().multiply(gun)
  shield.setFromEuler(rot.set(-.318+.186*brace+c.shield[0]*(1-block),-.136-1.636*guard+c.shield[1]*(1-block),-.134-.171*guard-.156*roll+c.shield[2]*(1-block),'YXZ'))
  strap(block)
 }
 // Round the right side with the barrel already out, in under the lifted arm, and the arm shuts on it.
 const grip7=vec(),pin7=vec()
 function hipCannon({low7,aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens}){
  const c=WAIST,step=wave*gait,block=ramp(guard*1.3),el=clamp(pitch,-1.05,1.1),A=c.pin[0],B=c.pin[1]
  invChest.copy(j.pelvis.quaternion).multiply(j.thorax.quaternion).invert()
  high.setFromEuler(rot.set(c.rise*(1-.5*push)*(lens?.3:1)+.35*el+.02*step+.006*breath+.30*crouch*(1-aim),c.yaw[0],.02*step,'YXZ'))
  level.setFromEuler(rot.set(el+.05*recoil,c.yaw[1],-.10*roll+.04*bank,'YXZ'))
  gun.copy(high).slerp(level,aim).premultiply(invChest)
  // The gun turns about the place where the arm holds it; with the muzzle low its end comes up, so it gives way below.
  const dn=Math.max(0,-el)*aim,up=Math.max(0,el)*aim
  pin7.set(A[0]+(B[0]-A[0])*aim+.20*dn+.22*Math.max(0,slide)+.14*push,A[1]+(B[1]-A[1])*aim-.45*dn+.15*up+.03*step+.02*breath,A[2]+(B[2]-A[2])*aim+.34*recoil+.25*up)
  const seatAt=()=>main.copy(grip7.fromArray(c.arm).applyQuaternion(gun)).add(pin7)
  seatAt()
  const s=clamp((hauled-HT[2])/(1-HT[2])),e=ramp(s),free7=Math.max(block,1-ramp((s-.35)/.65))
  // Both arms have to reach: the gun moves as one piece until they do.
  for(let k=0;k<5;k++){right.anchor(main,gun,c.wrist);right.constrain(main);if(free7>.98)break;support.fromArray(c.fore).applyQuaternion(gun).add(main);left.anchor(support,gun,c.left);if(free7<.02)left.constrain(main)}
  // Where it is met: beside its place, the arm still up.
  haulKeys[2].p.copy(main).add(spot.fromArray(c.out));haulKeys[2].q.copy(gun)
  lean.fromArray(c.lean).normalize()
  if(hauled<HT[2]){
   const t=hauled/HT[2],k=ramp(t),a=(1-k)*(1-k),b=2*k*(1-k)
   haulKeys[1].q.setFromEuler(rot.set(c.turn[3],-.12,0,'YXZ'));haulKeys[1].p.fromArray(c.arm).applyQuaternion(haulKeys[1].q).add(spot.fromArray(c.turn))
   free.setFromEuler(rot.set(-1.309,-.137,.117,'YXZ'));release.set(3.7,-1.35+.3*crouch,-.75+.2*step)
   right.anchor(haulKeys[2].p,haulKeys[2].q,c.wrist)
   right.wrist.multiplyScalar(k*k).addScaledVector(release,a).addScaledVector(spot.fromArray(c.via),b);right.q.copy(free.slerp(right.q,ramp(t*1.3)))
   lean.lerpVectors(spot.set(.4,-1,.6).normalize(),upper.fromArray(c.open).normalize(),ramp(t*1.6)).normalize()
   haulTo(hauled);main.copy(haulNow.p);gun.copy(haulNow.q)
  }else{
   main.lerpVectors(haulKeys[2].p,upper.copy(main),e);haulNow.p.copy(main);haulNow.q.copy(gun)
   right.anchor(main,gun,c.wrist);lean.lerp(upper.fromArray(c.open).normalize(),1-e).normalize()
  }
  right.solve(0,0,true,lean)
  // The free arm: beside the body while the gun comes round, on the handle, or up with the shield.
  support.fromArray(c.fore).applyQuaternion(gun).add(main);left.anchor(support,gun,c.left)
  release.set(CARRY.left[0]+.45,CARRY.left[1]+.3*crouch+1.1*low7,CARRY.left[2]+.57*brace-.22*step+.6*low7)
  free.setFromEuler(rot.set(-1.2+1.117*block,.10-.617*block,-.16-.10*block,'YXZ'))
  if(free7>0){left.wrist.lerp(release,free7);{const m=4*free7*(1-free7);left.wrist.x-=1.2*m;left.wrist.z-=.9*m}left.q.slerp(free,free7)}
  {const f=.30+(c.elbow[0]-.30)*(1-free7)+.19*Math.max(0,-plateShock),p7=shieldArm(block,f,.25);left.solve(f,.25+(c.elbow[1]-.25)*(1-free7),false,p7)}
  j.indexR.rotation.y=-.45+.15*recoil
  j.handR.quaternion.copy(right.fore).invert().multiply(right.q);j.pod.quaternion.copy(right.q).invert().multiply(gun)
  shield.setFromEuler(rot.set(-.318+.186*brace+c.shield[0]*(1-block)+(HUG_.kneel||0)*crouch*(1-block),-.136-1.636*guard+c.shield[1]*(1-block),-.134-.171*guard-.156*roll+c.shield[2]*(1-block),'YXZ'))
  strap(block,c.slip*(1-free7))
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
 const twist7=quat(),swing7=quat(),clip7=vec(),pole7=vec(),flat7=quat()
 // Where the left arm goes when it blocks; k: how far it has got there. The pole is where the elbow points.
 function shieldArm(k,flare,drop){
  if(k<=0)return null
  left.wrist.lerp(clip7.fromArray(HUG_.wrist),k)
  pole7.set(-(.531+flare),-1,.383+drop).normalize().lerp(clip7.fromArray(HUG_.pole),k);return pole7
 }
 // `slip`: how far the plate has slid down the rails on its back.
 function strap(k,slip=0){
  const u=j.shield.quaternion.copy(left.fore).invert().multiply(shield)
  if(u.w<0)u.set(-u.x,-u.y,-u.z,-u.w)
  twist7.set(u.x,0,0,u.w);if(twist7.lengthSq()<1e-6)twist7.set(0,0,0,1);twist7.normalize()
  swing7.copy(u).multiply(free.copy(twist7).invert());if(swing7.w<0)swing7.set(-swing7.x,-swing7.y,-swing7.z,-swing7.w)
  const a=2*Math.acos(Math.min(1,swing7.w));if(a>HUG_.give)swing7.copy(flat7.identity().slerp(swing7,HUG_.give/a))
  u.copy(swing7).multiply(twist7);j.shield.position.fromArray(HUG_.at).sub(clip7.fromArray(HUG_.clip).setY(HUG_.clip[1]+slip).applyQuaternion(u))
  if(k>0)j.handL.quaternion.slerp(flat7.identity(),k)
 }
 const brace_=braceWeapon;brace_.measure=()=>{right.measure();left.measure();reach7();floor.length=LA+LB;if(cannon)meet()};
 // Another body: its cannon, its shield clasp and its measures.
 brace_.kit=(spec,gear)=>{cannon=gear||cannon;HUG_=CLASP[spec?.id]||HUG;shape=POSE[spec?.id]||null;if(cannon){haulKeys[0].p.fromArray(cannon.stow.p);haulKeys[0].q.fromArray(cannon.stow.q);HT=cannon.hold==='hip'?HIPS:HANDS;if(HT===HANDS){haulKeys[1].p.fromArray(CARRY.a);haulKeys[1].q.setFromEuler(new T.Euler(1.5,0,-.1,'YXZ'));meet()}}}
 brace_.fit=role=>shape||(role===0?FIT7:FIT);brace_.hug=()=>HUG_
 brace_.haul=t=>t<HT[2]?haulTo(clamp(t)):haulNow
 return brace_
 function braceWeapon({role,aim,pitch,recoil,attack,guard,brace,weapon,push,plateShock,twist,bend,roll,breath,gait,wave,bank,open,crouch,leftShot,rack=null,draw=0,forward=false,long=0,dual=null,kata=null,slide=0,hauled=null,lens=false,toss=0,low7=0}){
   const plain=role===0||role===3,FIT=shape||(role===0?FIT7:BROAD)
   const S=kata&&!dual?kata:null
   if(S)guard=Math.max(guard,S.L[0]*S.w)
   if(hauled!==null)return shoulderCannon({low7,aim,pitch,recoil,guard,brace,push,plateShock,roll,breath,gait,wave,bank,crouch,hauled,slide,lens})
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
     const wide=plain?Math.max(0,slide):0,raise=.235+.42*low7+FIT.bs*wide+.19*aim+.062*step+.08*push+.239*elevation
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
     // One hand alone carries the rifle while the other throws: it sinks, muzzle down and out of the way.
     if(toss>0){const w=ramp(toss/.3)*(1-ramp((toss-.92)/.26));keys[3].p.x+=1.25*w;keys[3].p.y-=1.5*w;keys[3].p.z+=.5*w;keys[3].q.multiply(free.setFromEuler(rot.set(-.34*w,-.30*w,0,'YXZ')))}
     sweep(swing)
   }else{
     main.set(.575-.816*aim+2.25*travel+.136*step+.195*recoil,
         1.01+1.399*aim+.517*elevation-.323*push+.078*step-.023*breath-1.55*open-.19*shock,
         -3.21-.046*aim-.33*travel+.248*recoil-.123*push+.095*shock)
     gun.setFromEuler(rot.set(tilt,yaw,cant,'YXZ'))
     const heavy=weapon===2?1:0
     carry.set(3.933+.233*guard+.091*step,-1.91+.376*heavy+.158*step+(role?.375:.74)*crouch,-1.159+.211*step-.576*heavy)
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
       if(!role)lowered.setFromEuler(rot.set(-.988+FIT.lt+.049*step+(FIT.kp||0)*crouch,-.28+FIT.lw,-.068+.051*step,'YXZ'))
       carry.x+=FIT.lx+FIT.sx*out;carry.y+=FIT.ly+FIT.sy*out+.9*low7+(FIT.ky||0)*crouch;carry.z+=FIT.sz*out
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
     const lift7=role?guard:0
     release.set(-3.974+2.224*lift7,-1.516+3.695*lift7+.32*crouch,-.758-3.882*lift7+.57*brace-.197*step)
     release.y+=1.1*low7;release.z-=.6*low7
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
   let flare=-.101*(1-aim)+(both?FIT.fl2*aim*(1-guard):0)+.29*guard+.19*Math.max(0,-plateShock)+(S?FIT.fl*S.w:0),drop=-.04+.286*releaseWeight
   if(toss>0){ // the left hand is busy with a throw
    const q=throwAt(toss,thrown),w=q.w,rise=clamp(pitch,-.7,.9)*ramp((toss-.50)/.12)*(1-ramp((toss-.74)/.22))
    n.set(...q.p);if(lens){n.x-=.7*ramp((toss-.5)/.1)*(1-ramp((toss-.85)/.2));n.y+=.45*ramp((toss-.5)/.1)*(1-ramp((toss-.66)/.1));n.z-=.5*ramp((toss-.5)/.1)} // clear of the camera in the head
    n.applyAxisAngle(dir.set(1,0,0),rise*.8).add(j.armL.position)
    left.wrist.lerp(n,w);free.setFromEuler(rot.set(q.r[0]+rise*.8,q.r[1],q.r[2],'YXZ'));left.q.slerp(free,w)
    flare+=(q.flare-flare)*w;drop+=(q.drop-drop)*w
   }
   const block7=role?0:ramp(guard*1.3);left.solve(flare,drop,false,role?null:shieldArm(block7,flare,drop))
   j.indexR.rotation.y=blade?0:-.532-mainYaw*.445+.118*recoil
   const held=j[labels[weapon]]
   held.quaternion.copy(right.q).invert().multiply(gun)
   // The shield is on a telescoping cradle. It counter-rotates on the forearm,
   // leaving the supporting hand free to drop back as the shield comes forward.
   shield.setFromEuler(rot.set(-.318+.327*aim+.186*brace+(role?0:(HUG_.kneel||0)*crouch*(1-guard)),-.136+.467*aim-1.636*guard+(both?FIT.sh*aim*(1-guard):0),
         -.134+.244*aim-.171*guard-.156*roll,'YXZ'))
   j.shield.quaternion.copy(left.fore).invert().multiply(shield)
   p.lerpVectors(left.mid,left.wrist,.52)
   p.x-=(role===2?.34:.532)-.275*guard;p.z+=(role===2?.42:.91)-.659*aim-1.576*guard+.529*brace
   p.y+=(role===2?.21:.926)-.688*aim-.275*travel
   if(plain)p.addScaledVector(n.set(-1,0,0).applyQuaternion(shield),FIT.so+.24*guard)
   j.shield.position.copy(p).sub(left.mid).applyQuaternion(free.copy(left.fore).invert())
   if(!role)strap(block7)
   else if(dual){j.shield.quaternion.identity();j.shield.position.set(-1.0,-1.34,.06)}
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
