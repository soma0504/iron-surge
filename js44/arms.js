// What a pilot carries: the K-9 carbine and the AT-2 twin launcher. Both are measured in metres from the
// right hand: x to the right, y up, the barrel towards -z. The left hand grips at LEFT[kind]. Built once
// into a handful of shared geometries, then handed to every pilot.
import {T,TAU,gfx,group,mesh,flat,metal,Batch,sheet,clamp,v,seed,ease} from './parts.js'
import {cut,round,hex,pipe,coil,keep} from './cabin.js'
import {finish as enamel,average,livery} from './skins.js'

// Where the eye looks through each gun's sight: the middle of the glass nearest to it.
export const SIGHT=[v(0,.1792,-.047),v(-.050,.269,-.027)]
export const LEFT=[v(0,.012,-.285),v(0,.019,-.29)],MUZZLE=[v(0,.097,-.61),v(.0925,.235,-.64)]
const S=[-1,1]
// The paints by name. A skin hands in others before the gun is built.
const PAINT={blued:0x2a3037,gun:0x3a424a,steel:0x59636b,bright:0x9da6ab,poly:0x1b2025,rubber:0x14181c,black:0x080b0e,olive:0x4c5239,moss:0x3c432f,tape:0x857b5e,brass:0xa57a35,copper:0x7d4f33,red:0x9c2a1a,yellow:0xc8971f,cream:0xc6c0aa}
let blued,gun,steel,bright,poly,rubber,black,olive,moss,tape,brass,copper,red,yellow,cream
const mixwith=ink=>{({blued,gun,steel,bright,poly,rubber,black,olive,moss,tape,brass,copper,red,yellow,cream}={...PAINT,...ink})}

const TILE={k9:[0,0,256,40],at2:[256,0,256,40],back:[0,40,256,48],hazard:[256,40,256,24],sel:[256,64,128,32],laser:[384,64,128,32],plate:[0,88,128,64],lot:[128,96,128,48],scope:[256,96,160,120],load:[0,152,128,40],unit:[128,152,128,64],pmag:[416,96,96,48]}
function labels(ground){
 const {g,map}=sheet(512,256),say=(s,x,y,z,c,a='center')=>{g.fillStyle=c;g.font=`bold ${z}px sans-serif`;g.textAlign=a;g.fillText(s,x,y)}
 const bg=(k,c,e)=>{const [x,y,w,h]=TILE[k];g.fillStyle=c;g.fillRect(x,y,w,h);if(e){g.strokeStyle=e;g.lineWidth=2;g.strokeRect(x+2,y+2,w-4,h-4)}return [x,y,w,h]}
 g.fillStyle='#1b2025';g.fillRect(0,0,512,256)
 {const [x,y]=bg('k9',ground('blued'));say('K-9  5.8mm',x+10,y+28,24,'#c6c0aa','left');say('No.070413',x+246,y+28,18,'#8d9598','right')}
 {const [x,y]=bg('at2',ground('olive'));say('AT-2 対装甲 75mm',x+128,y+29,25,'#d9b04a')}
 {const [x,y]=bg('back','#c8971f','#15181b');say('後方噴射 危険',x+128,y+26,24,'#15181b');say('DANGER  BACKBLAST AREA  30m',x+128,y+41,12,'#15181b')}
 {const [x,y,w,h]=bg('hazard','#c8971f');g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#14171a';for(let i=-2;i<13;i++){g.beginPath();g.moveTo(x+i*24,y+h);g.lineTo(x+i*24+12,y+h);g.lineTo(x+i*24+36,y);g.lineTo(x+i*24+24,y);g.fill()}g.restore()}
 {const [x,y]=bg('sel',ground('poly'));say('安',x+22,y+24,22,'#e8e4d4');say('単',x+64,y+24,22,'#e0b13a');say('連',x+106,y+24,22,'#d8452c')}
 {const [x,y]=bg('laser','#c8971f','#15181b');say('レーザー',x+64,y+23,20,'#15181b')}
 {const [x,y]=bg('plate','#8a9296','#3b4248');for(const [i,s] of ['照準器 TS-4','28V  1.6A','NSN 7105-03','第07機動隊'].entries())say(s,x+64,y+17+i*13,11,'#1c2126')}
 {const [x,y]=bg('lot',ground('olive'));say('製造 11月',x+64,y+20,15,'#c6c0aa');say('LOT 24-117',x+64,y+38,15,'#c6c0aa')}
 {const [x,y]=bg('load',ground('olive'));say('2 ROUNDS',x+64,y+27,20,'#d9b04a')}
 {const [x,y]=bg('unit',ground('moss'));say('07',x+64,y+46,50,'#c6c0aa')}
 {const [x,y]=bg('pmag','#474f56');say('5.8',x+48,y+34,28,'#c6c0aa')}
 {const [x,y,w,h]=bg('scope','#04130f');g.strokeStyle='#7dffce';g.lineWidth=2;const a=x+w/2,b=y+h/2;for(const s of [-1,1]){g.beginPath();g.moveTo(a+s*10,b);g.lineTo(a+s*62,b);g.moveTo(a,b+s*10);g.lineTo(a,b+s*46);g.stroke();for(let i=1;i<4;i++){g.beginPath();g.moveTo(a-7,b+i*13);g.lineTo(a+7,b+i*13);g.stroke()}g.strokeRect(a+s*26-(s<0?14:0),b-26,14,0);g.beginPath();g.moveTo(a+s*30,b-16);g.lineTo(a+s*30,b-28);g.lineTo(a+s*18,b-28);g.moveTo(a+s*30,b+16);g.lineTo(a+s*30,b+28);g.lineTo(a+s*18,b+28);g.stroke()}
  g.fillStyle='#ffb04a';g.fillRect(a-2,b-2,4,4);say('AT-2',x+30,y+17,13,'#7dffce');say('RDY',x+w-24,y+17,13,'#ffb04a');say('75mm',x+30,y+h-8,12,'#7dffce')}
 map.anisotropy=4;return map
}
const tube=(points,sides=20)=>{const g=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),sides);g.rotateX(-Math.PI/2);return g}

