// Everything in the cabin that is not an instrument: the floor with its pedals, the seat, and the wall
// behind it. Measured in metres from the pilot's eye. Built once into a handful of meshes.
import {T,TAU,group,mesh,flat,metal,Batch,sheet,clamp,v,seed,ease} from './parts.js'
import {wearInk} from './skins.js'

const F=-1.17 // the floor
const NAMES={steel:0x3a454e,trim:0x5b6a76,black:0x0c131b,rubber:0x18212b,lip:0x8a97a1,dark:0x232d36,primer:0x4b5648,olive:0x4a5040,pad:0x2b323b,copper:0x8f5636,red:0x8f2219,yellow:0xc8971f,cream:0xb9b5a2,lamp:[0xffd7a4,0xffd2a0]}
const steel=0x3a454e,trim=0x5b6a76,black=0x0c131b,rubber=0x18212b,lip=0x8a97a1,dark=0x232d36,primer=0x4b5648,olive=0x4a5040,pad=0x2b323b,copper=0x8f5636,red=0x8f2219,yellow=0xc8971f,cream=0xb9b5a2

// ---- shapes ----
const shapes=new Map();export const keep=(k,f)=>shapes.get(k)||(shapes.set(k,f()),shapes.get(k))
export function solid(faces){
 const p=[],n=[],uv=[],ind=[],a=v(),b=v()
 for(let q of faces){
  let N=a.subVectors(q[1],q[0]).cross(b.subVectors(q[2],q[0])).normalize().clone()
  const mid=q.reduce((s,e)=>s.add(e),v());if(N.dot(mid)<0){q=[...q].reverse();N.negate()}
  const i=p.length/3;for(const e of q){p.push(e.x,e.y,e.z);n.push(N.x,N.y,N.z);uv.push(0,0)}
  ind.push(i,i+1,i+2);if(q[3])ind.push(i,i+2,i+3)
 }
 const g=new T.BufferGeometry();for(const [k,arr,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(arr,s));g.setIndex(ind);return g
}
// A block with its edges taken off, so that every edge catches some light.
export const cut=(w,h,d,b=.006)=>keep('c'+[w,h,d,b],()=>{
 const X=w/2,Y=h/2,Z=d/2,B=Math.min(b,X*.8,Y*.8,Z*.8),S=[-1,1],f=[]
 const px=(x,y,z)=>v(x*X,y*(Y-B),z*(Z-B)),py=(x,y,z)=>v(x*(X-B),y*Y,z*(Z-B)),pz=(x,y,z)=>v(x*(X-B),y*(Y-B),z*Z)
 for(const s of S){
  f.push([px(s,-1,-1),px(s,1,-1),px(s,1,1),px(s,-1,1)],[py(-1,s,-1),py(1,s,-1),py(1,s,1),py(-1,s,1)],[pz(-1,-1,s),pz(1,-1,s),pz(1,1,s),pz(-1,1,s)])
  for(const t of S){
   f.push([px(s,t,-1),px(s,t,1),py(s,t,1),py(s,t,-1)],[px(s,-1,t),px(s,1,t),pz(s,1,t),pz(s,-1,t)],[py(-1,s,t),py(1,s,t),pz(1,s,t),pz(-1,s,t)])
   for(const u of S)f.push([px(s,t,u),py(s,t,u),pz(s,t,u)])
  }
 }
 return solid(f)
})
// Upholstery: a block rounded all round, a little fuller in the middle.
const plump=(w,h,d,r=.03,full=.012)=>keep('p'+[w,h,d,r,full],()=>{
 const g=new T.BoxGeometry(1,1,1,8,8,4),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2]
 for(let i=0;i<p.count;i++){
  const q=[p.getX(i)*2,p.getY(i)*2,p.getZ(i)*2],c=q.map((e,k)=>clamp(e*H[k],-(H[k]-r),H[k]-r)),e=v(...q.map((u,k)=>u*H[k]-c[k]));if(e.lengthSq()<1e-9)e.set(n.getX(i),n.getY(i),n.getZ(i));e.normalize()
  const k=full*(1-q[0]**2)*(1-q[1]**2)*Math.sign(q[2]||0)*Math.abs(q[2])
  p.setXYZ(i,c[0]+e.x*r,c[1]+e.y*r,c[2]+e.z*r+k);n.setXYZ(i,e.x,e.y,e.z)
 }
 return g
})
export const round=(sides=16)=>keep('r'+sides,()=>new T.CylinderGeometry(1,1,1,sides)),hex=round(6)
export const pipe=(points,r,seg=points.length*5,sides=7,rib=0)=>{
 const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>v(...q)),false,'catmullrom',.35),seg,r,sides)
 if(rib){const p=g.attributes.position,n=g.attributes.normal,m=sides+1;for(let i=0;i<p.count;i++){const k=(Math.floor(i/m)%2?1:-1)*rib*r;p.setXYZ(i,p.getX(i)+n.getX(i)*k,p.getY(i)+n.getY(i)*k,p.getZ(i)+n.getZ(i)*k)}}
 return g
}
export const coil=(r,wire,turns,len,seg=9)=>new T.TubeGeometry(new (class extends T.Curve{getPoint(t,o=v()){return o.set(Math.cos(t*TAU*turns)*r,(t-.5)*len,Math.sin(t*TAU*turns)*r)}})(),turns*seg,wire,5)
const bottle=(r,len)=>keep('b'+[r,len],()=>{const q=[[0,-len/2]];for(let i=1;i<=5;i++)q.push([r*Math.sin(i*.314),-len/2+r*.55*(1-Math.cos(i*.314))]);for(let i=5;i>=1;i--)q.push([r*Math.sin(i*.314),len/2-r*.8*(1-Math.cos(i*.314))]);q.push([r*.3,len/2],[r*.3,len/2+r*.32],[0,len/2+r*.32]);return new T.LatheGeometry(q.map(e=>new T.Vector2(...e)),18)})

