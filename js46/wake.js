// What the five monitors show from the press of POWER until the cameras are on: back light, the mark of the unit,
// the self test with a drawing of the very machine one sits in, power, joints, the log; then the picture of the
// cameras, tile by tile. The letters are drawn once, in picture files as fine as the screen. All that moves is
// worked out by the graphics card, so nothing has to be sent to it while the start-up runs.
import {T} from './parts.js'
import {G} from './gfx.js'
import {suits} from './roles.js'
import {scanStart} from './ignition.js'

const SPAN=6 // seconds that the blue channel can name
const MONO='ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace',SANS='"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",system-ui,sans-serif'
// Red holds what is drawn in pale blue, green what is amber, both together are green. Blue holds the moment at
// which a place lights up.
export const ICE='#ff0000',AMBER='#00ff00',GO='#ffff00',MONO_=MONO,SANS_=SANS,dim=(c,k)=>c.replace(/ff/g,Math.round(255*k).toString(16).padStart(2,'0'))
const SIZE=[[1024,1192],[896,1220],[896,1220],[640,756],[640,756]]
export class Page{
 constructor(w,h){const c=this.c=document.createElement('canvas');c.width=this.w=w;c.height=this.h=h;const g=this.g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.textBaseline='alphabetic'}
 when(x,y,w,h,a,b=a){const g=this.g,k=t=>'rgb(0,0,'+Math.round(Math.max(0,Math.min(1,t/SPAN))*255)+')';if(a===b)g.fillStyle=k(a);else{const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,k(a));q.addColorStop(1,k(b));g.fillStyle=q}g.fillRect(x,y,w,h)}
 say(s,x,y,size,c=ICE,{at='left',font=MONO,wide=0,weight=500}={}){
  const g=this.g;g.fillStyle=c;g.font=weight+' '+size+'px '+font;g.textAlign='left';let w=0;const list=wide?[...s]:[s];for(const q of list)w+=g.measureText(q).width+wide;w-=wide
  let X=at==='right'?x-w:at==='center'?x-w/2:x;for(const q of list){g.fillText(q,X,y);X+=g.measureText(q).width+wide}return w
 }
 box(x,y,w,h,c){this.g.fillStyle=c;this.g.fillRect(x,y,w,h)}
 line(x,y,X,Y,c,w=1.5){const g=this.g;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 poly(P,c,w=0){const g=this.g;g.beginPath();for(const [x,y] of P)g.lineTo(x,y);if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}}
 arc(x,y,r,c,w,a=0,b=Math.PI*2){const g=this.g;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
 // A heading over a ruled line, with a small plate for its number.
 head(x,y,w,no,jp,en,t){
  this.when(x-6,y-44,w+12,64,t,t+.22);this.box(x,y-32,44,36,dim(ICE,.85));const g=this.g;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillStyle='rgb(0,0,'+Math.round(t/SPAN*255)+')';g.font='700 25px '+MONO;g.textAlign='center';g.fillText(no,x+22,y-5);g.globalCompositeOperation='lighter';g.textAlign='left'
  const k=this.say(jp,x+58,y-2,30,ICE,{font:SANS,weight:700});this.say(en,x+74+k,y-3,20,dim(ICE,.62),{wide:1.5});this.line(x,y+13,x+w,y+13,dim(ICE,.5),2);for(let i=0;i<=w;i+=w/32)this.line(x+i,y+13,x+i,y+(Math.round(i*32/w)%8?17:21),dim(ICE,.5),1.5)
 }
 map(aniso){const m=new T.CanvasTexture(this.c);m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.anisotropy=aniso;m.colorSpace=T.NoColorSpace;return m}
}
// ---- figures of our own, so that they look the same on every machine: one even stroke with round ends
const STROKE={
 0:'M1.2 5.2C1.2-.3 8.8-.3 8.8 5.2V10.8C8.8 16.3 1.2 16.3 1.2 10.8Z',1:'M2.4 4.2L5.9 1.1V14.9',2:'M1.4 4.9C1.5-.2 8.8-.2 8.8 4.9C8.8 8 5.2 10.2 1.3 14.9H9',3:'M1.6 3.6C2.6.1 8.6.2 8.6 4.3C8.6 6.8 6.6 7.6 4.6 7.6C7 7.6 9 8.7 9 11.2C9 16 1.9 16.1 1.1 12.2',
 4:'M7 14.9V1.1L1 10.9H9.3',5:'M8.4 1.1H2.4L1.8 7.5C3.3 5.9 9 5.6 9 10.4C9 16 2 16 1.2 12.5',6:'M8.2 2.6C5.6-.2 1.2 1.6 1.2 9.4C1.2 16.4 8.9 16.2 8.9 10.6C8.9 5.4 2.4 5.2 1.3 9.6',7:'M1.1 1.1H9L4.2 14.9',
 8:'M5 1.1C.6 1.1.7 7.5 5 7.5C9.3 7.5 9.4 1.1 5 1.1ZM5 7.5C-.4 7.5-.3 14.9 5 14.9C10.3 14.9 10.4 7.5 5 7.5Z',9:'M1.8 13.4C4.4 16.2 8.8 14.4 8.8 6.6C8.8-.4 1.1-.2 1.1 5.4C1.1 10.6 7.6 10.8 8.7 6.4',
 '-':'M2.4 8.2H7.6','%':'M3 1.2C.4 1.2.4 6 3 6S5.6 1.2 3 1.2ZM7.2 10C4.6 10 4.6 14.8 7.2 14.8S9.8 10 7.2 10ZM8.4 1.2L1.8 14.8','/':'M8.4 .6L1.8 15.4','.':'M5 14.6V14.9','°':'M5 1.2C2.4 1.2 2.4 5.6 5 5.6S7.6 1.2 5 1.2Z'}