// One gun in the making: a set of bins per finish, for the fixed part and for every part that moves.
function bench(random){
 const bins=new Map(),at=part=>bins.get(part)||(bins.set(part,Object.assign(new Batch(),{names:[]})),bins.get(part));let part='body'
 const raw=(key,g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>at(part).add(g,c,x,y,z,sx,sy,sz,rx,ry,rz,key)
 // Worn edges: the chamfers of a block show the metal under its paint.
 const slab=(key,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,e=.0025)=>{
  const g=cut(w,h,d,e),b=at(part),from=b.bins.get(key)?.c.length||0;raw(key,g,c,x,y,z,1,1,1,rx,ry,rz)
  const o=b.bins.get(key).c,n=g.attributes.normal,under=new T.Color(key==='metal'?0x8f999e:0x59605c)
  for(let i=0;i<n.count;i++){const q=Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)));if(q>.97)continue;const k=(q>.75?.10:.34)+.22*random();for(let j=0;j<3;j++)o[from+i*3+j]+=(under.toArray()[j]-o[from+i*3+j])*k}
 }
 const M=(...a)=>slab('metal',...a),P=(...a)=>slab('poly',...a)
 const box=(key,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>at(part).add(keep('arm-cube',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,rx,ry,rz,key)
 const bar=(key,c,x,y,z,r,len,way='z',sides=12)=>raw(key,round(sides),c,x,y,z,r,len,r,way==='z'?Math.PI/2:0,0,way==='x'?Math.PI/2:0)
 const line=(key,c,r,...pts)=>raw(key,pipe(pts,r,pts.length*6,6),c,0,0,0)
 const screw=(x,y,z,way='x',r=.0035)=>{bar('metal',bright,x,y,z,r,.003,way,6)}
 const uv=(g,k)=>{const [X,Y,W,H]=TILE[k].map((e,i)=>e/(i%2?256:512)),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,X+u.getX(i)*W,1-Y-H+u.getY(i)*H);return g}
 const mark=(k,x,y,z,w,h,rx=0,ry=0,rz=0)=>raw('mark',uv(new T.PlaneGeometry(w,h),k),0xffffff,x,y,z,1,1,1,rx,ry,rz)
 // A label that follows a tube, on its left (side -1) or its right, `turn` radians up from level.
 const wrap=(k,x,y,z,r,len,span,turn=0,side=-1)=>{
  const [X,Y,W,H]=TILE[k].map((e,i)=>e/(i%2?256:512)),N=10,p=[],n=[],u=[],ind=[]
  for(let i=0;i<=N;i++)for(let e=0;e<2;e++){const a=turn+span*(i/N-.5),cx=side*Math.cos(a),cy=Math.sin(a);p.push(cx*r,cy*r,-side*(e-.5)*len);n.push(cx,cy,0);u.push(X+e*W,1-Y-H+i/N*H)}
  for(let i=0;i<N;i++){const a=i*2;ind.push(a,a+1,a+3,a,a+3,a+2)}
  const g=new T.BufferGeometry();for(const [q,d,s] of [['position',p,3],['normal',n,3],['uv',u,2]])g.setAttribute(q,new T.Float32BufferAttribute(d,s));g.setIndex(ind);raw('mark',g,0xffffff,x,y,z)
 }
 return {bins,part:k=>{part=k},raw,slab,M,P,box,bar,line,screw,mark,wrap}
}