// ---- placards: one picture with every label, gauge and stripe ----
const TILE={hazard:[0,0,256,32],unit:[256,0,128,128],gauge:[384,0,96,96],eject:[0,32,256,48],exit:[0,80,256,48],o2:[0,128,128,40],fire:[128,128,128,40],power:[0,168,128,40],hyd:[128,168,128,40],nostep:[256,128,128,40],hot:[384,128,128,40],fwd:[256,168,128,40],rev:[384,168,128,40],fuses:[0,208,256,128],comm:[256,208,128,32],gyro:[384,208,128,32],rec:[256,240,128,32],wire:[384,240,128,32],kit:[256,272,128,32],oxy:[384,272,128,32],fan:[0,336,128,128],keys:[128,336,256,64],side:[128,400,256,64],pin:[384,304,128,32]}
function placards(){
 const {g,map}=sheet(512,512),rnd=seed(91),T_=(s,x,y,z,c,a='center')=>{g.fillStyle=c;g.font=`bold ${z}px sans-serif`;g.textAlign=a;g.fillText(s,x,y)}
 const plate=(k,bg,edge)=>{const [x,y,w,h]=TILE[k];g.fillStyle=bg;g.fillRect(x,y,w,h);if(edge){g.strokeStyle=edge;g.lineWidth=2;g.strokeRect(x+3,y+3,w-6,h-6)}return [x+w/2,y+h/2,x,y,w,h]}
 g.fillStyle='#1b232a';g.fillRect(0,0,512,512)
 {const [,,x,y,w,h]=plate('hazard','#c79a1e');g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#14171a';for(let i=-2;i<10;i++){g.beginPath();g.moveTo(x+i*32,y+h);g.lineTo(x+i*32+16,y+h);g.lineTo(x+i*32+48,y);g.lineTo(x+i*32+32,y);g.fill()}g.restore()}
 {const [x,y]=plate('unit','#222c34','#7d8890');T_('07',x,y+20,64,'#c9cdc8');T_('第07機動隊',x,y+46,17,'#c9cdc8');T_('07TH MOBILE UNIT',x,y-42,11,'#a5aeb2')}
 {const [x,y]=plate('gauge','#0b0f13');g.strokeStyle='#cfd4d0';g.lineWidth=2;for(let i=0;i<=20;i++){const a=2.35+i*.236,r=i%5?37:32;g.beginPath();g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a)*42,y+Math.sin(a)*42);g.stroke()}g.strokeStyle='#c23a22';g.lineWidth=4;g.beginPath();g.arc(x,y,40,6.4,7.06);g.stroke();g.strokeStyle='#e8e4d4';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+22,y-24);g.stroke();T_('MPa',x,y+28,11,'#aab2b4')}
 for(const [k,s,bg,c,z] of [['eject','射出座席　安全ピン確認','#c79a1e','#15181b',20],['exit','非常脱出　レバーを引く','#8f2219','#ece6d6',20],['o2','酸素 O₂','#3d5a40','#e6e4d6',21],['fire','消火器','#8f2219','#ece6d6',22],['power','主電源 28V','#c79a1e','#15181b',19],['hyd','作動油 21MPa','#1f2830','#d0d4d0',17],['nostep','踏むな','#8f2219','#ece6d6',21],['hot','高温注意','#c79a1e','#15181b',20],['fwd','前進・加速','#1f2830','#d6dad4',19],['rev','後退・制動','#1f2830','#d6dad4',19],['comm','通信機 RT-7','#1f2830','#d0d4d0',16],['gyro','姿勢制御','#1f2830','#d0d4d0',16],['rec','飛行記録','#b0572a','#efe8d8',16],['wire','昇降ワイヤー','#c79a1e','#15181b',16],['kit','救命具','#c9c5b2','#8f2219',18],['oxy','呼吸用','#1f2830','#d0d4d0',16],['pin','引抜禁止','#8f2219','#ece6d6',16]]){const [x,y]=plate(k,bg,c+'90');T_(s,x,y+z*.36,z,c)}
 {const [,,x,y,w,h]=plate('fuses','#161d24','#59666f');['右腕 駆動','左腕 駆動','脚部 駆動','推進 点火','照準 映像'].forEach((s,i)=>{T_(s,x+8,y+20+i*24,11,'#c4cac8','left');g.strokeStyle='#5d6a72';g.lineWidth=1;g.strokeRect(x+68,y+7+i*24,w-78,17)})}
 {const [x,y]=plate('fan','#0a0e12');g.strokeStyle='#46525b';g.lineWidth=5;for(const r of [16,30,44,57]){g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()}for(let i=0;i<6;i++){g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(i*TAU/6)*58,y+Math.sin(i*TAU/6)*58);g.stroke()}}
 for(const [k,row] of [['keys',['室内灯','送風','暖房','防曇','脚灯','非常灯']],['side',['燃料 主','燃料 副','油圧 A','油圧 B','発電','接地']]]){const [,,x,y,w,h]=plate(k,'#161d24','#59666f');row.forEach((s,i)=>{T_(s,x+24+i*41.5,y+15,10,'#c4cac8');T_('切',x+24+i*41.5,y+h-6,9,'#8b979c')})}
 // Years of boots and gloves.
 for(let i=0;i<900;i++){g.fillStyle=rnd()<.6?'#0b0f1330':'#9aa3a522';g.fillRect(rnd()*512,rnd()*512,rnd()*9+1,rnd()*1.6+.4)}
 map.generateMipmaps=true;map.anisotropy=4;return map
}
function tread(){
 const {g,map}=sheet(128,128,true),rnd=seed(12);g.fillStyle='#2a333b';g.fillRect(0,0,128,128)
 for(let i=0;i<500;i++){g.fillStyle=rnd()<.5?'#1a212750':'#4a555e30';g.fillRect(rnd()*128,rnd()*128,rnd()*5+1,rnd()*3+1)}
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(const [dx,dy] of [[0,0],[128,0],[-128,0],[0,128],[0,-128]]){
  g.save();g.translate(16+i*32+dx,16+j*32+dy);g.rotate((i+j)%2?.785:-.785)
  for(const [ox,oy,c] of [[1.6,1.8,'#0d1216'],[-.9,-1,'#7d8a93'],[0,0,'#4b5761']]){g.fillStyle=c;g.beginPath();g.ellipse(ox,oy,11.5,3.2,0,0,TAU);g.fill()}
  g.restore()
 }
 map.anisotropy=4;return map
}

