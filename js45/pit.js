import {scanStart,scanTime} from './ignition.js'
import {T,TAU,group,mesh,face,flat,metal,Batch,sheet,clamp,v,seed,ease,gfx} from './parts.js'
import {suits,roleOf,weaponFor} from './roles.js'
import {sketch,ready,flush,learn} from './sketch.js'
import {wearInk} from './skins.js'
import {salon} from './finery.js'
import {wake} from './wake.js'
import {dials} from './dials.js'
function text(g,msg,x,y,size,fill='#e4f3f4',align='center'){
 g.fillStyle=fill;g.textAlign=align;g.font='bold '+size+'px monospace';g.fillText(msg,x,y)
}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function line(g,x,y,xx,yy,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke()}
function arc(g,x,y,r,c,w=1,a=0,b=TAU){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
function scheme(g,x,y,s,c){
 g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle=c;g.lineWidth=1.45
 for(let i of [-1,1]){
  g.save();g.scale(i,1)
  for(let [X,Y,w,h] of [[0,0,12,17],[0,7,9,5],[2,20,26,26],[7,25,18,9],[28,18,22,20],[32,39,14,21],[33,62,16,26],[35,90,11,11],[0,48,19,14],[1,62,23,15],[5,78,16,25],[6,104,14,11],[3,116,20,34],[1,152,25,11]]){
   g.strokeRect(X,Y,w,h);rect(g,X,Y,w,h,c+'20')
  }g.restore()
 }
 g.restore()
}
export function cockpit(scene){
 // Whatever changes during play is painted by the graphics card itself.
 let paint=sheet;const none={}
 const rig=group(scene),shell=group(rig),b=Object.assign(new Batch(),{names:[]}),interactive=[],panels=[],windows=[],tops=[],sticks=[]
 const steel=0x343f48,trim=0x515f6c,black=0x0b121b,rubber=0x17202b,lip=0x798792
 const NAMES={steel,trim,black,rubber,lip,strip:0x5f8f98},glass=new T.Color(1,1,1);let tinted=false
 const cyl=new T.CylinderGeometry(1,1,1,40),bolt=new T.CylinderGeometry(1,1,1,6)
 const disc=(x,y,z,r,len,c,geo=cyl)=>b.add(geo,c,x,y,z,r,len,r,Math.PI/2)
 const B=(x,y,z,w,h,d,c,...angles)=>b.box(c,x,y,z,w,h,d,...angles)
 const powerMat=flat(0xff5b3d),led=flat(0x73ffde)
 function panel(x,y,z,w,h,W,H,action,rx=0,ry=0){
  if(paint===none)W=H=4
  let canvas=(paint===none?sheet:paint)(W,H);let mat=flat(0xffffff,{map:canvas.map,fog:false})
  if(paint!==sketch){canvas.map.generateMipmaps=false;canvas.map.minFilter=T.LinearFilter}else mat.defines={...mat.defines,G_SRGB:1}
  let o=face(shell,mat,x,y,z,w,h);o.rotation.set(rx,ry,0,'YXZ')
  const out={...canvas,o,mat};panels.push(out)
  if(action){interactive.push(o);o.userData.act=action}
  return out
 }
 // The hull is closed all round. What looks like glass is a ring of monitors fed by
 // the camera eye in the head, with nothing but thin frames between them.
 B(0,-.68,-1.19,1.02,.67,.41,steel)
 B(0,-.739,-1.124,1.0,.57,.19,rubber)
 B(0,-.803,-.823,1.21,.17,.13,steel)
 B(0,-1.3,-.67,3.05,.16,1.84,black)
 B(0,.79,-1.06,.86,.1,.24,black)
 B(0,.726,-1.03,.82,.09,.15,steel)
 B(0,.672,-1.035,.84,.02,.1,trim)
 const top=.80,foot=-.76,mid=(top+foot)/2,tall=top-foot
 function windowScreen(x,z,w,ry){
  const a=panel(x,mid,z,w,tall,gfx.on?4:512,gfx.on?4:512,null,0,ry)
  // Blend only the display surfaces. Rails and console retain their own depth.
  a.mat.transparent=true
  a.mat.depthWrite=false
  a.mat.opacity=.9999 // Canvas fallback samples alpha for translucent materials.
  windows.push(a);return a
 }
 // Corner marks and a darker rim: a picture on a screen, not a hole in the wall.
 const films=[]
 function film(x,z,w,ry,name){
  const c=sheet(768,768),g=c.g,E=768
  g.clearRect(0,0,E,E)
  for(const [x0,y0,x1,y1] of [[0,0,46,0],[E,0,E-46,0],[0,0,0,46],[0,E,0,E-46]]){
   const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,'rgba(3,10,16,.62)');q.addColorStop(.35,'rgba(8,30,40,.24)');q.addColorStop(1,'rgba(8,30,40,0)');rect(g,0,0,E,E,q)
  }
  for(const u of [0,1])for(const h of [0,1]){
   const X=u?E-26:26,Y=h?E-26:26,d=u?-1:1,e=h?-1:1
   rect(g,Math.min(X,X+d*54),Y-(h?3:0),54,3,'rgba(141,240,232,.6)');rect(g,X-(u?3:0),Math.min(Y,Y+e*54),3,54,'rgba(141,240,232,.6)')
  }
  for(let j=1;j<12;j++)for(const X of [14,E-22])rect(g,X,j*E/12,j%3?5:9,2,'rgba(170,226,226,.42)')
  if(name)text(g,name,name==='R'?E-52:52,E-46,24,'rgba(150,236,228,.7)')
  const o=face(shell,flat(0xffffff,{map:c.map,transparent:true,depthWrite:false,fog:false}),x,mid,z,w,tall)
  o.rotation.set(0,ry,0,'YXZ');o.visible=false;o.renderOrder=2;films.push(o)
 }
 windowScreen(0,-1.27,1.34,0);film(0,-1.268,1.34,0,'')
 // Overhead is plain armour: ribbed plates, a cable tray and two dim strip lights.
 B(0,top+.085,-.2,3.12,.12,2.36,rubber)
 for(let k=0;k<6;k++)B(0,top+.022,-1.08+k*.36,2.94,.03,.05,black)
 B(0,top+.012,-.28,.3,.05,1.5,steel);B(0,top-.014,-.28,.2,.01,1.44,trim)
 for(let s of [-1,1]){
  windowScreen(1.088*s,-.866,1.146,-s*.779);film(1.087*s,-.864,1.146,-s*.779,s<0?'L':'R')
  windowScreen(1.5*s,.2,1.32,-s*Math.PI/2);film(1.498*s,.2,1.32,-s*Math.PI/2,'')
  // frames between the screens
  for(const [x,z,ry] of [[.675,-1.262,-.39],[1.497,-.462,-1.17],[1.497,.87,-1.57]]){
   B(x*s,mid,z,.036,tall+.05,.04,black,0,s*ry)
   B(x*s,mid,z+.021,.013,tall+.03,.006,steel,0,s*ry)
   for(const y of [top-.09,.18,foot+.16])B(x*s,y,z+.018,.05,.03,.024,rubber,0,s*ry)
  }
  for(const y of [top+.008,foot]){
   B(.335*s,y,-1.262,.68,.03,.044,black);B(1.088*s,y,-.86,1.17,.03,.044,black,0,-s*.779);B(1.497*s,y,.2,.044,.03,1.34,black)
  }
  B(.42*s,top+.008,-.3,.05,.04,1.6,black);B(.95*s,top+.012,-.42,.62,.034,.86,steel);B(.95*s,top+.004,-.42,.5,.03,.74,black)
  b.box(0x5f8f98,.675*s,top-.002,-.38,.016,.01,1.1,0,0,0,'light')
  for(const z of [-.78,-.42,-.06])for(const x of [.67,1.23])disc(x*s,top+.0,z,.011,.02,trim,bolt)
  // sills below the side screens
  B(1.13*s,-1.03,-.915,1.22,.5,.1,steel,0,-s*.779);B(1.105*s,-.783,-.878,1.17,.026,.1,trim,0,-s*.779)
  B(1.56*s,-1.03,.2,.1,.5,1.36,steel);B(1.53*s,-.783,.2,.1,.026,1.34,trim)
  B(1.53*s,0,1.5,.14,2.3,1.26,steel)
   B(.306*s,-.477,-1.052,.375,.367,.225,steel,-.12,-s*.083)
   B(.31*s,-.476,-.947,.351,.317,.038,rubber,-.12,-s*.083)
   B(.302*s,-.474,-.925,.317,.29,.026,black,-.12,-s*.083)
   B(.292*s,-.281,-1.114,.345,.168,.18,steel,0,0,s*-.073)
   B(.307*s,-.277,-1.014,.255,.087,.028,black)
   B(.319*s,-.197,-1.145,.32,.034,.14,trim,0,0,-s*.14)
   B(.343*s,-.658,-.875,.36,.103,.05,steel)
   for(let k=0;k<11;k++)B(s*(.2+k*.023),-.668,-.846,.012,.062,.018,black)
   B(.56*s,-.62,-.606,.27,.238,.5,steel,-.21)
   B(.56*s,-.98,-.62,.22,.56,.4,black)
   B(.56*s,-.535,-.588,.25,.085,.439,black,-.21)
   for(let j=0;j<6;j++)B((.492+j*.027)*s,-.477,-.619,.013,.021,.126,trim,-.2)
   const stick=group(shell,.355*s,-.488,-.338),handle=Object.assign(new Batch(),{names:[]})
   sticks.push(stick)
   handle.box(black,0,.064,0,.039,.216,.043,-.024)
   handle.box(rubber,0,.166,.002,.083,.044,.062,.09)
   handle.box(trim,0,.19,.005,.069,.009,.046)
   handle.box(0xcd4720,-.038*s,.168,.018,.016,.026,.022)
   for(let r of [.014,.008])handle.add(bolt,r>.01?black:0x8299a2,0,.168,.036,r,.008,r,Math.PI/2)
   handle.finish(stick)
   for(let j=0;j<3;j++){
    B((.428+.019*j)*s,-.34,-.879,.012,.04,.015,0xd49d47,0,0,-s*.33)
   }
   for(let x of [.148,.451])for(let y of [-.334,-.614])disc(x*s,y,-.894,.009,.012,lip,bolt)
   for(let x of [.13,.34]){disc(x*s,.72,-.952,.013,.007,black,bolt);disc(x*s,.72,-.947,.006,.008,lip,bolt)}
 }
 B(0,-.461,-.997,.302,.623,.221,steel)
 B(0,-.405,-.925,.267,.524,.081,trim)
 B(0,-.538,-.878,.265,.327,.046,rubber,-.115)
 B(0,-.242,-1.031,.307,.232,.24,steel)
 B(0,-.149,-1.038,.216,.08,.244,steel)
 for(let s of [-1,1])B(s*.104,-.165,-1.032,.088,.119,.242,steel,0,0,s*.78)
 disc(0,-.245,-.898,.142,.049,black);disc(0,-.245,-.869,.132,.018,trim);disc(0,-.245,-.851,.123,.022,black)
 for(let i=0;i<12;i++)disc(.136*Math.cos(i*TAU/12),-.245+.136*Math.sin(i*TAU/12),-.865,.004,.023,steel,bolt)

 disc(-.24,-.281,-1.012,.041,.038,black);disc(-.24,-.281,-.99,.031,.04,trim);disc(-.24,-.281,-.966,.023,.028,rubber)
 for(let j=0;j<9;j++)B(-.368+j*.008,-.266,-.97,.005,.015,.018,0x98bbc1)
 // With a graphics card these panels work out their own pictures (dials.js); the strokes below serve the others.
 if(gfx.on)paint=none;else if(ready())paint=sketch
 const defense=panel(-.336,-.264,-.952,.122,.051,212,92,'guard')
 const rack=panel(.307,-.262,-.947,.242,.066,320,88,'weapon')
 const radar=panel(0,-.245,-.836,.244,.244,256,256,'range')
 radar.o.geometry=new T.CircleGeometry(.122,56);radar.o.scale.set(1,1,1)
 const boost=panel(-.292,-.455,-.896,.297,.262,320,282,'ascend',-.12,.083)
 const heat=panel(.292,-.455,-.896,.297,.262,320,282,'weapon',-.12,-.083)
 const stats=panel(0,-.513,-.839,.243,.271,240,288,'telemetry',-.115)
 const nav=panel(.80,.60,-1.115,.26,.0589,512,116,'telemetry',0,-.779)
 const left=panel(-.80,.60,-1.115,.26,.0589,512,116,'camera',0,.779)
 for(let [idx,act] of ['night','camera','exit'].entries()){
  let x=(idx-1)*.222
  B(x,.545,-.91,.215,.11,.18,black)
  B(x,.538,-.814,.192,.073,.02,trim)
  const t=panel(x,.538,-.795,.172,.058,256,86,act)
  tops.push(t)
 }
 // Starboard starter switch on its own pedestal.
 B(.644,-.455,-.647,.144,.13,.128,black,-.3)
 B(.644,-.82,-.69,.12,.66,.09,black)
 paint=sheet
 const power=panel(.644,-.425,-.559,.144,.075,256,120,'power',-.26)
 const g=power.g;rect(g,0,0,256,120,'#762113');rect(g,4,4,248,108,'#e64528');text(g,'POWER',128,73,60,'white')
 const lamp=mesh(shell,new T.BoxGeometry(.09,.009,.013),led,.644,-.469,-.553)
 b.finish(shell,{steel:metal(0xffffff,{vertexColors:true,specular:0x11141a,shininess:21,pbr:{nrm:'steel',space:'object',scale:1.6,metal:.35,bump:.5,env:1.1,defines:{G_CABIN:'.0'}}})})
 const grain=sheet(256,256,true),rnd=seed(627)
 rect(grain.g,0,0,256,256,'#fafafa')
 for(let i=0;i<2100;i++)rect(grain.g,rnd()*256,rnd()*256,rnd()*1.3,rnd()*2.7,'#04142023')
 for(const part of shell.children)if(part.isMesh&&part.material.vertexColors&&!part.material.isMeshStandardMaterial){
  part.userData.consoleShell=true
  if(part.material.isMeshPhongMaterial){
   const a=part.geometry.attributes
   for(let i=0;i<a.uv.count;i++){
    const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i)
    a.uv.setXY(i,4*(Math.abs(a.normal.getX(i))>.7?z:x),4*(Math.abs(a.normal.getY(i))>.7?z:y))
   }
   part.material.map=grain.map
  }
 }
 const meters=[boost,heat,stats,nav,left,radar,defense,rack]
 // Every changed instrument is a picture to be sent to the graphics card. In play only one goes per
 // frame, and none again before the others have had their turn.
 let quota=99,beat=0
 function dirty(m,key){
  if(m.signal===key||quota<1||quota<9&&m.wait>beat)return false
  quota--;m.wait=beat+6
  m.signal=key;rect(m.g,0,0,m.c.width,m.c.height,'#090f15');m.map.needsUpdate=true;return true
 }
 // Every letter the instruments may need, so that none has to be made in the middle of a fight.
 if(ready()){
  const n='0123456789%/.:-° ms',names=suits.map(q=>q.id+q.name).join(''),guns=suits.flatMap((q,i)=>q.slots.map(k=>weaponFor(i,k)))
  learn([[n,[19,25,30,36,43,45,46,50]],['BOOSTGUN HEATALERT0123456789IS-',[27,18]],['飛行中加速地上冷却'+guns.map(w=>w.jp).join(''),[27]],[names+'0123456789',[35]],['HP ',[30]],['GUARDNORMALDANGERMANUAL AIMHOLD TO SCOPE',[26]],['HDGFCSALT ',[25]],[guns.map(w=>w.title).join(''),[38]],['km/h',[22]],['迷彩中光学修理SHIELDGUARD',[40]],['暗視点降機',[41]],['▲',[19]]])
 }
 let swept=-100,last=-100,lastBoot=-100,shown=true
 // With a graphics card the start-up is a work of its own (wake.js); the strokes below are for machines without.
 const dawn=gfx.on?wake(windows):null;let waking=false,awake=0,made=null
 const dash=gfx.on?dials({boost,heat,stats,radar,guard:defense,rack,nav,fcs:left,night:tops[0],view:tops[1],exit:tops[2]}):null,order=['boost','heat','stats','nav','fcs','radar','guard','rack']
 let frame=suits[0]
 function videoSync(g,i,t){
   // Clear the diagnostic pixels behind the scan so the actual camera is visible.
   const y=-32+588*ease(t/scanTime)
   g.save()
   const mask=g.createLinearGradient(0,y-48,0,y+4)
   const gain=.66+.34*ease(t/scanTime)
   mask.addColorStop(0,'rgba(0,0,0,'+gain+')')
   mask.addColorStop(1,'rgba(0,0,0,0)')
   g.globalCompositeOperation='destination-out'
   rect(g,0,0,512,512,mask)
   g.globalCompositeOperation='source-over'
   const edge=g.createLinearGradient(0,y-42,0,y+10)
   edge.addColorStop(0,'#369db000')
   edge.addColorStop(.8,'#54ecff66')
   edge.addColorStop(1,'#74dfff00')
   rect(g,0,y-42,512,52,edge)
   rect(g,0,y-2,512,2,'#cbffff')
   g.globalAlpha=1-ease((t-.6)/.34)
   for(let j=0;j<y-3;j+=6)rect(g,0,j,512,1,'#53e7f52a')
   if(i===0){
    const r=94-64*ease(t/.8)
    for(const u of [-1,1])for(const v of [-1,1]){
      const x=256+u*r,h=277+v*r*.78
      if(h>y-5)continue
      rect(g,x,h,-u*14,2,'#bcffff')
      rect(g,x,h,2,-v*10,'#bcffff')
    }
   }
   g.restore()
 }
 function drawBoot(t){
  let d=Math.max(0,(t-1.65)/1.74)
  for(let [i,{g,map}] of windows.entries()){
   if(t>=scanStart[i]+scanTime)continue
   rect(g,0,0,512,512,'#090d12')
   if(t<0){map.needsUpdate=true;continue}
   if(i==0){
    if(t<1.68){
      if(t<.34){const w=256*ease(t/.27);rect(g,256-w,249,w*2,3,'#adf9ee')}
      else{g.fillStyle='#f6c556';g.beginPath();for(let [x,y] of [[198,187],[238,187],[256,209],[274,187],[314,187],[296,205],[282,205],[256,237],[230,205],[216,205]])g.lineTo(x,y);g.fill()
      text(g,'I.S.D.F.',256,273,31);text(g,'SEVENTH MOBILE UNIT',256,294,15,'#91a7ad')}
    }else{
      text(g,frame.id+'   /   MOBILE CONTROL SYSTEM',256,121,20);text(g,'STARTUP   CHECK',40,157,13,'#c6d6d5','left');text(g,Math.round(100*clamp(d))+'%',462,157,15)
      line(g,35,134,478,134,'#d4d5cf');rect(g,181,148,235*clamp(d),8,'#f4c966')
      scheme(g,265,179,1.06,'#bcd2dc')
      text(g,frame.id,39,212,36,'#eff5f7','left');text(g,frame.name,40,236,18,'#c5d3d9','left')
      for(let j=0;j<6;j++){let active=d*6>j;text(g,['OPTICS','MAIN BUS','R. ARM','L. ARM','SERVO','BALANCE'][j],348,196+22*j,13,'#c2c9cd','left');text(g,active?'OK':'--',452,196+22*j,13,active?'#89efcf':'#678')}
    }
   }else{
    for(let j=0;j<30;j++){
      const a=(j+Math.floor(t*18))%94
      text(g,'['+('00'+a).slice(-3)+']    '+['SERVO RESPONSE','BIAS VOLTAGE  ','MOTOR CHECK   ','TRAVEL LIMIT  ','POSITION      ','LINK STATUS   '][a%6]+'    00'+(a+126)+'      PASS',20,27+16*j,13,'#d8e1da','left')
    }
   }
   if(t>=scanStart[i])videoSync(g,i,t-scanStart[i])
   map.needsUpdate=true
  }
 }
 function dial(g,n,label,sub,hot=false){
   let c=hot?'#ff7554':'#d7eeed'
   text(g,label,16,34,27,'#e9f2f3','left');text(g,hot?'ALERT':frame.id,303,32,18,hot?c:'#8a9ea4','right')
   const cx=160,cy=171
   for(let j=0;j<=50;j++){
     let a=Math.PI+j*Math.PI/50,r=j%10?101:93,dx=Math.cos(a),dy=Math.sin(a)
     line(g,cx+dx*r,cy+dy*r,cx+dx*109,cy+dy*109,j>=45?'#f77c51':'#d6e0e2',j%10?2:4)
     if(j%10==0)text(g,j*2,cx+dx*128,cy+dy*117+7,19)
   }
   arc(g,cx,cy,87,c,3,Math.PI,Math.PI+Math.PI*n/100)
   line(g,cx,cy,cx-95*Math.cos(n*Math.PI/100),cy-95*Math.sin(n*Math.PI/100),c,5)
   arc(g,cx,cy,6,'#fff',6)
   rect(g,92,183,136,53,'#202e36');text(g,Math.round(n)+'%',160,225,43,c)
   text(g,sub,160,268,27,'#96fff1')
 }
 function display(s,force=false){
  const {powered,boot,time}=s
  for(let [i,w] of windows.entries()){
   w.o.visible=!powered&&boot<scanStart[i]+scanTime
   w.o.position.y=mid+(i===0?tall*(1-(s.shutter??1)):0)
  }
  for(const [i,o] of films.entries()){const k=powered?1:dawn?ease((boot-scanStart[i]-.55)/.4):0;o.visible=k>0&&s.film!==false;o.material.opacity=k}
  waking=!powered&&boot>=0
  const helm=s.me
  if(frame!==suits[roleOf(helm.role)]){frame=suits[roleOf(helm.role)];force=true}
  sticks[0].rotation.set((helm.forward||0)*-.22,0,(helm.strafe||0)*-.25)
  sticks[1].rotation.set(.18*helm.recoil+helm.pitch*.21,0,helm.guard*.075+(helm.turn||0)*.245)
  const instruments=powered||boot>=3.22
  power.o.visible=lamp.visible=!powered&&boot<.36
  if(!powered||!shown||force||tinted)for(const [i,m] of meters.entries()){
    const level=powered||!instruments?1:.035+.965*ease((boot-3.22-i*.12)/.59)
    m.mat.color.copy(glass).multiplyScalar(level)
  }
  tinted=false
  power.o.position.z=-.559-(boot>=0&&boot<.32?.012:0)
  if(dawn){
   if(!powered){awake=0;dawn.pages(roleOf(helm.role));dawn.step(boot,time)}
   // The pages are only needed while the machine wakes up.
   else if(s.rest&&dawn.ready&&++awake>240)dawn.drop()
  }else if(!powered&&(force||Math.abs(boot-lastBoot)>(boot>=3.5||boot<.34?.029:.068)||boot<0&&lastBoot>=0)){drawBoot(boot);lastBoot=boot}
  if(dash){
   lamp.material.color.set(powered?0x5bffba:0xff4a19);shown=instruments;last=time
   const at=(from,n)=>{const t=boot-from;return t<.62?100*ease(t/.62):n+(100-n)*(1-ease((t-.72)/.62))},key=n=>powered||boot>.3?1:0
   // While the machine wakes up every needle runs once over its whole scale.
   dash.step(s,name=>{const i=order.indexOf(name);return i<0?key():powered?1:instruments?.035+.965*ease((boot-3.22-i*.12)/.59):0},powered||!instruments?null:{energy:at(3.40,helm.energy),heat:at(3.52,helm.heat),life:ease((boot-3.7)/.9),busy:boot<4.75})
   return
  }
  const live=!force&&shown===instruments&&time>last;beat++;quota=live&&!waking?2:99
  // The radar has a frame to itself, unless frames are so few that it would take them all.
  const sweep=!live||time-swept>.04;if(sweep)swept=time;if(live&&sweep&&!waking&&time-last<.036)quota=0
  last=time
  if(!instruments&&!shown&&!force&&last!==0)return
  shown=instruments
  if(!instruments)for(let m of meters)dirty(m,'off')
  for(let [i,t] of tops.entries()){
    if(!dirty(t,'switch'+s.night))continue
    rect(t.g,0,0,256,86,'#101f28');text(t.g,['暗視','視点','降機'][i],128,56,41,i===2?'#ffa17c':'#b8eee8');rect(t.g,9,12,8,62,i===0&&s.night?'#41ffca':'#89929d');t.map.needsUpdate=true
  }
  lamp.material.color.set(powered?0x5bffba:0xff4a19)
  if(!instruments)return
  const me=s.me
  const W=s.weapon||0
  const charge=me.role===2?me.energy:me.shield,engaged=me.cloaked||me.brace
  if(dirty(defense,frame.id+Math.ceil(charge)+'/'+engaged+me.servicing)){
   const color=charge<19?'#ff7a4e':engaged?'#58f6e1':'#b1d1d8'
   text(defense.g,me.role===2?(me.cloaked?'迷彩中':'光学迷彩'):me.servicing?'修理中':me.brace?'GUARD':'SHIELD',106,46,40,color)
   rect(defense.g,7,62,198,17,'#1e343e');rect(defense.g,7,62,1.98*charge,17,color)
  }
  const cycle=me.role===2?Math.ceil((me.rifleCycle||0)*10):0
  if(dirty(rack,frame.id+W+'/'+cycle)){
   const sw=320/frame.slots.length
   for(let i=0;i<frame.slots.length;i++){
    const x=3+i*sw,active=frame.slots[i]===W
    rect(rack.g,x,4,sw-6,80,active?'#173f41':'#131e29')
    rect(rack.g,x+3,68,sw-12,13,active?'#68fff1':'#364b58')
    const loading=frame.slots[i]===2&&cycle>0
    text(rack.g,loading?(cycle/10).toFixed(1)+'s':'0'+(1+i),x+(sw-6)*.5,52,loading?36:45,loading?'#ffbf7b':active?'#c0fff8':'#9aaeb9')
   }
  }
  if(dirty(boost,Math.round(me.energy)+'/'+me.jet+me.air))dial(boost.g,me.energy,'BOOST',me.air?'飛行中':me.jet?'加速中':'地上',me.energy<15)
  if(dirty(heat,frame.id+Math.round(me.heat)+"/"+me.jam+W))dial(heat.g,me.heat,'GUN HEAT',me.jam?'冷却中':s.gun.jp,me.jam)
  let g=stats.g
  if(dirty(stats,frame.id+Math.ceil(me.hp)+"/"+me.brace)){
  text(g,frame.id,120,37,35);line(g,18,48,222,48,'#73888d')
  scheme(g,113,59,.87,me.hp>88?'#c8d3d9':'#ff835b')
  for(let i=0;i<12;i++)rect(g,187,187-i*11,15,7,i<me.hp/frame.hp*12?'#9aefe2':'#384b59')
  text(g,'HP '+Math.ceil(me.hp)+'/'+frame.hp,120,237,30)
  text(g,me.brace?'GUARD':me.hp>88?'NORMAL':'DANGER',120,273,26,me.hp>88?'#9cebcf':'#ff805e')
  }
  if(dirty(nav,[Math.round(me.yaw*180/Math.PI),Math.round(me.vel.length()*3.6),Math.round(me.p.y)].join('/'))){
  g=nav.g;text(g,'HDG',18,44,25,'#8fb0b6','left');text(g,('00'+(Math.round(-me.yaw*180/Math.PI)%360+360)%360).slice(-3)+'°',18,96,46,'#e4f3f4','left')
  text(g,Math.round(Math.hypot(me.vel.x,me.vel.z)*3.6),322,96,50,'#e4f3f4','right');text(g,'km/h',330,96,22,'#8fb0b6','left');text(g,'ALT '+Math.round(me.p.y)+'m',494,44,25,'#86eee7','right')
  }
  if(dirty(left,frame.id+W)){
  g=left.g;text(g,s.gun.title,494,48,38,'#e4f3f4','right');text(g,W===2?'HOLD TO SCOPE':'MANUAL AIM',494,94,26,'#87fff2','right');text(g,'FCS',18,44,25,'#8fb0b6','left')
  }
  if(!sweep)return
  g=radar.g;quota=99;radar.wait=0
  dirty(radar,time)
  let grad=g.createRadialGradient(128,128,2,128,128,128);grad.addColorStop(0,'#294544');grad.addColorStop(1,'#0a161c');g.fillStyle=grad;g.fillRect(0,0,256,256)
  for(let r of [49,89,113])arc(g,128,128,r,'#638684',1.6)
  for(let j=0;j<40;j++){let a=j*TAU/40;line(g,128+Math.cos(a)*109,128+Math.sin(a)*109,128+Math.cos(a)*117,128+Math.sin(a)*117,'#a2b5b0',2)}
  line(g,0,128,256,128,'#628783');line(g,128,0,128,256,'#628783')
  for(let j=0;j<25;j++){let a=time*2.61-j*.027;line(g,128,128,128+Math.cos(a)*112,128+Math.sin(a)*112,'rgba(89,237,181,'+(.3-j*.012)+')',3)}
  for(let e of s.enemies){
    if(e.hp<=0)continue
    let q=e.p.clone().sub(me.p).applyAxisAngle(v(0,1,0),-me.yaw).multiplyScalar(103/s.range).clampLength(0,107)
    arc(g,128+q.x,128+q.z,5,e.dummy?'#ffb74d':'#ff563a',7)
  }
  text(g,'▲',128,136,19,'#c8fff2');text(g,s.range+'m',128,211,19,'#a6d4cf')
 }
 const ray=new T.Raycaster()
 function pick(camera,x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);const hit=ray.intersectObjects(interactive,false)[0]
  // Three raycasts hidden meshes too. A blank cover absorbs a tap without firing.
  if(hit?.object===power.o&&!power.o.visible)return false
  if(hit&&hit.object===rack.o)return 'arm'+frame.slots[Math.min(frame.slots.length-1,Math.floor(hit.uv.x*frame.slots.length))]
  return hit?.object.userData.act}
 // Everything with letters on it. `own` tells whether the pipeline paints them itself, over the picture.
 // The two that hang in front of the sky stay in the picture as well, or its glow would shine through.
 const front=[...meters,...tops].filter(m=>m.screen||m.mat.defines?.G_SRGB)
 const crisp=own=>{dawn?.under(own&&waking);for(const m of front)m.o.visible=!own||m===nav||m===left;return own&&rig.visible?waking&&dawn?[...windows.filter(w=>w.o.visible),...front]:front:null}
 let parlour=null
 // Other paints for the shell, and a colour for the light of the instruments.
 function wear(look){
  shell.traverse(o=>{if(o.isMesh&&o.geometry.userData.src)wearInk(o,NAMES,look)})
  if(look?.rare_&&gfx.on)parlour??=salon(shell);if(parlour)parlour.root.visible=!!look?.rare_
  glass.set(look?.glass||'#ffffff');for(const t of tops)t.mat.color.copy(glass);tinted=true;dawn?.tint(look?.glass);dash?.glass(look?.glass)
 }
 return {rig,display(...a){display(...a);flush();if(parlour?.root.visible)parlour.step(a[0].time||0)},pick,shell,sticks,crisp,front:dawn?[...windows,...front]:front,wear,
  // Letters, and a drawing of the machine as it is painted and armed: made while the curtain is down.
  stale:(key,waking)=>!!dash&&(made!==key||waking&&!dawn.ready),
  prepare(renderer,role,actor,key,waking){if(!dash)return;if(waking)dawn.pages(role,renderer);if(made!==key){made=key;dawn.draft(renderer,actor.root,key);dash.prepare(renderer,role,actor,key,dawn.plan)}}}
}