function carbine(){
 const k=bench(seed(97)),{M,P,box,bar,line,screw,mark,raw}=k,B=.097
 // ---- receiver ----
 M(blued,0,.101,-.055,.040,.050,.250,0,0,0,.008);M(gun,0,.078,-.055,.0425,.007,.236)
 for(const s of S){M(gun,s*.0195,.119,.012,.004,.010,.09);for(let i=0;i<5;i++)box('metal',black,s*.0204,.096,.045-i*.009,.002,.022,.0035)}
 box('metal',black,.0196,.104,-.078,.003,.024,.066);M(steel,.0205,.1175,-.078,.004,.004,.070);M(steel,.0205,.0905,-.078,.004,.004,.070);for(const z of [-.112,-.044])M(steel,.0205,.104,z,.004,.030,.004)
 M(gun,.0245,.084,-.078,.003,.016,.062,0,0,.42);M(gun,.0235,.106,-.031,.011,.020,.018,0,.55,0);bar('metal',steel,.026,.100,-.006,.0070,.018,'x');bar('metal',gun,.0355,.100,-.006,.0085,.004,'x')
 box('metal',black,-.0197,.114,-.105,.002,.0075,.125)
 M(steel,-.0215,.082,-.088,.005,.028,.015);M(steel,-.0235,.091,-.088,.005,.010,.020)
 for(const s of S){for(const [y,z,r] of [[.072,.052,.0048],[.072,-.148,.0048],[.062,-.030,.0032],[.060,-.052,.0032]])bar('metal',bright,s*.0205,y,z,r,.004,'x',10)}
 mark('k9',-.0206,.098,-.010,.074,.0125,0,-Math.PI/2);for(let i=0;i<4;i++)box('metal',cream,-.0206,.0975,-.052-i*.0045,.001,.010,.0013);box('metal',cream,-.0208,.0975,-.0588,.001,.0012,.022,-.42)
 // ---- lower half, grip, trigger ----
 P(poly,0,.062,-.052,.037,.034,.200,0,0,0,.005);P(poly,0,.043,-.117,.038,.052,.072,.05,0,0,.004);P(poly,0,.020,-.119,.044,.010,.080,.05)
 for(const s of S)for(let i=0;i<5;i++)box('poly',rubber,s*.0195,.042,-.092-i*.0125,.003,.034,.005,.05)
 line('poly',poly,.0036,[0,.050,-.008],[0,.022,-.016],[0,.013,-.036],[0,.019,-.064],[0,.046,-.078]);M(steel,0,.034,-.040,.0065,.028,.007,.35)
 P(poly,0,-.010,.012,.031,.112,.044,-.30,0,0,.008);for(let i=0;i<6;i++)box('poly',rubber,0,.022-i*.014,.004+i*.0043,.0335,.005,.040,-.30);M(gun,0,-.068,.029,.030,.007,.044,-.30)
 bar('metal',steel,-.0205,.066,-.008,.0095,.006,'x',14);M(steel,-.0245,.070,-.019,.004,.0065,.028,.30);mark('sel',-.0191,.0505,-.012,.036,.0085,0,-Math.PI/2)
 // ---- rail over the whole length ----
 M(blued,0,.1285,-.176,.0215,.007,.488);for(let i=0;i<41;i++)box('metal',i%5?blued:gun,0,.1342,.062-i*.0116,.0225,.0055,.0062)
 // ---- hand guard: vents with the hot barrel behind them ----
 P(olive,0,.094,-.291,.052,.058,.250,0,0,0,.013);M(steel,0,.094,-.170,.056,.062,.013,0,0,0,.013);M(gun,0,.094,-.420,.054,.060,.012,0,0,0,.013)
 for(const s of S){for(let i=0;i<6;i++){const z=-.196-i*.0365;P(moss,s*.0262,.104,z,.003,.017,.030,0,0,0,.002);box('poly',black,s*.0274,.104,z,.002,.0105,.0235);box('metal',copper,s*.0277,.104,z,.002,.0028,.0215);bar('poly',black,s*.0262,.083,z+.008,.0042,.002,'x',10);bar('poly',black,s*.0262,.083,z-.008,.0042,.002,'x',10)}screw(s*.0275,.094,-.170);screw(s*.0275,.112,-.170);screw(s*.0275,.076,-.170)}
 // ---- barrel, gas block, front sight, brake ----
 bar('metal',blued,0,B,-.485,.0100,.130,'z',14);for(let i=0;i<4;i++)bar('metal',gun,0,B,-.488-i*.007,.0122,.003,'z',14)
 M(gun,0,.108,-.444,.027,.044,.028,0,0,0,.005);bar('metal',steel,0,.121,-.424,.0060,.04);bar('metal',bright,0,.121,-.4595,.0068,.005,'z',6);for(const s of S)M(gun,s*.0085,.144,-.446,.0035,.026,.018,0,0,s*.14);bar('metal',cream,0,.143,-.446,.0013,.022,'y',6);M(steel,0,.080,-.462,.012,.012,.034)
 bar('metal',copper,0,B,-.531,.0130,.006,'z',14);bar('metal',blued,0,B,-.566,.0150,.066,'z',14);for(let i=0;i<4;i++)box('metal',black,0,B+.0035,-.547-i*.0125,.0312,.0085,.0055);for(let i=0;i<3;i++)box('metal',black,0,B+.0105,-.553-i*.0125,.0075,.0100,.0055);bar('metal',bright,0,B,-.6005,.0120,.004,'z',14);bar('metal',black,0,B,-.6032,.0062,.0016,'z',12)
 // ---- foregrip on its own bit of rail ----
 M(blued,0,.0625,-.335,.0215,.007,.150);for(let i=0;i<9;i++)box('metal',blued,0,.0572,-.372+i*.0116-.02,.0225,.0055,.0062)
 P(poly,0,.052,-.285,.030,.018,.050,0,0,0,.004);bar('poly',poly,0,.000,-.285,.0155,.096,'y',12);for(let i=0;i<6;i++)bar('poly',rubber,0,.030-i*.013,-.285,.0168,.005,'y',12);bar('metal',gun,0,-.050,-.285,.0165,.006,'y',12)
 // ---- laser on the left, lamp on the right, wired to a pad under the thumb ----
 M(blued,-.0290,.095,-.352,.006,.020,.100);P(0x575e4a,-.0445,.100,-.356,.026,.036,.080,0,0,0,.005);M(gun,-.0445,.1195,-.340,.018,.004,.030);bar('metal',steel,-.0505,.124,-.332,.0045,.006,'y',10);bar('metal',black,-.0385,.106,-.3975,.0062,.005,'z',12);bar('metal',black,-.0505,.092,-.3975,.0045,.005,'z',12);bar('light',0xff5a34,-.0385,.106,-.4004,.0040,.001,'z',10);mark('laser',-.0579,.101,-.352,.044,.013,0,-Math.PI/2);for(const z of [-.386,-.326])for(const y of [.088,.112])screw(-.0578,y,z,'x',.0026)
 bar('metal',gun,.0405,.101,-.350,.0115,.084,'z',14);bar('metal',blued,.0405,.101,-.396,.0148,.020,'z',14);for(let i=0;i<4;i++)bar('metal',blued,.0405,.101,-.330-i*.008,.0125,.003,'z',14);bar('light',0xdfe9ea,.0405,.101,-.4065,.0118,.001,'z',14);M(gun,.0315,.098,-.350,.010,.016,.026)
 line('poly',black,.0024,[-.0445,.108,-.317],[-.043,.121,-.296],[-.033,.1225,-.262],[-.0295,.119,-.236],[-.0285,.110,-.222]);line('poly',black,.0024,[.0405,.101,-.308],[.037,.119,-.292],[.018,.1255,-.268],[-.018,.1262,-.252],[-.0282,.114,-.232]);P(rubber,-.0282,.1005,-.212,.005,.024,.042);for(let i=0;i<4;i++)box('poly',black,-.0310,.1005,-.199-i*.0085,.002,.018,.003)
 // ---- sight: an open window under a hood ----
 M(gun,0,.1425,-.078,.034,.010,.076);M(steel,.0195,.1425,-.062,.005,.009,.034,0,.12,0);bar('metal',bright,.0200,.1425,-.092,.0060,.006,'x',8)
 M(blued,0,.1515,-.078,.050,.010,.080,0,0,0,.004);for(const s of S)M(blued,s*.0235,.1755,-.084,.0055,.044,.062,0,0,0,.0022);M(blued,0,.1990,-.082,.0525,.0065,.070,0,0,0,.0028);M(gun,0,.1600,-.056,.034,.010,.026,-.25);bar('metal',steel,.0285,.170,-.072,.0085,.010,'x',12);bar('metal',gun,.0285,.170,-.098,.0065,.009,'x',12);bar('metal',steel,0,.2045,-.076,.0080,.007,'y',12);P(poly,-.0275,.171,-.082,.005,.022,.030);for(const z of [-.074,-.088])bar('poly',red,-.0305,.171,z,.0035,.003,'x',8)
 M(gun,0,.1405,.046,.026,.007,.024);M(gun,0,.1455,.050,.020,.014,.004,-.9)
 // ---- stock, pushed in: a crew weapon has to fit between the chest and the controls ----
 M(gun,0,.098,.077,.0425,.054,.016,0,0,0,.004);bar('metal',blued,0,.102,.098,.0135,.040,'z',14);bar('metal',steel,0,.102,.091,.0180,.009,'z',10)
 for(const s of S){bar('metal',steel,s*.0258,.083,.040,.0036,.170,'z',10);for(const z of [-.032,.062])M(gun,s*.0245,.083,z,.009,.014,.014,0,0,0,.002);for(let i=0;i<4;i++)bar('metal',black,s*.0258,.083,-.010+i*.016,.0039,.003,'z',10)}
 P(olive,0,.081,.120,.0385,.108,.018,0,0,0,.006);for(const s of S)P(moss,s*.0185,.081,.1195,.004,.070,.010,0,0,0,.0015);P(tape,0,.113,.1205,.0415,.022,.0205,0,0,.04,.006);P(rubber,0,.081,.1350,.0400,.114,.013,0,0,0,.005);for(let i=0;i<7;i++)box('poly',black,0,.036+i*.015,.1413,.036,.005,.0014)
 M(red,-.0225,.066,.076,.005,.010,.012);bar('metal',steel,0,.137,.121,.0045,.026,'x',10);screw(-.0195,.050,.120);screw(.0195,.050,.120)
 for(const [x,y,z] of [[-.0265,.108,.120],[-.030,.094,-.421]]){bar('metal',steel,x,y,z,.0050,.007,'x',10);raw('metal',keep('arm-loop',()=>new T.TorusGeometry(.0095,.0017,5,14)),steel,x-.004,y-.010,z,1,1,1,0,Math.PI/2)}
 // ---- bolt and its handle: they run with every shot ----
 k.part('bolt');M(bright,.0207,.104,-.078,.003,.018,.056);bar('metal',steel,.0215,.104,-.094,.0042,.004,'x',8);M(steel,-.0265,.114,-.128,.014,.0070,.011);bar('metal',blued,-.0350,.114,-.128,.0060,.012,'x',10)
 // ---- two magazines clipped side by side ----
 k.part('mag')
 for(const [x,low] of [[0,0],[-.034,.026]]){
  for(let i=0;i<6;i++){const y=.028-low-i*.0190,z=-.1175-.00115*i*i,t=.035+.058*i;M(0x474f56,x,y,z,.0245,.0225,.056,t,0,0,.003);for(const s of S){box('metal',gun,x+s*.0125,y,z-.014,.0022,.0205,.006,t);box('metal',gun,x+s*.0125,y,z+.012,.0022,.0205,.006,t)}if(i>1&&i<6)bar('metal',brass,x-.0126,y,z-.002,.0026,.002,'x',8)}
  P(poly,x,-.083-low,-.1475,.030,.012,.066,.34);P(x?red:yellow,x,-.0745-low,-.1445,.0262,.005,.058,.34)
 }
 P(tape,-.017,-.030,-.1245,.0635,.026,.0625,.16,0,0,.004);P(poly,-.017,-.0445,-.1265,.0650,.006,.0640,.18)
 return k
}