export function crewStation(rig){
 const root=group(rig),aft=group(root),named=()=>Object.assign(new Batch(),{names:[]}),fore=named(),rear=named(),S=[-1,1];let b=fore
 const add=(g,c,x,y,z,rx=0,ry=0,rz=0,key='steel')=>b.add(g,c,x,y,z,1,1,1,rx,ry,rz,key)
 const slab=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,e=.006)=>add(cut(w,h,d,e),c,x,y,z,rx,ry,rz)
 const soft=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,r=.03,full=.012)=>add(plump(w,h,d,r,full),c,x,y,z,rx,ry,rz,'soft')
 // round bar along y, x or z
 const bar=(c,x,y,z,r,len,way='y',sides=14)=>b.add(round(sides),c,x,y,z,r,len,r,way==='z'?Math.PI/2:0,0,way==='x'?Math.PI/2:0)
 const bolt=(x,y,z,r=.009,way='z',c=lip)=>b.add(hex,c,x,y,z,r,.012,r,way==='z'?Math.PI/2:0,0,way==='x'?Math.PI/2:0)
 const line=(c,r,...pts)=>add(pipe(pts,r),c,0,0,0)
 const hose=(c,r,...pts)=>add(pipe(pts,r,pts.length*14,9,.16),c,0,0,0)
 const lamp=(c,x,y,z,w,h,d)=>b.box(c,x,y,z,w,h,d,0,0,0,'light')
 const mark=(k,x,y,z,w,h,rx=0,ry=0,rz=0,sheet_='mark')=>{
  const [X,Y,W,H]=TILE[k].map(e=>e/512),g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,X+u.getX(i)*W,1-Y-H+u.getY(i)*H)
  add(g,0xffffff,x,y,z,rx,ry,rz,sheet_)
 }
 const walk=(x,z,w,d)=>{ // a floor panel: chequer plate, screwed down at its corners
  slab(dark,x,F+.006,z,w,.014,d);const g=new T.PlaneGeometry(w-.02,d-.02),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*(w-.02)/.2,u.getY(i)*(d-.02)/.2);add(g,0xffffff,x,F+.0145,z,-Math.PI/2,0,0,'tread')
  for(const i of S)for(const j of S)bolt(x+i*(w/2-.025),F+.016,z+j*(d/2-.025),.008,'y')
 }

 // ---- floor ----
 slab(0x12181e,0,-1.218,-.2,2.94,.097,2.6)
 for(const s of S){
  walk(s*.80,.42,.62,.52);walk(s*.80,.85,.62,.3);walk(s*1.24,.72,.24,.55);walk(s*.825,-.78,.27,.46)
  slab(steel,s*.462,F+.03,-.16,.026,.06,.84);slab(trim,s*.462,F+.063,-.16,.036,.008,.84)
  for(let i=0;i<5;i++)bolt(s*.476,F+.03,-.5+i*.17,.008,'x')
  // an open grating over the bilge
  for(let i=0;i<9;i++)slab(steel,s*(.985+i*.032),F+.014,-.7,.008,.028,.5,0,0,0,.002)
  for(let i=0;i<4;i++)slab(steel,s*1.113,F+.012,-.94+i*.16,.29,.02,.01,0,0,0,.002)
 }
 // ---- pedal bay ----
 slab(dark,0,F+.012,-.68,.88,.024,.76)
 slab(rubber,0,F+.03,-.485,.80,.014,.17);for(let i=0;i<6;i++)slab(black,0,F+.039,-.55+i*.025,.78,.006,.011,0,0,0,.002)
 // the wall in front of the feet, with a lamp under its lip
 slab(steel,0,-1.02,-1.175,.92,.30,.03);for(let i=0;i<7;i++)slab(trim,-.39+i*.13,-1.02,-1.156,.018,.28,.014)
 slab(trim,0,-.905,-1.12,.90,.03,.09);slab(black,0,-.925,-1.10,.36,.02,.05);lamp(0xffd7a4,0,-.937,-1.10,.31,.008,.03)
 // torque shaft, bearings, levers, master cylinders and their reservoirs
 bar(lip,0,F+.10,-1.105,.017,.86,'x');for(const x of [-.40,-.055,.055,.40]){slab(trim,x,F+.075,-1.105,.035,.11,.075);bolt(x,F+.135,-1.105,.011,'y')}
 for(const s of S){
  slab(steel,s*.165,F+.10,-1.105,.05,.075,.075);bar(trim,s*.165,F+.092,-1.035,.031,.11,'z');bar(black,s*.165,F+.092,-.985,.034,.02,'z');bar(lip,s*.165,F+.092,-1.075,.034,.018,'z')
  bar(cream,s*.30,F+.225,-1.125,.033,.10);bar(0xa8762c,s*.30,F+.205,-1.125,.0338,.045);bar(black,s*.30,F+.285,-1.125,.036,.022);bar(trim,s*.30,F+.165,-1.125,.036,.016)
  line(copper,.006,[s*.30,F+.16,-1.125],[s*.297,F+.09,-1.09],[s*.25,F+.065,-1.05],[s*.19,F+.08,-1.045])
  line(copper,.006,[s*.19,F+.075,-.9],[s*.29,F+.05,-.86],[s*.40,F+.05,-.8],[s*.425,F+.05,-.55],[s*.425,F+.05,.1],[s*.44,F+.05,.9])
  line(black,.011,[s*.36,-.92,-1.08],[s*.385,-1.03,-1.05],[s*.41,F+.06,-.95],[s*.40,F+.04,-.5],[s*.405,F+.04,.2])
  slab(steel,s*.165,F+.022,-.585,.21,.03,.06);bar(lip,s*.165,F+.035,-.60,.011,.205,'x')
  mark(s>0?'fwd':'rev',s*.165,-.985,-1.147,.15,.047)
  slab(trim,s*.285,F+.06,-.80,.014,.075,.34,0,0,0,.003);slab(trim,s*.285,F+.10,-.80,.024,.008,.34,0,0,0,.003)
 }
 // the tunnel between the feet that takes the lines aft
 slab(steel,0,F+.055,-.74,.105,.09,.56);slab(trim,0,F+.104,-.74,.09,.01,.5);for(let i=0;i<4;i++)for(const s of S)bolt(s*.033,F+.112,-.95+i*.14,.006,'y')
 mark('hyd',0,F+.1105,-.74,.078,.024,-Math.PI/2);bar(red,0,F+.13,-.53,.022,.014);bar(lip,0,F+.12,-.53,.008,.03)

 // ---- on the floor at either side ----
 slab(primer,-.80,F+.135,-.24,.30,.23,.46,0,0,0,.012);slab(steel,-.80,F+.255,-.24,.312,.022,.472)
 for(const z of [-.40,-.08]){slab(lip,-.648,F+.215,z,.012,.06,.035,0,0,0,.003);slab(black,-.80,F+.27,z,.26,.008,.03,0,0,0,.002)}
 line(black,.009,[-.88,F+.265,-.24],[-.86,F+.31,-.24],[-.74,F+.31,-.24],[-.72,F+.265,-.24])
 mark('power',-.648,F+.13,-.24,.15,.047,0,Math.PI/2);mark('power',-.80,F+.2675,-.32,.13,.04,-Math.PI/2)
 for(let i=0;i<3;i++)line([black,0x5d1e17,black][i],.014,[-.74-i*.05,F+.22,-.46],[-.74-i*.05,F+.20,-.56],[-.76-i*.05,F+.05,-.64],[-.80-i*.05,F+.035,-.85],[-.86-i*.04,F+.10,-1.1])
 for(let i=0;i<2;i++)line(black,.013,[-.75-i*.09,F+.2,-.02],[-.75-i*.09,F+.12,.06],[-.72-i*.08,F+.035,.18],[-.70-i*.06,F+.035,.7],[-.72-i*.06,F+.12,1.0])
 b.add(bottle(.074,.42),red,.80,F+.105,-.24,1,1,1,-Math.PI/2);for(const z of [-.33,-.13]){b.add(keep('ring',()=>new T.TorusGeometry(.078,.007,5,20)),lip,.80,F+.105,z,1,1,1);slab(steel,.80,F+.028,z,.17,.03,.034);slab(lip,.80,F+.188,z,.03,.018,.026)}
 slab(black,.80,F+.13,-.505,.022,.05,.10);bar(lip,.80,F+.105,-.49,.013,.05,'z');line(black,.010,[.80,F+.12,-.51],[.86,F+.10,-.53],[.89,F+.055,-.42],[.885,F+.05,-.12]);mark('fire',.80,F+.1795,-.23,.05,.12,-Math.PI/2,0,Math.PI/2)

 // ---- side consoles, below the screens ----
 for(const s of S){
  slab(steel,s*1.245,-.90,-.02,.45,.24,.92,0,0,0,.012);slab(trim,s*1.245,-.775,-.02,.46,.016,.93);slab(black,s*1.225,-.766,-.02,.36,.012,.84)
  for(const z of [-.36,.33])slab(dark,s*1.22,-1.09,z,.34,.17,.05)
  for(let i=0;i<6;i++)slab(black,s*1.0185,-.90,-.38+i*.05,.006,.13,.018,0,0,0,.002)
  mark(s<0?'keys':'side',s*1.20,-.759,-.24,.34,.085,-Math.PI/2,0,s*Math.PI/2)
  for(let i=0;i<6;i++){const z=-.383+i*.0555;bar(lip,s*1.20,-.756,z,.011,.012,'y',8);b.add(round(8),i%3===2?red:cream,s*1.20,-.738,z,.0045,.04,.0045,i%2?.35:-.35)}
  for(const [x,z,c] of [[1.10,-.02,black],[1.10,.07,black],[1.30,-.02,trim]]){bar(c,s*x,-.747,z,.023,.028,'y',12);slab(cream,s*x,-.731,z-.008,.005,.004,.026,0,0,0,.001)}
  slab(yellow,s*1.31,-.75,.09,.07,.022,.09);slab(red,s*1.31,-.735,.085,.045,.026,.06,-.18);mark('hazard',s*1.225,-.759,.18,.3,.026,-Math.PI/2)
  for(let i=0;i<4;i++)slab(i===1?0x9c3a1e:trim,s*(1.09+i*.055),-.752,.25,.036,.016,.03,0,0,0,.003)
  for(const [z,c] of [[-.02,0x7dffce],[.03,0xffb04a]])lamp(c,s*1.375,-.756,z,.012,.008,.012)
  slab(black,s*1.225,-.75,.335,.34,.02,.07);for(let i=0;i<8;i++)slab(trim,s*(1.08+i*.041),-.739,.335,.012,.006,.055,0,0,0,.002)
  // trunks along the side wall
  for(let i=0;i<3;i++)line([black,copper,trim][i],[.017,.009,.013][i],[s*1.445,-1.07-i*.035,-.62],[s*1.45,-1.07-i*.035,-.1],[s*1.45,-1.07-i*.035,.5],[s*1.43,-1.05-i*.035,.98])
  for(const z of [-.5,.55])slab(steel,s*1.45,-1.10,z,.05,.13,.03)
 }

 // ---- the seat and what is behind it, a set of its own: nobody who looks ahead has to draw it ----
 b=rear
 slab(steel,0,-.885,-.09,.56,.05,.62,0,0,0,.012);slab(dark,0,-.96,-.10,.44,.12,.46,0,0,0,.02);slab(trim,0,-.885,-.405,.53,.062,.02)
 for(const s of S){
  // rails on the floor, struts, side plates with lightening holes
  slab(trim,s*.20,F+.03,.0,.05,.055,.86);slab(lip,s*.20,F+.062,.0,.028,.012,.86);slab(steel,s*.20,F+.10,-.22,.075,.07,.10);slab(steel,s*.20,F+.10,.16,.075,.07,.10);slab(dark,s*.20,-1.03,-.03,.05,.12,.42)
  slab(steel,s*.293,-.815,-.09,.02,.17,.60,0,0,0,.004);slab(trim,s*.293,-.727,-.09,.03,.014,.60);for(const z of [-.29,-.13,.03]){bar(black,s*.3035,-.82,z,.045,.004,'x',18);b.add(keep('eye',()=>new T.TorusGeometry(.046,.005,5,18)),trim,s*.304,-.82,z,1,1,1,0,Math.PI/2)}
  // coil springs that carry the seat
  bar(lip,s*.36,-.98,.30,.016,.38);add(coil(.036,.0075,7,.24),0x9d8433,s*.36,-1.0,.30);bar(steel,s*.36,-1.13,.30,.043,.05);bar(steel,s*.36,-.865,.30,.043,.05);slab(steel,s*.31,-.86,.28,.14,.05,.09)
  // arm rests under the sticks
  slab(dark,s*.372,-.605,-.333,.142,.226,.584,-.19,0,0,.014);soft(pad,s*.372,-.487,-.30,.125,.045,.40,-.19,0,0,.018,0)
  slab(black,s*.356,-.482,-.562,.123,.036,.119);slab(trim,s*.372,-.72,-.31,.03,.14,.40,-.19);bar(lip,s*.445,-.60,-.10,.026,.012,'x');bar(black,s*.45,-.60,-.10,.012,.02,'x',6)
  for(let i=0;i<3;i++)slab(i?trim:0x9c3a1e,s*(.335+i*.036),-.449,-.47,.022,.014,.026,-.19,0,0,.003)
  hose(black,.016,[s*.40,-.66,-.55],[s*.415,-.80,-.52],[s*.43,-.96,-.44],[s*.44,F+.05,-.38])
  // back frame, side wings, bolsters
  slab(steel,s*.275,-.33,.235,.022,.86,.17,-.05,0,0,.006);slab(trim,s*.275,-.33,.147,.032,.86,.014,-.05)
  for(let i=0;i<4;i++)bar(black,s*.2865,-.60+i*.19,.248-.01*i,.032,.004,'x',16)
  soft(pad,s*.232,-.34,.172,.055,.62,.11,-.05,s*.2,0,.026,.004)
  // head rest ears
  soft(pad,s*.196,.065,.215,.045,.21,.11,0,s*.16,0,.02,.004);slab(steel,s*.222,.065,.25,.014,.25,.14,0,s*.16)
  // main rails up the wall
  slab(steel,s*.20,-.185,.40,.045,1.95,.05);slab(trim,s*.20,-.185,.372,.062,1.95,.012);for(let i=0;i<13;i++)slab(black,s*.20,-1.05+i*.145,.3645,.02,.05,.004,0,0,0,.001)
  for(const y of [-.70,-.05]){slab(dark,s*.20,y,.345,.10,.13,.05);for(const j of S)for(const i of S)bolt(s*.20+i*.034,y+j*.045,.318,.008)}
  // straps, let down over the back
  soft(0x5b5a48,s*.095,-.33,.142,.045,.56,.012,-.05,0,s*.05,.005,0);slab(lip,s*.108,-.52,.133,.06,.045,.012,-.05,0,0,.004)
 }
 for(const s of S)soft(pad,s*.118,-.832,-.09,.215,.07,.56,0,0,0,.03,0);soft(pad,0,-.826,-.385,.45,.075,.075,0,0,0,.034,0)
 slab(dark,0,-.30,.292,.54,1.02,.045,-.05,0,0,.01)
 for(let i=0;i<5;i++)soft(i%2?0x2f3740:pad,0,-.665+i*.122,[.232,.212,.196,.192,.192][i],.385,.114,.075,-.05,0,0,.026,.006)
 slab(steel,0,.06,.305,.44,.34,.075,0,0,0,.02);soft(pad,0,.075,.228,.30,.21,.085,0,0,0,.034,.008);soft(pad,0,-.075,.226,.26,.075,.07,0,0,0,.03,0);slab(dark,0,.215,.27,.40,.03,.13)
 // firing handles: two striped loops above the head, one at the front of the pan
 for(const [x,y,z,rx] of [[-.075,.235,.215,0],[.075,.235,.215,0],[0,-.80,-.425,0]]){
  const loop=keep('loop',()=>new T.TorusGeometry(.036,.0085,6,16));b.add(loop,yellow,x,y,z,1,1.05,1,rx);for(const a of [.4,1.57,2.74,4.0,5.4])slab(black,x+Math.cos(a)*.036,y+Math.sin(a)*.038,z,.02,.013,.0185,0,0,a+1.57,.001)
 }
 mark('eject',0,.262,.262,.19,.036);slab(black,0,.262,.268,.20,.044,.01);mark('pin',0,-.885,-.4155,.12,.03,0,Math.PI)
 // the tube that throws it out, between the rails
 bar(trim,0,-.25,.41,.05,1.5);for(const y of [-.86,-.42,.02,.42])bar(steel,0,y,.41,.058,.03);bar(lip,0,.52,.41,.03,.10);slab(steel,0,-1.05,.42,.16,.2,.12)
 line(copper,.006,[.05,-.86,.44],[.12,-.8,.5],[.14,-.5,.52],[.13,.1,.52],[.10,.5,.48],[.03,.55,.42])
 hose(0x20282f,.021,[-.17,-.02,.33],[-.30,-.03,.36],[-.37,-.15,.45],[-.42,-.30,.62],[-.52,-.41,.80],[-.60,-.47,.90])

 for(const s of S){line(yellow,.011,[s*1.45,-.30,.74],[s*1.405,-.30,.74],[s*1.405,-.24,.74],[s*1.405,.24,.74],[s*1.405,.30,.74],[s*1.45,.30,.74]);for(const y of [-.30,.30])bar(steel,s*1.452,y,.74,.026,.014,'x');slab(steel,s*1.452,-.62,.80,.014,.28,.24);mark(s<0?'nostep':'hot',s*1.443,-.58,.80,.17,.053,0,-s*Math.PI/2);for(const y of [-.74,-.50])for(const z of [.70,.90])bolt(s*1.444,y,z,.008,'x')}
 // ---- the wall behind ----
 slab(steel,0,-.185,1.075,3.0,1.98,.05);slab(dark,0,-.185,1.046,2.9,1.94,.01)
 for(const x of [-1.445,-1.0,-.485,.485,1.0,1.445]){slab(steel,x,-.185,1.01,.05,1.96,.08,0,0,0,.008);slab(trim,x,-.185,.968,.066,1.96,.008);for(let i=0;i<10;i++)bolt(x,-1.06+i*.195,.961,.0085)}
 for(const y of [-.50,.14,.60])for(const s of S){slab(steel,s*.965,y,1.012,.93,.045,.07,0,0,0,.008);slab(trim,s*.965,y,.975,.93,.055,.008)}
 for(const y of [-.50,.14,.60])slab(steel,0,y,1.02,.94,.05,.05)
 // padding in the bays nobody needs to reach
 for(const s of S){soft(olive,s*.742,.37,1.012,.43,.37,.055,0,0,0,.026,.01);soft(olive,s*1.222,.37,1.012,.36,.37,.055,0,0,0,.026,.01);soft(olive,s*.742,.70,1.012,.43,.13,.05,0,0,0,.024,.006);soft(olive,s*1.222,.70,1.012,.36,.13,.05,0,0,0,.024,.006)
  for(const [x,w] of [[.742,.43],[1.222,.36]])for(let i=0;i<3;i++)for(let j=0;j<3;j++)bar(lip,s*(x+(i-1)*w*.34),.37+(j-1)*.125,.978-.007*(i===1&&j===1),.008,.012,'z',8)}
 for(const y of [-.18,.37]){soft(olive,0,y,1.02,.86,y<0?.55:.37,.045,0,0,0,.022,.006)}
 // unit plate, way out
 slab(black,.31,.37,.985,.25,.25,.01);mark('unit',.31,.37,.9785,.235,.235,0,Math.PI)
 slab(dark,-.30,.40,.975,.30,.17,.045);mark('hazard',-.30,.468,.9515,.28,.03,0,Math.PI);mark('exit',-.30,.345,.9515,.27,.05,0,Math.PI);bar(red,-.30,.405,.925,.013,.20,'x');for(const i of S)bar(lip,-.30+i*.085,.405,.945,.009,.05,'z')
 // breathing gas: two bottles, regulator, gauge
 for(const x of [-.635,-.845]){b.add(bottle(.083,.50),0x4f6248,x,-.835,.875,1,1,1);b.add(round(18),cream,x,-.70,.875,.0838,.045,.0838);for(const y of [-1.0,-.80]){b.add(keep('band',()=>new T.TorusGeometry(.087,.008,5,22)),trim,x,y,.875,1,1,1,Math.PI/2);slab(steel,x,y,.98,.08,.03,.05)}
  bar(lip,x,-.535,.875,.017,.05);bar(red,x,-.505,.875,.032,.016,'y',10);line(copper,.0065,[x,-.535,.875],[x+.03,-.52,.91],[x+.05,-.46,.945],[-.74,-.44,.95]);slab(dark,x,-1.13,.875,.17,.06,.17)}
 mark('o2',-.635,-.86,.7905,.10,.034,0,Math.PI);mark('oxy',-.845,-.86,.7905,.10,.026,0,Math.PI)
 slab(steel,-.72,-.44,.945,.26,.06,.05);bar(trim,-.82,-.44,.905,.036,.04,'z',18);mark('gauge',-.82,-.44,.8835,.058,.058,0,Math.PI);bar(black,-.66,-.44,.91,.018,.04,'z',10)
 // breakers
 slab(dark,-.742,-.175,.985,.45,.50,.06,0,0,0,.01);slab(trim,-.742,.082,.955,.45,.012,.012);mark('fuses',-.742,-.055,.9535,.42,.21,0,Math.PI)
 for(let j=0;j<5;j++)for(let i=0;i<7;i++){const x=-.667-i*.0415,y=.0246-j*.0394;b.add(hex,(i*3+j*5)%11===4?red:0x8f9896,x,y,.943,.0085,.026,.0085,Math.PI/2)}
 for(let i=0;i<3;i++){slab(yellow,-.622-i*.12,-.275,.95,.07,.10,.012,0,0,0,.003);slab(red,-.622-i*.12,-.27,.935,.046,.066,.024,.12,0,0,.004);bar(trim,-.622-i*.12,-.215,.948,.007,.012,'z',8)}mark('hazard',-.742,-.375,.9535,.40,.04,0,Math.PI)
 // plugs and their loom
 slab(steel,-1.222,-.20,.985,.33,.42,.07,0,0,0,.012)
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-1.12-i*.10,y=-.09-j*.17;bar(trim,x,y,.94,.032,.025,'z',12);bar(black,x,y,.92,.025,.04,'z',12);line(i===1&&j?0x5d1e17:black,.011,[x,y,.905],[x,y-.02,.87],[x+.01,y+.10,.86],[-1.20-i*.02,.12+j*.02,.90],[-1.22-i*.025,.45,.935],[-1.22-i*.025,.78,.93])}
 for(const y of [.14,.60])slab(trim,-1.245,y,.915,.12,.022,.05)
 // hydraulics low in the corner
 b.add(keep('ball',()=>new T.SphereGeometry(1,18,12)),0x3c4850,-1.222,-.75,.875,.115,.135,.115);b.add(keep('belt',()=>new T.TorusGeometry(.117,.007,5,24)),lip,-1.222,-.75,.875,1,1,1,Math.PI/2);slab(steel,-1.222,-.98,.89,.30,.11,.17);bar(trim,-1.222,-.90,.875,.03,.08)
 b.add(keep('wheel',()=>new T.TorusGeometry(.05,.008,6,18)),red,-1.13,-.98,.765,1,1,1);slab(red,-1.13,-.98,.765,.09,.009,.009);slab(red,-1.13,-.98,.765,.009,.09,.009);bar(lip,-1.13,-.98,.785,.009,.05,'z',8);mark('hyd',-1.27,-.98,.803,.12,.036,0,Math.PI)
 for(let i=0;i<3;i++)line(copper,.007,[-1.33+i*.05,-.93,.86],[-1.36+i*.04,-.80,.90],[-1.38+i*.03,-.55,.945],[-1.37+i*.03,-.44,.945])
 // starboard: three sets of electronics in a rack
 for(let i=0;i<3;i++){const y=.025-i*.165,x=.742
  slab(i===1?0x2c363e:0x313c37,x,y,.945,.43,.148,.13,0,0,0,.008);slab(trim,x,y-.079,.94,.45,.008,.14);mark(['comm','gyro','rec'][i],x+.10,y+.04,.8785,.15,.034,0,Math.PI)
  for(const s of S){line(lip,.0065,[x+s*.195,y-.045,.88],[x+s*.195,y-.04,.845],[x+s*.195,y+.04,.845],[x+s*.195,y+.045,.88]);bar(lip,x+s*.165,y-.05,.876,.012,.014,'z',10)}
  for(let k=0;k<7;k++)slab(black,x-.14+k*.02,y+.035,.879,.008,.05,.004,0,0,0,.001);for(let k=0;k<3;k++)bar(k===i?trim:black,x+.06-k*.055,y-.03,.872,[.017,.013,.013][k],.022,'z',12)
  lamp([0x7dffce,0x7dffce,0xffb04a][i],x+.115,y-.03,.8785,.010,.010,.006);lamp(0x55c79c,x+.135,y-.03,.8785,.010,.010,.006)
 }
 line(black,.012,[.93,.0,.96],[.955,-.08,.93],[.955,-.35,.93],[.93,-.46,.95])
 // survival pack, strapped in
 soft(0x565845,.742,-.835,.915,.40,.52,.20,0,0,0,.055,.02);soft(0x4a4d3c,.742,-.90,.80,.30,.24,.05,0,0,0,.024,.006);for(const s of S){soft(0x7b7156,.742+s*.115,-.835,.905,.034,.535,.225,0,0,0,.006,0);slab(lip,.742+s*.115,-.70,.783,.05,.032,.012,0,0,0,.004)}slab(steel,.742,-1.13,.90,.44,.06,.22);mark('kit',.742,-.73,.7855,.13,.036,.02,Math.PI)
 // the winch of the boarding wire
 slab(steel,1.222,-1.09,.88,.34,.12,.20);for(const s of S)slab(steel,1.222+s*.14,-.88,.88,.022,.34,.20,0,0,0,.004);add(pipe([[1.10,-.86,.88],[1.222,-.86,.88],[1.345,-.86,.88]],.082,44,16,.045),0x59626a,0,0,0);for(const s of S)bar(trim,1.222+s*.122,-.86,.88,.115,.012,'x',22)
 bar(dark,1.222,-1.0,.80,.045,.20,'x');slab(yellow,1.222,-1.075,.778,.20,.05,.006,0,0,0,.002);mark('wire',1.222,-1.075,.774,.19,.046,0,Math.PI);line(lip,.0045,[1.222,-.78,.90],[1.20,-.70,.90],[1.05,-.60,.945],[1.025,-.52,.955],[1.02,.2,.95],[1.03,.78,.93])
 // clamps for the carbine
 slab(steel,1.188,.14,.945,.11,.060,.022,0,0,0,.005);for(const s of S){slab(black,1.188+s*.0225,.14,.905,.022,.046,.075,0,0,0,.004);slab(trim,1.188+s*.0365,.14,.915,.006,.030,.045);bolt(1.188+s*.044,.14,.931)}bar(yellow,1.140,.14,.905,.011,.06)
 slab(steel,1.205,-.522,.930,.20,.018,.115);slab(rubber,1.205,-.509,.905,.16,.014,.075);for(const s of S)slab(black,1.205+s*.080,-.494,.905,.014,.040,.070,0,0,0,.003);slab(black,1.205,-.494,.862,.13,.030,.012,0,0,0,.003);slab(steel,1.205,-.555,.950,.13,.060,.05)
 slab(rubber,0,.875,.90,3.06,.10,.34);for(const z of [.80,.94])slab(black,0,.822,z,2.92,.03,.05);for(const s of S)slab(dark,s*.72,.818,.87,1.2,.02,.07);
 slab(steel,0,.805,1.02,3.02,.11,.135,0,0,0,.01);for(let i=0;i<13;i++)bolt(-1.38+i*.23,.79,.949,.0085)
 // air: a fan in the padding, a duct under the ceiling
 bar(trim,.742,.37,.965,.125,.035,'z',28);mark('fan',.742,.37,.9465,.20,.20,0,Math.PI);for(let i=0;i<8;i++)bolt(.742+Math.cos(i*TAU/8)*.113,.37+Math.sin(i*TAU/8)*.113,.945,.006)
 add(pipe([[-1.44,.715,.86],[-.7,.72,.87],[0,.72,.87],[.7,.72,.87],[1.44,.715,.86]],.052,120,12,.07),0x6d7468,0,0,0);for(const x of [-1.0,-.485,.485,1.0])slab(steel,x,.735,.90,.035,.13,.14,0,0,0,.004);hose(0x6d7468,.042,[.742,.48,.95],[.742,.55,.92],[.742,.64,.88],[.742,.70,.87])
 for(const s of S)for(let i=0;i<4;i++)line([black,0x5d1e17,black,trim][i],.010,[s*(1.30+i*.026),.735,-.5],[s*(1.30+i*.026),.735,.2],[s*(1.30+i*.026),.725,.7],[s*(1.34+i*.02),.62,.955])
 for(const s of S)for(const z of [-.4,.1,.6])slab(steel,s*1.34,.742,z,.14,.034,.03)
 // two caged lamps
 for(const s of S){slab(black,s*.36,.655,.965,.16,.075,.05);lamp(0xffd2a0,s*.36,.655,.936,.115,.032,.02);for(let i=0;i<4;i++)slab(lip,s*.36-.045+i*.03,.655,.921,.005,.07,.008,0,0,0,.001)}

 // ---- light that is painted on: the lamps reach what is near them ----
 const LAMPS=[[v(0,-.945,-1.05),.32,2.8,[1.18,1,.76]],[v(-.36,.62,.86),.36,2.0,[1.15,1,.80]],[v(.36,.62,.86),.36,2.0,[1.15,1,.80]],[v(0,-.70,-.45),.55,.55,[.9,1,1.12]]],d=v()
 for(const q of [fore,rear])for(const [k,{p,n,c}] of q.bins)if(k!=='light')for(let i=0;i<p.length;i+=3){
  let r=1.05,g=1.05,l=1.05
  for(const [at,near,much,tone] of LAMPS){d.set(at.x-p[i],at.y-p[i+1],at.z-p[i+2]);const q=d.length()||1,f=much/(1+(q/near)**2)*(.3+.7*Math.max(0,(d.x*n[i]+d.y*n[i+1]+d.z*n[i+2])/q));r+=f*tone[0];g+=f*tone[1];l+=f*tone[2]}
  const low=clamp(.62+(p[i+1]-F)*1.6,.62,1);c[i]=Math.min(.9,c[i]*r*low);c[i+1]=Math.min(.9,c[i+1]*g*low);c[i+2]=Math.min(.9,c[i+2]*l*low)
 }
 const cabin={G_CABIN:'.0'},paint=map=>metal(0xffffff,{map,vertexColors:true,specular:0x101418,shininess:18,pbr:{nrm:null,rough:.66,metal:.12,env:1.15,defines:cabin}})
 const hull=metal(0xffffff,{vertexColors:true,specular:0x11141a,shininess:21,pbr:{nrm:'steel',space:'object',scale:1.6,metal:.35,bump:.5,env:1.25,defines:cabin}})
 const cloth=metal(0xffffff,{vertexColors:true,specular:0x0a0c0e,shininess:9,pbr:{nrm:'cloth',space:'object',scale:3.4,metal:0,bump:.9,env:1.2,defines:cabin}})
 const skins={steel:hull,soft:cloth,mark:paint(placards()),tread:paint(tread())};fore.finish(root,skins);rear.finish(aft,skins)

 // ---- pedals ----
 // Each is hinged at the heel and pushes a rod with a spring into its cylinder.
 const plate=named(),pl=(c,x,y,z,w,h,d2,rx=0)=>plate.add(cut(w,h,d2,.004),c,x,y,z,1,1,1,rx)
 pl(steel,0,0,-.17,.168,.016,.325);pl(trim,0,-.016,-.17,.05,.022,.30);for(const s of S){pl(trim,s*.0805,.014,-.19,.008,.034,.25);pl(trim,s*.055,-.004,-.0,.02,.034,.04)}
 pl(trim,0,.024,-.3265,.168,.052,.012);pl(black,0,.0095,-.165,.142,.005,.29);for(let i=0;i<9;i++)pl(rubber,0,.0135,-.045-i*.031,.138,.009,.013)
 pl(lip,0,-.032,-.235,.022,.03,.03);for(const s of S)for(const z of [-.03,-.3])plate.add(hex,lip,s*.066,.012,z,.006,.008,.006)
 const push=named(),along=new T.Matrix4().makeRotationX(Math.PI/2)
 push.add(round(10),lip,0,0,.5,.0105,1,.0105,Math.PI/2);{const g=coil(.026,.0042,7,.36,8);g.applyMatrix4(along);push.add(g,0xa8781f,0,0,.46,1,1,1)}
 for(const q of [plate,push])for(const {p,c} of q.bins.values())for(let i=0;i<c.length;i++)c[i]=Math.min(.9,c[i]*(i%3===0?1.9:i%3===1?1.75:1.5))
 const one=group(root),rod=group(root);plate.finish(one,{steel:hull});push.finish(rod,{steel:hull})
 const pedals=S.map((s,i)=>{const a=i?one.clone():one,r=i?rod.clone():rod;if(i)root.add(a,r);a.position.set(s*.165,HINGE.y,HINGE.z);r.position.set(s*.165,F+.092,-1.0);return {a,r}})
 const press=[0,0]
 return {root,aft,
  // Forward and boost are under the right foot, backwards and braking under the left.
  step(u,dt){
   const want=[clamp(Math.max(0,-(u.forward||0))*.8+(u.brace?.5:0)+Math.max(0,-(u.strafe||0))*.25),clamp(Math.max(0,u.forward||0)*.62+(u.jet?.38:0)+(u.air?.2:0)+Math.max(0,u.strafe||0)*.25)]
   for(let i=0;i<2;i++){
    press[i]+=(want[i]-press[i])*Math.min(1,dt*11);const t=tilt(press[i]),{a,r}=pedals[i];a.rotation.x=t
    const y=HINGE.y-.034*Math.cos(t)+.235*Math.sin(t)-(F+.092),z=HINGE.z-.034*Math.sin(t)-.235*Math.cos(t)+1.0
    r.rotation.x=Math.atan2(-y,z);r.scale.z=Math.hypot(y,z)
   }
   u.tread=press
  },
  // The same room in other paints.
  wear(look){root.traverse(o=>{if(o.isMesh&&o.geometry.userData.src)wearInk(o,NAMES,look)})},
  // The pilot's own carbine hangs in its clamps, muzzle up.
  stow(gun){const o=gun(aft);o.position.set(1.285,-.358,.90);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(v(0,0,1),v(-1,0,0),v(0,-1,0)));return o}
 }
}
// The hinge of a pedal, how far it leans, and where that puts an ankle: the pilot's feet follow it.
const HINGE={y:F+.038,z:-.60},tilt=k=>.32-.22*k
export function footOn(k,side){const t=tilt(k),y=.128,z=-.122;return {at:v(side*.165,HINGE.y+y*Math.cos(t)-z*Math.sin(t),HINGE.z+y*Math.sin(t)+z*Math.cos(t)),pitch:t}}