export const FIGURES=[...'0123456789-%/.°']
export function figure(g,c,x,y,h,color,weight=1.75){const k=h/16;g.save();g.translate(x,y);g.scale(k,k);g.strokeStyle=color;g.lineWidth=weight;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(STROKE[c]));g.restore()}
// Ten figures in a row at the foot of a page, for the numbers that run.
const figures=p=>{const g=p.g,s=p.w/16;p.when(0,p.h-s,p.w,s,0);for(const [i,c] of [...'0123456789.%'].entries())figure(g,c,(i+.5)*s-s*.24,p.h-s*.89,s*.76,ICE,2.1)}
const mark=(p,x,y,s,c,w=0)=>p.poly([[-58,-22],[-18,-22],[0,0],[18,-22],[58,-22],[40,-4],[26,-4],[0,28],[-26,-4],[-40,-4]].map(([a,b])=>[x+a*s,y+b*s]),c,w)

function emblem(q){
 const p=new Page(...SIZE[0]),x=512,y=352
 p.when(0,140,1024,420,.36,.36);mark(p,x,y,2.15,AMBER)
 p.arc(x,y,152,dim(ICE,.5),2);p.arc(x,y,164,dim(ICE,.26),1.5)
 for(let i=0;i<72;i++){const a=i/72*Math.PI*2,r=i%6?170:166,R=i%6?176:184;p.line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*R,y+Math.sin(a)*R,dim(ICE,i%6?.35:.7),i%6?1.5:2.5)}
 for(const s of [-1,1]){p.line(x+s*196,y,x+s*420,y,dim(ICE,.42),1.5);p.box(x+s*(s<0?430:420)-(s<0?0:0),y-5,10,10,dim(AMBER,.9));for(let i=0;i<9;i++)p.line(x+s*(214+i*24),y-(i%4?4:9),x+s*(214+i*24),y,dim(ICE,.42),1.5)}
 p.say('第七機動隊',x-404,y-16,27,ICE,{font:SANS,weight:700});p.say('07TH MOBILE UNIT',x-404,y+30,18,dim(ICE,.7),{wide:1})
 p.say('機体制御系',x+404,y-16,27,ICE,{at:'right',font:SANS,weight:700});p.say('MCS-7  REV 4.11',x+404,y+30,18,dim(ICE,.7),{at:'right',wide:1})
 p.when(0,560,1024,100,.62,.95);p.say('I.S.D.F.',x,596,62,ICE,{at:'center',weight:700,wide:14});p.say('INTEGRATED SELF DEFENSE FORCE',x,632,19,dim(ICE,.72),{at:'center',wide:5})
 const L=[['BOOT ROM','CHECKSUM 7A3F','OK'],['CORE 0-7','8 / 8 ONLINE','OK'],['MEMORY','65536 BLOCKS','OK'],['PILOT KEY','ACCEPTED','OK']]
 for(const [i,[a,b,c]] of L.entries()){const X=i<2?56:640,Y=664+i%2*28;p.when(X-6,Y-20,360,27,.42+i*.16,.52+i*.16);p.say(a,X,Y,17,dim(ICE,.8));p.say(b,X+122,Y,17,dim(ICE,.55));p.say(c,X+320,Y,17,GO,{weight:700})}
 // Out of sight behind the console: the plate that names the cameras, lent to the front monitor later.
 p.when(0,800,1024,220,0);p.say('主カメラ接続',512,872,58,ICE,{at:'center',font:SANS,weight:700,wide:8});p.say('MAIN CAMERA  LINK ESTABLISHED',512,914,25,ICE,{at:'center',wide:4});p.box(200,934,624,3,dim(ICE,.7));p.say('EO / IR   60 FPS   GAIN AUTO   FOCUS LOCK',512,968,20,GO,{at:'center',wide:2})
 figures(p);return p
}
const TESTS=[['光学','OPTICS',512,336],['主電源','MAIN BUS',508,408],['冷却','COOLANT',538,392],['姿勢','GYRO',512,456],['右腕','R. ARM',432,420],['左腕','L. ARM',592,420],['右脚','R. LEG',468,572],['左脚','L. LEG',556,572],['推進','THRUST',488,386],['火器','FCS',428,484],['通信','DATALINK',528,318]]
export const testAt=i=>1.92+i*.135
function check(q){
 const p=new Page(...SIZE[0]),t=1.70
 p.when(0,140,1024,78,t,t+.12);p.say(q.id,40,182,38,ICE,{weight:700});p.say(q.name,166,181,24,dim(ICE,.8),{wide:3});p.say(q.jp,330,181,22,AMBER,{font:SANS,weight:700});p.say('起動診断',984,182,28,ICE,{at:'right',font:SANS,weight:700});p.say('SYSTEM CHECK',860,181,19,dim(ICE,.65),{at:'right',wide:2})
 p.line(40,198,984,198,dim(ICE,.6),2);p.box(40,206,944,9,dim(ICE,.16));for(let i=0;i<=40;i++)p.line(40+i*23.6,198,40+i*23.6,i%10?194:189,dim(ICE,.55),1.5)
 // side view with its measures
 p.when(30,222,270,500,t+.15,t+.55)
 p.line(72,318,72,652,dim(ICE,.5),1.5);for(const y of [318,652]){p.line(62,y,212,y,dim(ICE,.34),1.2);p.poly([[72,y],[68,y+(y<400?11:-11)],[76,y+(y<400?11:-11)]],dim(ICE,.8))}
 p.say('全高',44,262,18,dim(ICE,.7),{font:SANS});p.say(q.height.toFixed(1)+' m',92,263,24,ICE,{weight:700});p.say('重量',44,294,18,dim(ICE,.7),{font:SANS});p.say(q.mass.toFixed(1)+' t',92,295,24,ICE,{weight:700})
 p.say('側面',236,342,17,dim(ICE,.6),{font:SANS});p.say('SIDE',236,362,14,dim(ICE,.45))
 // marks round the front view
 p.when(300,222,410,18,t+.1,t+.3);for(const [x,y,a,b] of [[322,236,1,1],[702,236,-1,1],[322,700,1,-1],[702,700,-1,-1]]){p.line(x,y,x+a*26,y,dim(ICE,.8),2.5);p.line(x,y,x,y+b*26,dim(ICE,.8),2.5)}
 // what is tested, with a line to the place it sits in
 for(const [i,[jp,en,x,y]] of TESTS.entries()){
  const Y=258+i*39,a=testAt(i);p.when(716,Y-25,274,33,a-.10,a+.02);p.say(jp,732,Y,21,ICE,{font:SANS,weight:700});p.say(en,806,Y-1,16,dim(ICE,.6),{wide:1});p.line(732,Y+9,984,Y+9,dim(ICE,.2),1.2)
  p.when(930,Y-25,60,33,0);p.box(938,Y-19,46,23,dim(GO,.92));const g=p.g;g.globalCompositeOperation='source-over';g.fillStyle='rgb(0,0,'+Math.round(a/SPAN*255)+')';g.font='700 18px '+MONO;g.textAlign='center';g.fillText('OK',961,Y-1);g.textAlign='left';g.fillRect(930,Y-25,8,33);g.fillRect(984,Y-25,6,33);g.fillRect(938,Y-25,46,6);g.fillRect(938,Y+4,46,4);g.globalCompositeOperation='lighter'
  p.line(938,Y+9,984,Y+9,dim(ICE,.2),1.2)
 }
 figures(p);return p
}
// The lines from the list to the machine are drawn by the card, for they cross the drawing.
const leads=()=>TESTS.map(([,,x,y],i)=>new T.Vector4(x,y,258+i*39-8,testAt(i)))
function power(q){
 const p=new Page(...SIZE[1]);p.head(48,120,800,'01','主機起動','MAIN POWER UNIT',.45)
 const x=398,y=378;p.when(150,160,500,440,.55,.75);for(let i=0;i<=60;i++){const a=Math.PI*(.75+1.5*i/60),b=i%6===0,r=b?176:184;p.line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*200,y+Math.sin(a)*200,i>=54?AMBER:dim(ICE,b?.9:.5),b?3.5:2);if(b)p.say(''+i*2,x+Math.cos(a)*224,y+Math.sin(a)*224+7,20,dim(ICE,.7),{at:'center'})}
 p.say('出力',x,y+66,24,dim(ICE,.75),{at:'center',font:SANS,weight:700});p.say('REACTOR OUTPUT %',x,y+150,18,dim(ICE,.6),{at:'center',wide:1})
 const R=[['母線 A','28.4 kV'],['母線 B','28.4 kV'],['蓄電器','CHARGED'],['炉心温度','1180 K'],['冷却圧','6.2 MPa'],['遮蔽','NOMINAL']]
 for(const [i,[a,b]] of R.entries()){const Y=206+i*64,t=.8+i*.3;p.when(662,Y-32,198,62,t,t+.12);p.say(a,672,Y-6,19,dim(ICE,.8),{font:SANS,weight:700});p.say(b,848,Y+18,23,i===3?AMBER:GO,{at:'right',weight:700});p.line(672,Y+27,848,Y+27,dim(ICE,.22),1.5)}
 for(const [i,[a,b]] of [['電圧','VOLTAGE'],['電流','CURRENT'],['振動','VIBRATION']].entries()){const Y=640+i*150;p.when(40,Y-30,816,146,.7+i*.18,.95+i*.18);p.say(a,48,Y-4,21,ICE,{font:SANS,weight:700});p.say(b,104,Y-5,16,dim(ICE,.55),{wide:1.5});p.say(['400 Hz','12.6 kA','0.02 G'][i],848,Y-5,18,GO,{at:'right'})
  p.box(48,Y+6,800,104,dim(ICE,.05));for(let k=0;k<=16;k++)p.line(48+k*50,Y+6,48+k*50,Y+110,dim(ICE,k%4?.10:.22),1.2);for(let k=0;k<=4;k++)p.line(48,Y+6+k*26,848,Y+6+k*26,dim(ICE,k%2?.10:.22),1.2)}
 figures(p);return p
}
const JOINTS=[['首','NECK'],['右肩','SHOULDER R'],['左肩','SHOULDER L'],['右肘','ELBOW R'],['左肘','ELBOW L'],['腰','WAIST'],['右股','HIP R'],['左股','HIP L'],['右膝','KNEE R'],['左膝','KNEE L'],['右足首','ANKLE R'],['左足首','ANKLE L'],['背部','BACK PACK']]
function joints(q){
 const p=new Page(...SIZE[2]);p.head(48,120,800,'02','駆動系','ACTUATOR CHECK',.55)
 p.when(40,140,816,48,.7);p.say('部位',52,176,18,dim(ICE,.6),{font:SANS});p.say('応答',342,176,18,dim(ICE,.6),{font:SANS});p.say('TORQUE',612,176,15,dim(ICE,.55),{at:'right',wide:1});p.say('判定',628,176,18,dim(ICE,.6),{font:SANS})
 for(const [i,[a,b]] of JOINTS.entries()){const Y=222+i*62,t=.85+i*.17;p.when(40,Y-34,296,60,t,t+.1);p.say(('0'+(i+1)).slice(-2),52,Y,18,dim(ICE,.5));p.say(a,92,Y,25,ICE,{font:SANS,weight:700});p.say(b,186,Y-1,17,dim(ICE,.62),{wide:1})
  p.when(336,Y-34,212,60,t);p.box(342,Y-12,200,9,dim(ICE,.13));for(let k=0;k<=10;k++)p.line(342+k*20,Y+2,342+k*20,Y+(k%5?6:10),dim(ICE,.4),1.5)
  p.when(548,Y-34,308,60,t+.42);p.say((i*37%23+64)+'.'+i*7%10,612,Y,19,ICE,{at:'right'});p.say('良',632,Y+1,22,GO,{font:SANS,weight:700});p.say(['LOCK','SYNC','ZERO'][i%3],676,Y-1,16,dim(ICE,.5),{wide:1});p.line(52,Y+21,848,Y+21,dim(ICE,.13),1.2)}
 figures(p);return p
}
function log(q){
 const p=new Page(...SIZE[3]),L=['LOADER  STAGE 2','BUS A   LOCK 400 HZ','BUS B   LOCK 400 HZ','SHIELD  FIELD STABLE','PUMP 1  2140 RPM','PUMP 2  2138 RPM','SERVO   ZERO SET','GYRO X  +0.02','GYRO Y  -0.01','GYRO Z  +0.00','HATCH   SEALED','CABIN   101.3 KPA','OXYGEN  21.0 %','SEAT    LOCKED','HARNESS TENSION OK','FCS     '+q.id+' TABLE','ARMS    SAFE','RADIO   CH 07','IFF     CODE SET','OPTICS  WARM UP','MAIN CAMERA READY','ALL SYSTEMS READY']
 p.when(30,30,580,50,.4,.6);p.say('起動記録',40,64,24,ICE,{font:SANS,weight:700});p.say('BOOT LOG',152,63,17,dim(ICE,.6),{wide:1.5});p.line(40,78,600,78,dim(ICE,.5),2)
 for(const [i,s] of L.entries()){const Y=112+i*28,t=.55+i*.128;p.when(30,Y-21,580,28,t,t+.1);p.say((t*1000+7120|0)+'',40,Y,16,dim(ICE,.42));p.say(s,112,Y,18,i>19?GO:dim(ICE,.9));p.say('OK',600,Y,17,GO,{at:'right',weight:700})}
 return p
}
function store(q){
 const p=new Page(...SIZE[4]);p.when(30,30,580,50,.5,.7);p.say('記憶領域',40,64,24,ICE,{font:SANS,weight:700});p.say('MEMORY MAP',152,63,17,dim(ICE,.6),{wide:1.5});p.line(40,78,600,78,dim(ICE,.5),2)
 let r=q.mass*7919;const rnd=()=>(r=r*16807%2147483647)/2147483647
 for(let i=0;i<13;i++){const Y=476+i*21,t=.7+i*.2;p.when(30,Y-16,580,21,t,t+.18);let s='';for(let k=0;k<8;k++)s+=(rnd()*65536|0).toString(16).toUpperCase().padStart(4,'0')+' ';p.say((i*64).toString(16).toUpperCase().padStart(4,'0'),40,Y,16,dim(AMBER,.8));p.say(s,110,Y,16,dim(ICE,.62))}
 return p
}