function launcher(){
 const k=bench(seed(131)),{M,P,box,bar,line,screw,mark,wrap,raw}=k,Y=.235,L=.040,R=.145,r=.048,mid=(L+R)/2
 const shell=keep('arm-at2',()=>tube([[0,-.345],[.020,-.345],[.020,-.345],[.050,-.415],[.050,-.415],[.058,-.421],[.058,-.421],[.059,-.408],[.044,-.366],[.044,-.366],[.044,-.350],[.044,-.350],[.050,-.334],[.050,-.334],[r,-.330],[r,-.330],[r,.500],[r,.500],[.055,.514],[.055,.514],[.055,.584],[.055,.584],[.050,.592],[.050,.592],[.042,.592],[.042,.592],[.042,.42],[.042,.42],[0,.42]],24))
 for(const x of [L,R]){
  raw('poly',shell,olive,x,Y,0)
  for(const f of [.485,.33,.10,-.10,-.315]){bar('metal',f===.33||f===-.10?gun:blued,x,Y,-f,r+.0032,.016,'z',24);bar('metal',steel,x,Y,-f+.0095,r+.0018,.004,'z',24)}
  bar('poly',yellow,x,Y,-.440,r+.0008,.022,'z',24);bar('poly',yellow,x,Y,-.412,r+.0008,.006,'z',24);bar('poly',red,x,Y,.300,r+.0008,.014,'z',24);bar('poly',rubber,x,Y,-.549,.0558,.030,'z',24)
  for(let i=0;i<6;i++){const a=i*TAU/6;M(gun,x+Math.cos(a)*.0555,Y+Math.sin(a)*.0555,-.553,.008,.008,.05,0,0,a)}
  for(let i=0;i<3;i++){const a=i*TAU/3+.5;box('metal',steel,x+Math.cos(a)*.030,Y+Math.sin(a)*.030,.392,.030,.003,.018,0,0,a)}bar('metal',steel,x,Y,.392,.0085,.020,'z',10)
  bar('poly',black,x,Y,.350,.0195,.003,'z',14)
 }
 wrap('at2',L,Y,-.255,r+.0010,.128,.42,.12);wrap('back',L,Y,.200,r+.0010,.170,.72,.10);wrap('load',L,Y,-.375,r+.0010,.052,.36,.12);wrap('lot',L,Y,.040,r+.0010,.056,.45,.12);wrap('back',R,Y,.205,r+.0010,.160,.66,.74,1);wrap('at2',R,Y,-.215,r+.0010,.150,.49,.72,1);wrap('hazard',L,Y,.283,r+.0014,.018,2.2,.9)
 // ---- yokes that tie the tubes together ----
 for(const f of [.33,-.10]){for(const s of S)M(gun,mid,Y+s*.045,-f,.074,.013,.026);for(const x of [mid-.018,mid+.018])screw(x,Y+.0525,-f,'y',.0045)}
 // ---- chassis with its lightening holes, and the unit the hands hold ----
 M(blued,.050,.178,-.120,.086,.020,.480,0,0,0,.005);for(let i=0;i<7;i++){box('metal',black,.0075,.178,-.320+i*.062,.002,.010,.036);box('metal',black,.0925,.178,-.320+i*.062,.002,.010,.036)}
 P(poly,.004,.126,-.024,.042,.092,.150,0,0,0,.008);M(gun,.004,.150,-.024,.0445,.012,.156);for(const s of S){for(const z of [-.088,.040])for(const y of [.098,.134])screw(.004+s*.0215,y,z);for(let i=0;i<5;i++)box('poly',rubber,.004+s*.0212,.116,-.004+i*.008,.002,.036,.004)}
 line('poly',poly,.0040,[0,.082,-.014],[0,.040,-.020],[0,.022,-.044],[0,.030,-.076],[0,.082,-.090]);M(red,0,.056,-.046,.007,.030,.008,.35)
 P(poly,0,.010,.014,.033,.140,.046,-.24,0,0,.008);for(let i=0;i<7;i++)box('poly',rubber,0,.048-i*.015,.005+i*.0036,.0355,.0055,.042,-.24);M(gun,0,-.060,.031,.032,.008,.046,-.24)
 M(yellow,-.0215,.140,.030,.005,.010,.030,.5);bar('metal',steel,-.0205,.133,.018,.0095,.006,'x',14);mark('sel',-.0179,.108,.018,.040,.010,0,-Math.PI/2)
 // front bracket and foregrip
 for(const s of S)M(gun,s*.0135+.002,.122,-.290,.006,.104,.062,0,0,0,.002);bar('metal',steel,.002,.140,-.275,.0070,.036,'x',12);bar('metal',steel,.002,.105,-.300,.0070,.036,'x',12);P(poly,0,.068,-.290,.034,.020,.056,0,0,0,.005)
 bar('poly',poly,0,.008,-.290,.0168,.110,'y',12);for(let i=0;i<7;i++)bar('poly',rubber,0,.045-i*.0135,-.290,.0182,.005,'y',12);bar('metal',gun,0,-.050,-.290,.0185,.007,'y',12)
 // ---- shoulder rest ----
 M(gun,mid,.186,.250,.120,.010,.030);P(rubber,mid,.1775,.262,.150,.016,.115,0,0,0,.007);for(let i=0;i<7;i++)box('poly',black,mid,.1690,.216+i*.0152,.140,.003,.006)
 // ---- battery, its cable, legs folded forward ----
 bar('poly',0x575e4a,.088,.146,-.150,.0215,.120,'z',16);for(const z of [-.205,-.150,-.095])bar('metal',gun,.088,.146,z,.0230,.010,'z',16);bar('metal',steel,.088,.146,-.216,.0125,.014,'z',10);for(const z of [-.18,-.12])M(gun,.088,.164,z,.020,.018,.012)
 line('poly',black,.0040,[.088,.146,-.224],[.082,.146,-.246],[.052,.150,-.252],[.022,.158,-.232],[-.004,.176,-.190],[-.022,.208,-.160],[-.036,.232,-.150]);raw('poly',coil(.0085,.0026,7,.070,8),black,-.0215,.176,-.075,1,1,1,Math.PI/2)
 line('poly',black,.0026,[-.0215,.176,-.110],[-.028,.196,-.120],[-.040,.226,-.118]);line('poly',black,.0026,[-.0215,.176,-.040],[-.020,.164,-.026],[-.012,.158,-.010])
 for(const s of S){bar('metal',steel,.050+s*.030,.170,-.440,.0058,.180,'z',10);bar('metal',blued,.050+s*.030,.170,-.372,.0078,.050,'z',10);bar('poly',rubber,.050+s*.030,.170,-.536,.0088,.020,'z',10)}M(gun,.050,.172,-.358,.084,.018,.020);bar('metal',steel,.050,.172,-.358,.0055,.094,'x',10)
 // ---- carrying handle, strap ----
 line('metal',blued,.0052,[mid,Y+.045,-.290],[mid,Y+.074,-.284],[mid,Y+.084,-.268],[mid,Y+.084,-.176],[mid,Y+.074,-.160],[mid,Y+.045,-.154]);bar('poly',rubber,mid,Y+.084,-.222,.0105,.082,'z',12);for(const z of [-.290,-.154])M(gun,mid,Y+.044,z,.034,.012,.022)
 P(tape,R+.0515,Y-.004,-.020,.003,.024,.560);for(const z of [-.270,-.080,.130]){M(steel,R+.0530,Y-.004,z,.004,.032,.016);box('metal',black,R+.0552,Y-.004,z,.001,.020,.006)}
 // ---- thermal sight: lens ahead, hooded screen for the eye ----
 M(gun,-.016,Y+.012,-.100,.030,.030,.070);P(0x575e4a,-.050,Y+.030,-.100,.056,.066,.136,0,0,0,.008);M(gun,-.050,Y+.066,-.100,.040,.008,.100);for(let i=0;i<8;i++)box('metal',blued,-.050,Y+.0725,-.140+i*.0116,.0225,.0055,.0062)
 for(let i=0;i<7;i++)M(gun,-.0795,Y+.030,-.150+i*.012,.006,.050,.0045,0,0,0,.001);bar('metal',blued,-.050,Y+.036,-.182,.0245,.034,'z',18);bar('metal',gun,-.050,Y+.036,-.198,.0265,.008,'z',18);bar('glass',0x2c4d5a,-.050,Y+.036,-.2015,.0215,.0015,'z',18);bar('metal',blued,-.034,Y+.008,-.172,.0075,.010,'z',12);bar('light',0xff5a34,-.034,Y+.008,-.1775,.0045,.001,'z',10)
 M(black,-.050,Y+.032,-.0305,.052,.050,.006);raw('screen',(()=>{const g=new T.PlaneGeometry(.044,.036),[X,Q,W,H]=TILE.scope,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(X+u.getX(i)*W)/512,1-(Q+H-u.getY(i)*H)/256);return g})(),0xffffff,-.050,Y+.034,-.0270)
 for(const s of S)P(rubber,-.050+s*.0275,Y+.034,-.012,.004,.052,.036,0,s*.10,0,.0015);P(rubber,-.050,Y+.0605,-.012,.058,.004,.036,-.10,0,0,.0015);P(rubber,-.050,Y+.0065,-.014,.056,.004,.030,.05,0,0,.0015)
 mark('plate',-.0835,Y+.030,-.094,.044,.024,0,-Math.PI/2);for(let i=0;i<3;i++)bar('poly',[red,cream,poly][i],-.0795,Y+.046-i*.013,-.048,.0042,.005,'x',10)
 bar('metal',steel,-.050,Y+.0685,-.045,.0090,.010,'y',12)
 // folded iron sights
 M(gun,L-.020,Y+.047,-.445,.010,.018,.012,0,0,.4);M(gun,L-.020,Y+.047,.080,.010,.018,.012,0,0,.4)
 // ---- a warhead in each tube, and the lamp that says it is there ----
 const head=keep('arm-at2head',()=>tube([[.0385,.43],[.0385,.575],[.0385,.575],[.0365,.590],[.030,.612],[.0215,.630],[.0135,.642],[.0135,.642],[.0110,.656],[.0110,.656],[0,.658]],18))
 for(const [i,x] of [L,R].entries()){k.part('round'+i);raw('poly',head,0x3d4433,x,Y,0);bar('poly',yellow,x,Y,-.580,.0384,.007,'z',18);bar('metal',brass,x,Y,-.6485,.0128,.010,'z',12);bar('metal',bright,x,Y,-.6595,.0062,.005,'z',8);bar('light',0x7dffce,-.066+i*.013,Y+.0690,-.0290,.0036,.002,'z',8)}
 return k
}

