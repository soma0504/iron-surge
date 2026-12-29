import {T,gfx,TAU,mesh,v,face,flat,metal,sheet,seed} from './parts.js'
import {drive,impact,stepDrive} from './kinetics.js'
import {LIST,formOf} from './forms.js'
import {plan} from './tread.js'

// The bay exercises the same suspension, angular impulses and gait as combat.
// These are control inputs; preview state never changes mission state.
export function testRig(){
 return {p:v(),way:v(),vel:v(),drive:drive(),yaw:0,ground:true,turn:0,jet:false,forward:1,strafe:0,time:0,
         cycle:0,air:0,walk:0,aim:0,guard:0,caption:'',round:-1,pose:'idle',weapon:0,open:0}
}
export function rigStep(q,dt,fx){
 const boost=q.pose==='boost',hit=q.pose==='hit',stride=q.pose==='walk'
 let h=dt*(hit?.46:boost?.76:1)
 const time=q.time+=h
 const smooth=(name,n,rate)=>q[name]+=(n-q[name])*(1-Math.exp(-rate*h))
 smooth('walk',+stride,8.3)
 {const go=Math.hypot(q.vel.x,q.vel.z);q.cycle=(q.cycle+h*go/plan(go).length)%1}
 const t=time%3.5
 const sword=q.pose==='aim'&&q.weapon===3
 // The demonstration runs through every form of the machine a little slower than in a fight:
 // three cuts and a spin for the twin sabres, single cuts run together for the others.
 if(!sword){q.attack=0;q.reel=undefined}
 else{
  const plan=q.role===1?[[0,.62],[1,.62]]:q.role===3?[[5,0],[22,.6]]:[[2,0],[19,0],[20,.6]]
  if(!q.reel||q.reel.plan!==q.role)q.reel={plan:q.role,i:0,s:0}
  const r=q.reel,[id,rest]=plan[r.i];q.form=id
  const f=formOf(q),end=(rest?f.rate:f.again)+rest;r.s+=h*.62
  q.attack=r.s<f.rate?Math.max(.0001,r.s/f.rate):0
  if(r.s>=end){r.s=0;r.i=(r.i+1)%plan.length}
 }
 q.jet=boost&&t<2.06
 q.turn=boost?Math.sin(2.31*time)*.52:0
 q.strafe=boost?Math.sin(1.37*time)*.63:0
 q.forward=Math.sqrt(1-q.strafe*q.strafe)
 q.ground=true
 q.air=+!q.ground
 // The bay stands still; the machine covers its ground all the same, and its feet know it.
 {const speed=q.jet?44:stride?10.5:0,x=q.strafe*speed-q.vel.x,z=-q.forward*speed-q.vel.z,d=Math.hypot(x,z),now=Math.hypot(q.vel.x,q.vel.z),most=h*(q.jet?72:stride?19:now>13?136:42),k=d>most?most/d:1
 q.vel.x+=x*k;q.vel.z+=z*k;q.vel.y=0;q.way.addScaledVector(q.vel,h)}
 smooth('aim',q.pose==='aim'?1:hit?.81:boost?.84:0,7)
 smooth('guard',hit&&Math.floor((time+.29)/1.162)%4===3?1:0,16)
 q.caption=q.pose==='aim'?'照準姿勢':stride?'歩行':boost?(q.jet?t<.32?'初期加速':'ブースト':q.drive.skim||q.vel.length()>16?'逆噴射':q.drive.squat>.1?'踏ん張り':'停止'):''
 if(sword)q.caption=q.attack===0?'残心':['三連撃','旋回薙ぎ','踏み込み斬り','返し斬り','叩き割り','盾打ちから横薙ぎ','払い上げ'][q.form&15]
 if(hit){
   const index=Math.floor(time/1.162),mode=index%4
   q.caption=['胸部に直撃','左肩に被弾','右脚に被弾','シールド防御'][mode]
   if(index!==q.round){
     q.round=index
     const p=[v(-.61,13.11,-2.468),v(-4.41,14.38,-1.813),v(1.64,5.22,-1.971),v(-3.82,12.13,-4.72)][mode]
     const dir=[v(.09,0,1),v(.918,0,.31),v(-.808,0,.568),v(.04,0,1)][mode]
     impact(q,mode===2?86:65,p,dir,mode===3)
     fx(p,mode===3)
   }
 }
 stepDrive(q,h)
}
function grain(g,w,h,r){
 const im=g.getImageData(0,0,w,h)
 for(let k=0;k<im.data.length;k+=4){
  let a=(r()-.5)*8
  for(let i=0;i<3;i++)im.data[k+i]+=a
 }
 g.putImageData(im,0,0)
}
function drum(){
 const w=3072,h=1024,{g,map}=sheet(w,h),r=seed(314)
 const grad=g.createLinearGradient(0,0,0,h)
 for(let [y,c] of [[0,'#070d13'],[.21,'#101e2a'],[.54,'#273d4e'],[.81,'#3a5465'],[1,'#09131f']])grad.addColorStop(y,c)
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 for(let i=0;i<48;i++){
    let x=i*w/48
    g.fillStyle='rgba(4,8,12,'+(.08+r()*.16)+')';g.fillRect(x,0,60,h)
    g.fillStyle='#020b133b';g.fillRect(x,0,5,h)
    for(let j=0;j<6;j++)g.fillRect(x+12,445+j*14,42,7)
    if(i%3===0){
      let hot=i%12===0||i%12===3
      g.fillStyle='#070e15';g.fillRect(x-7,219,23,535)
      g.fillStyle=hot?'#ff8151':'#b4e4ff'
      g.shadowColor=hot?'#ff4e10':'#78caff';g.shadowBlur=25
      g.fillRect(x,277,5,336)
      g.shadowBlur=80;g.fillRect(x,277,5,336);g.shadowBlur=0
      g.fillStyle='#040811';g.fillRect(x,451,7,15)
      g.fillStyle='#96adbf77';g.fillRect(x+14,212,3,531)
    }
 }
 for(let y of [204,546,734]){
   g.fillStyle='#09141ebf';g.fillRect(0,y,w,36)
   g.fillRect(0,y-11,w,4);g.fillRect(0,y-38,w,3)
   for(let j=0;j<w;j+=32)g.fillRect(j,y-38,3,38)
   g.fillStyle='#102733';g.fillRect(0,y+32,w,9)
   for(let i=0;i<24;i++){
    g.fillStyle=i%3===0?'#ff814e':'#9eb9cc'
    g.fillRect(i*128,y+4,31,5)
   }
 }
 const haze=g.createLinearGradient(0,0,0,h)
 for(let [y,c] of [[0,'#041019bb'],[.39,'#1326357f'],[.68,'#4c728d66'],[.837,'#1a2d41db'],[1,'#07111d']])haze.addColorStop(y,c)
 g.fillStyle=haze;g.fillRect(0,0,w,h)
 grain(g,w,h,r)
 return map
}
function pad(){
 const w=1536,{g,map}=sheet(w,w),r=seed(6483)
 g.translate(w/2,w/2)
 const grad=g.createRadialGradient(-20,52,20,0,0,w*.52)
 grad.addColorStop(0,'#8598a7');grad.addColorStop(.31,'#3f5465');grad.addColorStop(.58,'#1b2c3d');grad.addColorStop(1,'#0b1521')
 g.fillStyle=grad;g.fillRect(-w/2,-w/2,w,w)
 for(let i=0;i<9000;i++){
   g.fillStyle=i%2?'#ffffff0b':'#131c2b11';g.fillRect((r()-.5)*w,(r()-.5)*w,r()*42,r()*3)
 }
 g.strokeStyle='#0d1b27a8';g.lineWidth=1
 for(let x=-700;x<740;x+=72){
   g.beginPath();g.moveTo(x,-770);g.lineTo(x,770);g.stroke()
   g.beginPath();g.moveTo(-770,x);g.lineTo(770,x);g.stroke()
 }
 for(const [radius,color,width] of [[101,'#233646',3],[133,'#0b2236',2],[159,'#95b3bf',2],[216,'#0e1b24',14],[241,'#748790',4],[260,'#e6b275',2],[398,'#0e1c2a',15]]){
   g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.arc(0,0,radius,0,TAU);g.stroke()
 }
 for(let i=0;i<120;i++){
   g.rotate(TAU/120)
   g.fillStyle=i%5===0?'#ffd6aa':'#8cabb8';g.fillRect(-1,180,2,i%5===0?19:7)
   g.fillStyle=i%15<9?'#8fe5ff':'#32404c';g.fillRect(-5,214,10,4)
   if(i%10===0){
     g.fillStyle='#172738';g.fillRect(-9,262,18,112)
     g.fillStyle='#526879';g.fillRect(-7,314,14,44)
     g.fillStyle='#c36c46';g.fillRect(-6,289,12,18)
   }
 }
 grain(g,w,w,r)
 return map
}
export function bay(){
 const deck=new T.Scene()
 deck.background=new T.Color(0x0a1621)
 const wall=mesh(deck,new T.CylinderGeometry(48,48,77,96,1,true),flat(0xe3efff,{map:drum(),side:T.BackSide,fog:false}),0,24,0)
 const floor=face(deck,gfx.on?metal(0xffffff,{map:pad(),fog:false,pbr:{nrm:'steel',space:'world',scale:.16,metal:.35,rough:.72,bump:.6}}):flat(0xffffff,{map:pad(),fog:false}),0,0,0,100,100)
 floor.rotation.x=-Math.PI/2
 floor.userData.scenery=wall.userData.scenery=true
 floor.userData.floor=true
 if(gfx.on){ // one key lamp; the soft boxes round it are in the environment (sky.js)
  const key=new T.DirectionalLight(0xfff0db,1);key.position.set(14,25,-16);deck.add(key);deck.userData.key=key;return deck
 }
 const key=new T.DirectionalLight(0xfff0db,2.24);key.position.set(14,25,-16);deck.add(key)
 const edge=new T.DirectionalLight(0x8bd6ff,2.91);edge.position.set(-12,15,12);deck.add(edge)
 const fill=new T.DirectionalLight(0xa8cfff,1.04);fill.position.set(-16,6,-9);deck.add(fill)
 deck.add(new T.HemisphereLight(0xd9eaff,0x867774,1.28))
 return deck
}