const GLSL=`uniform sampler2D tA;uniform sampler2D tB;uniform sampler2D tDraft;uniform float uT;uniform float uScan;uniform float uClock;uniform float uKind;uniform float uDrawn;uniform vec2 uPx;uniform vec3 uIce;uniform vec4 uLead[11];
 float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
 vec3 tone(vec2 c){float m=min(c.r,c.g);return uIce*(c.r-m)+vec3(1.,.70,.24)*(c.g-m)+vec3(.36,1.,.70)*m;}
 // Four samples of a page a quarter of a pixel apart, and a far coarser one for the glow round the letters.
 vec3 leaf(sampler2D t,vec2 u,vec2 x,vec2 y){vec2 X=x*.6,Y=y*.6;
  vec3 a=textureGrad(t,u+x*.125+y*.375,X,Y).rgb,b=textureGrad(t,u-x*.375+y*.125,X,Y).rgb,c=textureGrad(t,u+x*.375-y*.125,X,Y).rgb,d=textureGrad(t,u-x*.125-y*.375,X,Y).rgb;return (a+b+c+d)*.25;}
 float seen_(float b,float T){float t=b*${SPAN.toFixed(1)};return smoothstep(t-.012,t+.03,T);}
 vec3 lay(sampler2D t,vec2 u,vec2 x,vec2 y,float T){vec3 p=leaf(t,u,x,y),q=textureLod(t,u,4.6).rgb;float s=textureLod(t,u,0.).b*${SPAN.toFixed(1)};
  return tone(p.rg)*seen_(p.b,T)*(1.+1.5*exp(-max(0.,T-s)*8.)*step(.03,s))+tone(q.rg)*min(seen_(q.b,T-.05),smoothstep(s-.02,s+.10,T))*.42;}
 float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
 float ln(float d,float w,float W){return clamp((w-d)/W+.5,0.,1.);}
 float bx(vec2 p,vec4 r,float W){vec2 d=max(r.xy-p,p-r.zw);return clamp(.5-max(d.x,d.y)/W,0.,1.);}
 // A running number from the figures at the foot of the page.
 float num(sampler2D t,vec2 q,vec2 at,float size,float n,vec2 x,vec2 y){vec2 c=(q-at)/size;float k=floor(c.x/.62);if(c.y<0.||c.y>1.||k< -3.||k>0.)return 0.;float e=pow(10.,-k);if(k<0.&&n<e)return 0.;
  float f=mod(floor(n/e+.0005),10.),w=1./16.;vec2 u=vec2((f+.5)*w+(c.x-(k+.5)*.62)*w,1.-(uPx.y-uPx.x*w*(1.-c.y))/uPx.y);return textureGrad(t,u,x*uPx.x*w/size*.8,y*uPx.x*w/size*.8).r;}
 float wave(float i,float x,float t){return i<.5?sin(x*.045-t*9.)*.72+.08*sin(x*.19+t*3.):i<1.5?.62*sin(x*.045-t*9.+2.1)+.24*sin(x*.135-t*27.):(.5+.4*sin(x*.011+t))*sin(x*.31-t*31.)*sin(x*.087+t*7.)*.9;}
 vec4 monitor(vec2 uv){
  vec2 dx=dFdx(uv),dy=dFdy(uv),q=vec2(uv.x,1.-uv.y)*uPx;float W=max(.6,.5*(length(dx*uPx)+length(dy*uPx))),T=uT-(uKind<.5?0.:uKind<2.5?.07:.13),A=1.;vec3 e=vec3(0.);if(T<0.)return vec4(0.,0.,0.,1.);
  // Back light: a bright line opens to the height of the glass, and a trace of light stays in the black.
  float up=smoothstep(.10,.34,T),y0=abs(uv.y-.5)*2.,x0=abs(uv.x-.5)*2.,wide=smoothstep(0.,.16,T);vec2 rim=min(uv,1.-uv);
  e+=uIce*(.020+.030*exp(-min(rim.x,rim.y)*16.)+.012*h2(floor(q*.5)+floor(uClock*30.)))*up;
  if(T<.5){float o=mix(.004,1.3,up*up);e+=uIce*step(x0,wide)*(exp(-y0/o*3.)*(1.-smoothstep(.16,.46,T))*(.35+.65*(1.-up))+exp(-y0*260.)*(1.-up)+.24*smoothstep(.06,.18,T)*(1.-smoothstep(.20,.48,T))*(1.-.5*rim.y));}
  if(uKind<.5){
   float turn=1.68,g=smoothstep(turn-.10,turn,T)*(1.-smoothstep(turn,turn+.13,T));vec2 u=uv;float row=floor(uv.y*46.);u.x+=(h2(vec2(row,floor(uClock*40.)))-.5)*.09*g*step(.45,h2(vec2(row*3.1,floor(uClock*24.))));
   if(T<turn){float live=step(q.y,760.);e+=lay(tA,u,dx,dy,T)*live*(1.-.6*g);
    // The ring round the mark closes while the core loads.
    vec2 c=q-vec2(512.,352.);float r=length(c),a=atan(c.x,-c.y)/6.2831853+.5,k=smoothstep(.40,1.52,T);e+=vec3(1.,.70,.24)*ln(abs(r-158.),3.6,W)*step(a,k)*up;e+=vec3(1.,.70,.24)*exp(-abs(r-158.)*.09)*.22*step(a,k)*up;
    float s=fract(T*.8);e+=uIce*.5*ln(abs(r-194.),1.2,W)*smoothstep(.80,1.,fract(a-s))*smoothstep(.36,.46,T);}
   else{float live=step(q.y,760.);e+=lay(tB,u,dx,dy,T)*live*(1.-.5*g);
    float d=clamp((T-1.72)/1.62,0.,1.);d=floor(d*60.)/60.*.35+d*.65;e+=vec3(1.,.70,.24)*bx(q,vec4(40.,206.,40.+944.*d,215.),W);e+=vec3(1.,.70,.24)*exp(-length((q-vec2(40.+944.*d,210.))*vec2(.6,1.))*.10)*.8*step(d,.999);
    e+=uIce*num(tB,q,vec2(478.,222.),34.,floor(d*100.+.5),dx,dy)*step(q.x,530.)*0.;
    if(uDrawn>.5){
     // The machine itself, in outline. It is laid down from the feet up, and what has been tested fills with light.
     vec4 F=vec4(324.,240.,700.,710.),D=vec4(100.,315.,260.,655.);vec2 a=(q-F.xy)/(F.zw-F.xy),b=(q-D.xy)/(D.zw-D.xy);
     float rise=1.-clamp((T-1.80)/.62,0.,1.)*1.06,fill=1.-clamp((T-2.05)/1.15,0.,1.)*1.06;
     if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.){vec4 m=textureGrad(tDraft,vec2(a.x*.6,1.-a.y),dx*uPx.x/376.*.6*.8,dy*uPx.y/470.*.8);float s=smoothstep(rise-.004,rise+.01,a.y),f=smoothstep(fill-.002,fill+.02,a.y);
      e+=uIce*(m.r*(.75+.55*f)+m.g*(.035+.30*f)*(.82+.18*step(.5,fract(q.y*.25))))*s;e+=uIce*(exp(-abs(a.y-rise)*150.)*.9*(m.a*.7+.18))*step(.0,rise);e+=vec3(.36,1.,.70)*exp(-max(0.,a.y-fill)*26.)*step(fill,a.y)*step(0.,fill)*m.a*.55;}
     if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){vec4 m=textureGrad(tDraft,vec2(.6+b.x*.4,1.-b.y),dx*uPx.x/160.*.4*.8,dy*uPx.y/340.*.8);float s=smoothstep(rise-.004,rise+.01,b.y);e+=uIce*(m.r*.85+m.g*.10)*s;}
    }
    if(q.x>404.&&q.y<700.)for(int i=0;i<11;i++){vec4 l=uLead[i];float k=T-l.w;if(k<-.12)continue;float o=smoothstep(-.12,.0,k),hot=exp(-max(0.,k)*5.);vec2 A0=vec2(724.,l.z),B0=vec2(706.,l.z),C0=l.xy;
     float s=min(seg(q,A0,B0),seg(q,B0,mix(B0,C0,o)));e+=mix(uIce*.16,vec3(1.,.70,.24)*.9,hot)*ln(s,1.,W);float r=length(q-C0);e+=mix(vec3(.36,1.,.70)*.75,vec3(1.,.70,.24)*1.3,hot)*(ln(abs(r-6.-16.*hot),1.4,W)+ln(r,2.6,W))*step(.0,k);}
   }
  }else if(uKind<1.5){
   e+=lay(tA,uv,dx,dy,T)*step(q.y,1150.);float n=clamp((T-.75)/2.3,0.,1.);n=1.-pow(1.-n,2.2);n*=1.-.05*sin(T*21.)*exp(-T*.9);vec2 c=q-vec2(398.,378.);float r=length(c),a=atan(c.x,-c.y)/6.2831853+.5;a=(a-.125)/.75;
   vec3 hue=mix(uIce,vec3(1.,.70,.24),smoothstep(.86,.95,a));float in_=step(0.,a)*step(a,n)*up;e+=hue*ln(abs(r-158.),11.,W)*in_*(.62+.38*step(.16,fract(a*60.)));e+=hue*exp(-abs(r-158.)*.05)*.20*in_;e+=uIce*.10*ln(abs(r-158.),11.,W)*step(0.,a)*step(a,1.)*smoothstep(.55,.65,T);
   e+=uIce*num(tA,q,vec2(412.,314.),100.,floor(n*100.+.5),dx,dy)*up*step(.7,T);
   for(int i=0;i<3;i++){float I=float(i),Y=640.+I*150.+58.;if(q.x<48.||q.x>848.||abs(q.y-Y)>52.)continue;float k=smoothstep(.9+I*.18,1.5+I*.18,T),amp=44.*k,y=wave(I,q.x,uClock),y2=wave(I,q.x+1.5,uClock),d=abs((q.y-Y)+y*amp)/sqrt(1.+pow((y2-y)/1.5*amp,2.)),head=fract(uClock*.42)*800.+48.,age=fract((head-q.x)/800.);
    vec3 h=i==2?vec3(1.,.70,.24):uIce;e+=h*(ln(d,1.7,W)+exp(-d*.22)*.22)*(.35+.65*exp(-age*2.2))*step(.7,T);}
  }else if(uKind<2.5){
   e+=lay(tA,uv,dx,dy,T)*step(q.y,1150.);float k=floor((q.y-188.)/62.);if(k>=0.&&k<13.){float Y=222.+k*62.,t=.85+k*.17,v=.55+.4*h2(vec2(k,7.)),s=clamp((T-t)/.40,0.,1.),z=v*(1.-pow(1.-s,3.))*(1.+.35*sin(s*9.)*(1.-s)),b=bx(q,vec4(342.,Y-12.,342.+200.*z,Y-3.),W);
    e+=mix(vec3(1.,.70,.24),uIce,smoothstep(.75,1.,s))*b*(.45+.35*step(.25,fract((q.x-342.)/8.)))*step(t,T);e+=uIce*ln(abs(q.x-342.-200.*v),1.4,W)*step(abs(q.y-Y+7.5),11.)*step(t,T);}
  }else if(uKind<3.5){e+=lay(tA,uv,dx,dy,T);}
  else{e+=lay(tA,uv,dx,dy,T);vec2 c=(q-vec2(40.,100.))/vec2(560./28.,340./17.),i=floor(c),f=abs(fract(c)-.5);if(c.x>0.&&c.y>0.&&c.x<28.&&c.y<17.){float o=(i.y*28.+i.x)/476.,on=smoothstep(0.,.08,(T-.8)/2.2-o+.05*h2(i)),r=h2(i+3.),w=max(W/20.,.02);float b=clamp((.40-max(f.x,f.y))/w+.5,0.,1.);e+=mix(uIce*.10,r>.86?vec3(1.,.70,.24)*.8:r>.55?uIce*.70:uIce*.32,on)*b*up;e+=uIce*b*exp(-abs((T-.8)/2.2-o)*60.);}}
  // The cameras: tile after tile lets the picture through, from the middle outwards, first pale and ruled, then clear.
  if(uScan>-.12){
   vec2 n=vec2(22.,floor(22.*uPx.y/uPx.x)),c=uv*n,i=floor(c),f=abs(fract(c)-.5);float r=length(((i+.5)/n-vec2(.5,.62))*vec2(1.,uPx.y/uPx.x))/.95,at=.02+.34*r+.13*h2(i),k=(uScan-at)/.12,got=clamp(k,0.,1.),lock=smoothstep(.60,.92,uScan);got*=got*(3.-2.*got);
   e*=1.-got;float fz=h2(floor(q/3.)+floor(uClock*48.)*7.);e+=uIce*(.10+.34*fz)*smoothstep(-1.1,0.,k)*(1.-got);
   float edge=smoothstep(.5-1.6*W*n.x/uPx.x,.5,max(f.x,f.y));e+=uIce*(edge*.75+.22)*exp(-max(0.,k-.4)*1.5)*step(0.,k)*(1.-lock);
   A=1.-got*(.60+.40*lock);e+=uIce*got*(1.-lock)*(.075+.045*step(.5,fract(q.y*.125))+.05*fz);
   float sweep=uv.y-1.+uScan*1.12;e+=uIce*exp(-abs(sweep)*uPx.y*.16)*.55*(1.-lock);
   if(uKind<.5){vec2 m=q-vec2(512.,430.);float z=smoothstep(.05,.46,uScan),fade=smoothstep(.10,.18,uScan)*(1.-smoothstep(.78,.94,uScan)),R=mix(300.,92.,z*z*(3.-2.*z)),sq=max(abs(m.x),abs(m.y)*1.18);
    float br=ln(abs(sq-R),2.2,W)*step(R*.62,min(abs(m.x),abs(m.y)*1.18));e+=mix(uIce,vec3(.36,1.,.70),step(.46,uScan))*(br*1.2+ln(abs(m.y),1.,W)*step(R*1.15,abs(m.x))*step(abs(m.x),R*1.5)+ln(abs(m.x),1.,W)*step(R*1.0,abs(m.y))*step(abs(m.y),R*1.3))*fade;
    vec2 p=vec2(q.x,(q.y-210.)/.62+800.);p.x=(q.x-512.)/.62+512.;if(p.y>806.&&p.y<1000.&&p.x>0.&&p.x<1024.){vec3 l=leaf(tA,vec2(p.x,uPx.y-p.y)/uPx,dx/.62,dy/.62);float o=smoothstep(.30,.36,uScan)*(1.-smoothstep(.80,.94,uScan))*(uScan<.44?step(.35,fract(uScan*26.)):1.);e+=tone(l.rg)*o;}}
  }
  e=max(e,0.);float top=max(e.r,max(e.g,e.b));e*=(top>1.?(1.+.22*(1.-1./top))/top:1.);return vec4(e,A);}`