const made=new Map()
// The highest rank: gold over the iron, a coil round the barrel, seams of light, a chain with a star.
const burst=n=>keep('arm-star'+n,()=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const a=i/n*Math.PI+Math.PI/2,q=i%2?.42:1;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q)}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSize:.07,bevelThickness:.2,bevelOffset:-.07,bevelSegments:1,steps:1});const n_=g.attributes.position.count;g.setIndex([...Array(n_).keys()]);return g})
function gild(k){
 const {M,P,box,bar,raw}=k,gold=0xe4b04c,deep=0xb07c2c,hot=0xffa43a,rope=keep('arm-hoop',()=>new T.TorusGeometry(1,.13,7,22))
 k.part('body')
 if(k.bins.has('mag')){
  // the carbine
  for(const s of S){
   raw('metal',burst(8),gold,s*.0212,.106,-.012,.0125,.0125,.0022,0,s*Math.PI/2);bar('light',hot,s*.0236,.106,-.012,.0032,.0008,'x',12)
   box('light',hot,s*.0268,.1185,-.292,.0012,.0020,.236);M(gold,s*.0262,.1215,-.292,.0030,.0028,.246);M(gold,s*.0262,.0690,-.292,.0030,.0028,.246)
   for(let i=0;i<7;i++)M(i%2?deep:gold,s*.0274,.0805,-.196-i*.031,.0016,.0085,.012,0,0,s*.0+.0)
   box('light',hot,s*.0224,.0725,-.055,.0010,.0014,.215)
   for(let i=0;i<4;i++)M(gold,s*.0200,.052,-.090-i*.018,.0030,.022,.0030,.35)
   raw('metal',keep('arm-wing',()=>{const q=new T.Shape();q.moveTo(0,0);q.lineTo(.052,.006);q.lineTo(.040,.016);q.lineTo(.060,.024);q.lineTo(.034,.030);q.lineTo(.044,.042);q.lineTo(.004,.030);q.closePath();const g=new T.ExtrudeGeometry(q,{depth:.0022,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0008,bevelSegments:1,steps:1});g.setIndex([...Array(g.attributes.position.count).keys()]);return g}),gold,s*.0200,.126,-.120,1,1,1,0,-s*Math.PI/2+(s<0?Math.PI:0)*0)
  }
  for(let i=0;i<6;i++){raw(i%2?'light':'metal',rope,i%2?hot:gold,0,.097,-.462-i*.0125,.0205,.0205,i%2?.012:.022)}
  raw('metal',rope,gold,0,.097,-.598,.0185,.0185,.03)
  // the chain, from the loop at the stock
  let y=.088,x=-.033;for(let i=0;i<7;i++){raw('metal',keep('arm-link',()=>new T.TorusGeometry(.0042,.0010,5,12)),i%2?deep:gold,x,y,.120,.8,1.35,1,0,i%2?Math.PI/2:0);y-=.0082}
  raw('metal',burst(8),gold,x,y-.012,.1192,.0130,.0130,.0024);bar('light',hot,x,y-.012,.1230,.0034,.0008,'z',12)
 }else{
  const Y=.235
  for(const x of [.040,.145]){for(const f of [.45,.21,-.02,-.22]){raw('metal',rope,gold,x,Y,-f,.0520,.0520,.040);raw('light',rope,hot,x,Y,-f+.0085,.0508,.0508,.010)}}
  for(const [x,s] of [[-.0085,-1],[.1935,1]]){raw('metal',burst(8),gold,x,Y,-.10,.030,.030,.0035,0,s*Math.PI/2);bar('light',hot,x+s*.0040,Y,-.10,.0075,.0012,'x',14);box('light',hot,x-s*.0010,Y,.08,.0016,.0030,.20)}
 }
}
function make(look=null){
 const id=look?.id||'';if(made.has(id))return made.get(id)
 const ink={},soft=look?.coat?average(look.coat):null,covered=k=>!!soft&&look.on.includes(k)
 for(const k in look?.ink||{}){const c=new T.Color('#'+look.ink[k]);if(covered(k)&&!gfx.on)c.multiply(soft);ink[k]=c.getHex()}
 mixwith(ink)
 const map=labels(k=>{const c=new T.Color({...PAINT,...ink}[k]);if(covered(k)&&gfx.on)c.multiply(soft);return '#'+c.getHexString()})
 const layer=covered&&look?.coat&&gfx.on?{G_SKIN:1,G_COATED:1,...livery(look)}:{},shine=look?.gloss??1
 const plain=(nrm,o)=>{const m=metal(0xffffff,{vertexColors:true,specular:0x30363c,shininess:42,pbr:{nrm,space:'object',defines:layer,...o}});if(layer.G_SKIN)m.userData.coat=enamel(look);return m}
 const skin={metal:plain('steel',{scale:5,metal:.62,bump:.28,rough:.86*shine,env:1.15}),poly:plain('rubber',{scale:7,metal:.02,bump:.5}),
  mark:metal(0xffffff,{map,vertexColors:true,specular:0x202428,shininess:20,pbr:{nrm:null,rough:.62,metal:.05}}),light:flat(0xffffff,{vertexColors:true,glow:3}),
  screen:flat(0xffffff,{map,glow:1.5}),glass:metal(0xffffff,{vertexColors:true,specular:0xffffff,shininess:90,pbr:{nrm:null,rough:.10,metal:.75,env:1.6}}),
  pane:flat(0x8fe0d8,{transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide}),clear:flat(0x8fe0d8,{transparent:true,opacity:.06,depthWrite:false,side:T.DoubleSide}),dot:flat(0xff5a34,{glow:3,depthWrite:false,transparent:true})}
 const cover=new Set((look?.on||[]).map(k=>ink[k]))
 const build=k=>{const o={};for(const [part,b] of k.bins){o[part]=[];for(const [key,{p,n,c,uv,ind,src}] of b.bins){const g=new T.BufferGeometry();for(const [a,d,s] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])g.setAttribute(a,new T.Float32BufferAttribute(d,s));g.setIndex(ind);g.computeBoundingSphere()
  if(layer.G_SKIN)g.setAttribute('coat',new T.Float32BufferAttribute(src.map(e=>+cover.has(b.names[e])),1));o[part].push([key,g])}}return o}
 const own=k=>(look?.rare_&&gild(k),k)
 const out={skin,kinds:[build(own(carbine())),build(own(launcher()))],soft:soft&&gfx.on?soft:null};mixwith({});made.set(id,out);return out
}
// Everything solid in one geometry of its own: what a figure far away carries.
export function whole(kind,look=null){
 const {kinds,soft}=make(look),p=[],n=[],c=[],uv=[],ind=[]
 for(const list of Object.values(kinds[kind]))for(const [key,g] of list)if(key==='metal'||key==='poly'){const at=p.length/3,a=g.attributes;p.push(...a.position.array);n.push(...a.normal.array);{const q=a.color.array,w=soft&&a.coat?.array;for(let i=0;i<q.length;i++)c.push(w&&w[i/3|0]?q[i]*soft.toArray()[i%3]:q[i])}uv.push(...a.uv.array);for(const i of g.index.array)ind.push(i+at)}
 const g=new T.BufferGeometry();for(const [k,d,s] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(d,s));g.setIndex(ind);return g
}
// One gun: `far` is the simplified stand-in, `near` the real thing with its moving parts.
export function arm(parent,kind,simple,look=null){
 const root=group(parent);let near=null,far=null,parts={},current,distant=false
 function put(simple,look){
  const {skin,kinds}=make(look);near?.removeFromParent();far?.removeFromParent();near=group(root);far=simple?mesh(root,simple,make().skin.poly,0,0,0):null;parts={};current=look
  for(const [part,list] of Object.entries(kinds[kind])){const g=parts[part]=group(near);for(const [key,geo] of list)mesh(g,geo,skin[key],0,0,0)}
  if(!kind){
   const pane=mesh(near,keep('arm-pane',()=>new T.PlaneGeometry(.043,.041)),skin.pane,0,.1755,-.100);near.pane=pane;near.tints=[skin.pane,skin.clear];pane.rotation.x=.16;pane.renderOrder=3
   const aim=near.aim=group(near),ring=mesh(aim,keep('arm-aim',()=>new T.TorusGeometry(.0052,.00045,5,22)),skin.dot,0,.176,-.0985),dot=mesh(aim,keep('arm-dot',()=>new T.CircleGeometry(.0011,10)),skin.dot,0,.176,-.0980);ring.renderOrder=dot.renderOrder=4
  }
  if(far){near.visible=!distant;far.visible=distant}
 }
 put(simple,look)
 return Object.assign(root,{
  // Another look on the same gun.
  wear(look,simple){if(look!==current)put(simple,look)},
  detail(away){distant=away;if(far){near.visible=!away;far.visible=away}},
  // u is the pilot. A shot throws the bolt back; a reload takes the empty magazine out and brings the next.
  act(u,own=false){
   if(!near.visible)return
   if(!kind){
    // At the eye the lit mark is drawn on the screen itself, and the tint of the glass is fainter.
    const eye=own&&u.scope>.6;near.aim.visible=!eye;near.pane.material=near.tints[+eye]
    const k=clamp(((u.recoil||0)-.30)/.55);parts.bolt.position.z=.030*k
    const t=u.reload>0?1-u.reload/1.25:0,out=t?ease((t-.12)/.20)*(1-ease((t-.56)/.18)):0
    parts.mag.position.set(-.02*out,-.21*out,.02*out);parts.mag.rotation.set(.35*out,0,0);parts.mag.visible=out<.96
    if(u.reload>0&&t>.80&&t<.95)parts.bolt.position.z=.030*Math.sin((t-.80)/.15*Math.PI)
   }else{
    const left=u.reload>0?(u.reload<.75)+(u.reload<.35):u.mag?.[1]??2
    parts.round0.visible=left>0;parts.round1.visible=left>1
   }
  }
 })
}
// Where the left hand is while the magazine changes.
export function reach(u,kind,at){
 if(!(u.reload>0))return at
 const t=1-u.reload/(kind?2.2:1.25),k=ease((t-.02)/.12)*(1-ease((t-.80)/.14))
 const down=kind?0:ease((t-.12)/.20)*(1-ease((t-.56)/.18))
 return at.lerp(kind?v(.04,.12,-.50):v(-.02,-.075-.15*down,-.150+.02*down),k)
}