// Objects as a drawing: edges in red, a little shade in green, their shape in alpha. Each view is
// [object, left edge, width, eye, target, up, half height]; the views stand side by side in one picture.
export function trace(renderer,views,W,H,into=null){
 const near_=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,vertexShader:'out vec3 n;out float z;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'precision highp float;in vec3 n;in float z;out vec4 O;void main(){vec3 q=normalize(n);O=vec4(gl_FrontFacing?q:-q,z);}'})
 const a=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),b=into||new T.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4})
 const target=renderer.getRenderTarget(),auto=renderer.autoClear,colour=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 renderer.autoClear=true;renderer.setClearColor(0,0);a.scissorTest=false;renderer.setRenderTarget(a);renderer.clear();a.scissorTest=true
 for(const [root,x,w,eye,to,up,half] of views){
  const hold=new T.Scene(),home=root.parent,at=home?home.children.indexOf(root):-1,p=root.position.clone(),r=root.quaternion.clone(),seen=root.visible,undo=[]
  const show=o=>{const m=o.material;undo.push([o,o.layers.mask,o.frustumCulled,o.visible]);o.layers.mask|=1;o.frustumCulled=false;if(o.isMesh&&(Array.isArray(m)||m?.transparent||m?.blending===T.AdditiveBlending)||o.isSprite)o.visible=false;for(const c of o.children)if(c.visible)show(c)}
  hold.add(root);root.position.set(0,0,0);root.quaternion.identity();root.visible=true;show(root);root.updateMatrixWorld(true);hold.overrideMaterial=near_
  const m=w/H*half,cam=new T.OrthographicCamera(-m,m,half,-half,.5,200);cam.position.set(...eye);cam.up.set(...up);cam.lookAt(...to);cam.updateMatrixWorld();a.viewport.set(x,0,w,H);a.scissor.set(x,0,w,H);renderer.setRenderTarget(a);renderer.render(hold,cam)
  for(const [o,mask,cull,v] of undo.reverse()){o.layers.mask=mask;o.frustumCulled=cull;o.visible=v}
  root.position.copy(p);root.quaternion.copy(r);root.visible=seen
  if(home){home.add(root);home.children.splice(home.children.indexOf(root),1);home.children.splice(at,0,root);root.updateMatrixWorld(true)}else hold.remove(root)
 }
 const line=new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{t:{value:a.texture}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;uniform sampler2D t;out vec4 O;vec4 g(ivec2 p){return texelFetch(t,clamp(p,ivec2(0),ivec2(${W-1},${H-1})),0);}
  void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=g(p);float in_=step(.25,c.a),e=0.,rim=0.;for(int i=0;i<8;i++){ivec2 d=ivec2(i%3-1,i/3-1);if(i==4)d=ivec2(1,1);vec4 q=g(p+d);float s=step(.25,q.a);rim=max(rim,abs(s-in_));if(s*in_>.5){e=max(e,smoothstep(.22,.55,1.-dot(q.xyz,c.xyz)));e=max(e,smoothstep(.22,.6,abs(q.a-c.a)-.1*(1.-abs(c.z))));}}
  float l=in_*clamp(dot(c.xyz,normalize(vec3(-.45,.7,.55)))*.5+.5,0.,1.);O=vec4(max(e*.8,rim),l*l,0.,in_);}`})
 const s2=new T.Scene(),quad=new T.Mesh(flatQuad,line);quad.frustumCulled=false;s2.add(quad);renderer.setRenderTarget(b);renderer.render(s2,new T.Camera())
 renderer.setRenderTarget(target);renderer.autoClear=auto;renderer.setClearColor(colour,alpha);a.dispose();near_.dispose();line.dispose();return b
}
// The panels in the order in which the cockpit makes them: front, left, far left, right, far right.
const KIND=[0,1,3,2,4],flatQuad=new T.PlaneGeometry(2,2)
export function wake(panels){
 const none=new T.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true
 const tint=new T.Color(.80,.96,1),plain={value:0},drawn={value:0},draftMap={value:none},clock={value:0},lead={value:leads()}
 const set=panels.map((w,i)=>({tA:{value:none},tB:{value:none},tDraft:draftMap,uT:{value:-1},uScan:{value:-1},uClock:clock,uKind:{value:KIND[i]},uDrawn:drawn,uPx:{value:new T.Vector2(...SIZE[KIND[i]])},uIce:{value:tint},uLead:lead}))
 // Inside the picture the glass hides what is behind it and lends its light to the frames round it. The pipeline
 // lays the sharp version over it (`screen`), as it does with the instruments.
 for(const [i,w] of panels.entries()){
  w.o.material=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...set[i],gExpo:G.gExpo,uPlain:plain},transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:'out vec2 vM;void main(){vM=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'precision highp float;precision highp sampler2D;in vec2 vM;layout(location=0) out highp vec4 O;layout(location=1) out highp vec4 N;layout(location=2) out highp vec4 M;uniform sampler2D gExpo;uniform float uPlain;'+GLSL+`
   // Under the sharp version a rough one will do: it only has to shine on what stands round the glass.
   vec4 rough(vec2 u){vec3 p=uKind<.5&&uT>1.68?textureLod(tB,u,2.5).rgb:textureLod(tA,u,2.5).rgb;return vec4(tone(p.rg)*seen_(p.b,uT)+uIce*.02,1.);}
   void main(){N=vec4(0.);M=vec4(0.);vec4 q=uPlain>.5&&uScan<-.12&&uT>.5?rough(vM):monitor(vM);`+'O=vec4(pow(min(q.rgb,vec3(1.6)),vec3(2.2))*1.1/max(1e-4,textureLod(gExpo,vec2(.5),0.).r),q.a);}'})
  w.screen={glsl:GLSL,uniforms:set[i]};w.o.userData.shadow=false
 }
 let role=-1,maps=[],plan=null,drawnFor=null
 const drop=()=>{for(const m of maps)m.dispose();maps=[];role=-1;for(const u of set)u.tA.value=u.tB.value=none}
 return {
  drop,get ready(){return role>=0},under(on){plain.value=on?1:0},
  tint(c){tint.set(c||'#ffffff');tint.r=tint.r*.5+.32;tint.g=tint.g*.5+.47;tint.b=tint.b*.5+.51},
  // The pages for one machine. Letters by the thousand: done while a curtain is down.
  pages(n,renderer=null){
   if(role!==n){for(const m of maps)m.dispose();role=n;const q=suits[n],k=8,all=[emblem,check,power,joints,log,store].map(f=>f(q).map(k));maps=all;set[0].tA.value=all[0];set[0].tB.value=all[1];for(let i=1;i<5;i++)set[i].tA.value=all[KIND[i]+1]}
   if(renderer)for(const m of maps)renderer.initTexture(m)
  },
  stale:key=>drawnFor!==key,
  // The machine from the front and from its left side.
  draft(renderer,root,key){plan=trace(renderer,[[root,0,720,[0,9.4,-60],[0,9.4,0],[0,1,0],10.5],[root,720,480,[-60,9.4,0],[0,9.4,0],[0,1,0],10.5]],1200,900,plan);draftMap.value=plan.texture;drawn.value=1;drawnFor=key},
  get plan(){return draftMap},
  step(boot,time){clock.value=time%97;for(const [i,u] of set.entries()){u.uT.value=boot;u.uScan.value=boot-scanStart[i]}}
 }
}
