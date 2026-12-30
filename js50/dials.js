// The instruments of the cockpit. What stands still (scales, letters, frames) is drawn once, finer than any phone
// can show it; what moves (hands, bars, numbers, the sweep of the radar) is worked out by the graphics card for every
// pixel, straight at the size of the screen. Nothing is sent to the card while the machine is under way.
import {T,TAU,clamp,v} from './parts.js'
import {G} from './gfx.js'
import {suits,weaponFor} from './roles.js'
import {Page,trace,figure,FIGURES,ICE,AMBER,GO,dim,MONO_ as MONO,SANS_ as SANS} from './wake.js'

const RED='#0000ff',W=2048,H=1700
// name: [where on the sheet, how large], in the order of `uKind`
const SHEET={boost:[0,0,640,564],heat:[640,0,640,564],stats:[1280,0,512,571],radar:[0,580,512,512],guard:[520,580,480,201],rack:[1010,580,640,175],nav:[520,790,800,181],fcs:[520,980,800,181],night:[1330,790,400,135],view:[1330,930,400,135],exit:[1330,1070,400,135]}
const NAMES=Object.keys(SHEET),WORDS=['地上','飛行中','加速中','点検中','冷却中','正常','防御中','危険','修理中','迷彩中','損傷','装填中','射撃可','攻撃可','構え中'],WORD_Y=1230,TITLE_Y=1350,NUM_Y=1430,BEAR_Y=1630
const word=s=>WORDS.indexOf(s)

const figures=(g,s,x,y,h,color,weight)=>{for(const c of ''+s){figure(g,c,x,y,h,color,weight);x+=h*.70}return x}

// ---- the sheet
function paint(role){
 const p=new Page(W,H),g=p.g,q=suits[role],cell=(name,f)=>{const [x,y,w,h]=SHEET[name];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()}
 // A frame with cut corners just inside the glass.
 const frame=(w,h,c=dim(ICE,.30),m=9,k=22)=>{p.poly([[m+k,m],[w-m,m],[w-m,h-m-k],[w-m-k,h-m],[m,h-m],[m,m+k],[m+k,m]],c,2);p.poly([[m,m+k-7],[m,m],[m+k-7,m]],dim(ICE,.75),3);p.poly([[w-m,h-m-k+7],[w-m,h-m],[w-m-k+7,h-m]],dim(ICE,.75),3)}
 const plate=(x,y,jp,en)=>{const w=p.say(jp,x,y,33,ICE,{font:SANS,weight:700});p.say(en,x+w+14,y-1,23,dim(ICE,.62),{wide:2,weight:600})}
 const dial=(jp,en,hot)=>cell(jp==='推力'?'boost':'heat',(w,h)=>{
  const l=hot?40:66,r=w-(hot?72:52);frame(w,h);plate(l,54,jp,en);p.say(q.id,r,52,24,dim(ICE,.55),{at:'right',weight:600});p.line(l,70,r,70,dim(ICE,.28),2)
  const x=320,y=304,R=182;p.arc(x,y,R+9,dim(ICE,.42),2,Math.PI*.80,Math.PI*2.20);p.arc(x,y,R-47,dim(ICE,.22),1.5,Math.PI*.80,Math.PI*2.20)
  for(let i=0;i<=50;i++){const a=Math.PI*(.80+1.40*i/50),b=i%10===0,alarm=hot?i>=45:i<=7,r0=R+13,r1=R+(b?31:i%5?20:25);p.line(x+Math.cos(a)*r0,y+Math.sin(a)*r0,x+Math.cos(a)*r1,y+Math.sin(a)*r1,alarm?RED:dim(ICE,b?1:.6),b?4.5:2.2)
   if(b){const s=''+i*2,k=25,X=x+Math.cos(a)*(R+54)-s.length*k*.35,Y=y+Math.sin(a)*(R+50)-k*.5;figures(g,s,X,Y,k,alarm?RED:dim(ICE,.95),2.3)}}
  figure(g,'%',x+80,y+10,28,dim(ICE,.7),2.1)
  // record of the last seconds
  p.say('記録',46,h-62,21,dim(ICE,.62),{font:SANS,weight:700});for(let k=0;k<=12;k++)p.line(104+k*40,h-84,104+k*40,h-26,dim(ICE,k%3?.08:.20),1.5);for(const Y of [h-84,h-55,h-26])p.line(104,Y,584,Y,dim(ICE,.20),1.5)
  p.say('8 秒',46,h-34,18,dim(ICE,.45),{font:SANS})
 })
 dial('推力','BOOST',false);dial('砲熱','GUN HEAT',true)
 cell('stats',(w,h)=>{
  frame(w,h);p.say(q.id,28,54,38,ICE,{weight:700});p.say(q.jp,w-28,40,23,AMBER,{at:'right',font:SANS,weight:700});p.say(q.name,w-28,62,18,dim(ICE,.6),{at:'right',wide:1.5,weight:600});p.line(28,76,w-28,76,dim(ICE,.28),2)
  for(const [x,s] of [[56,'HP'],[w-56,role===2?'迷彩':'盾']])p.say(s,x,h-144,23,dim(ICE,.8),{at:'center',font:SANS,weight:700})
  for(const [x,d] of [[88,1],[w-88,-1]])for(let i=0;i<=20;i++){const Y=94+i*15.5;p.line(x,Y,x+d*(i%5?7:13),Y,dim(ICE,i%5?.35:.7),i%5?1.6:2.4)}
  for(const [x,y,a,b] of [[124,92,1,1],[w-124,92,-1,1],[124,414,1,-1],[w-124,414,-1,-1]]){p.line(x,y,x+a*18,y,dim(ICE,.5),2);p.line(x,y,x,y+b*18,dim(ICE,.5),2)}
  let x=306;figure(g,'/',x,h-122,36,dim(ICE,.5),1.9);figures(g,q.hp,x+30,h-117,32,dim(ICE,.7),2.2)
 })
 cell('radar',(w)=>{
  const c=w/2;p.say('m',c+30,432,26,dim(ICE,.7),{weight:700});for(const [r,k,l] of [[204,.75,2.6],[136,.34,1.8],[68,.34,1.8]])p.arc(c,c,r,dim(ICE,k),l)
  for(let i=0;i<72;i++){const a=i/72*TAU,b=i%6===0;p.line(c+Math.cos(a)*204,c+Math.sin(a)*204,c+Math.cos(a)*(b?192:198),c+Math.sin(a)*(b?192:198),dim(ICE,b?.8:.45),b?2.6:1.6)}
  for(const d of [[1,0],[0,1],[-1,0],[0,-1]])for(let r=22;r<204;r+=14)p.line(c+d[0]*r,c+d[1]*r,c+d[0]*(r+7),c+d[1]*(r+7),dim(ICE,.26),1.6)
  for(const s of [-1,1])p.line(c+s*Math.sin(.56)*30,c-Math.cos(.56)*30,c+s*Math.sin(.56)*204,c-Math.cos(.56)*204,dim(ICE,.42),2)
  p.poly([[c,c-15],[c+11,c+12],[c,c+6],[c-11,c+12]],ICE)
 })
 cell('guard',(w,h)=>{frame(w,h,dim(ICE,.25),7,16);p.say(role===2?'迷彩':'盾',26,82,role===2?46:56,ICE,{font:SANS,weight:700});p.say(role===2?'CLOAK':'SHIELD',28,116,24,dim(ICE,.62),{wide:2,weight:600});for(let i=0;i<=16;i++)p.line(26+i*26.75,180,26+i*26.75,i%4?186:190,dim(ICE,.4),2)})
 cell('rack',(w,h)=>{const n=q.slots.length,sw=w/n;for(let i=0;i<n;i++){const x=i*sw+5;p.poly([[x+18,7],[x+sw-10,7],[x+sw-10,h-7],[x,h-7],[x,25],[x+18,7]],dim(ICE,.34),2.5);figure(g,''+(i+1),x+20,20,38,ICE,2.1);p.say(weaponFor(role,q.slots[i]).jp,x+sw-22,46,sw>250?34:28,dim(ICE,.9),{at:'right',font:SANS,weight:700})}})
 cell('nav',(w,h)=>{p.say('方位',22,46,34,dim(ICE,.7),{font:SANS,weight:700});p.say('速度',300,46,34,dim(ICE,.7),{font:SANS,weight:700});p.say('高度',w-250,46,34,dim(ICE,.7),{font:SANS,weight:700});p.say('km/h',420,44,26,dim(ICE,.5));p.say('m',w-150,44,28,dim(ICE,.5));for(const x of [282,532])p.line(x,18,x,h-40,dim(ICE,.3),3)})
 cell('fcs',(w,h)=>{p.say('射撃管制',22,48,34,dim(ICE,.7),{font:SANS,weight:700});p.say('FCS',178,46,28,dim(ICE,.5),{wide:2})})
 const key=(name,jp,icon)=>cell(name,(w,h)=>{const m=8;p.poly([[m+16,m],[w-m,m],[w-m,h-m-16],[w-m-16,h-m],[m,h-m],[m,m+16],[m+16,m]],dim(name==='exit'?AMBER:ICE,.55),3);p.say(jp,w*.63,87,62,name==='exit'?AMBER:ICE,{at:'center',font:SANS,weight:700});g.save();g.translate(78,67);g.lineCap=g.lineJoin='round';g.lineWidth=5.5;g.strokeStyle=g.fillStyle=name==='exit'?AMBER:ICE;icon(g);g.restore()})
 key('night','暗視',g=>{g.stroke(new Path2D('M-36 0C-18-27 18-27 36 0C18 27-18 27-36 0Z'));g.beginPath();g.arc(0,0,10.5,0,TAU);g.fill()})
 key('view','視点',g=>{g.stroke(new Path2D('M-34-15H-15L-8-25H8L15-15H34V24H-34Z'));g.beginPath();g.arc(0,4,11,0,TAU);g.stroke()})
 key('exit','降機',g=>{g.stroke(new Path2D('M-2-28H-30V28H-2M-14 0H30M16-15L31 0L16 15'))})
 WORDS.forEach((s,i)=>p.say(s,i%8*256+128,WORD_Y+(i>>3)*58+43,42,ICE,{at:'center',font:SANS,weight:700,wide:4}))
 q.slots.forEach((k,i)=>p.say(weaponFor(role,k).title,i*600+4,TITLE_Y+56,62,ICE,{weight:700}))
 p.say('長押しで狙撃',1810,TITLE_Y+34,33,GO,{font:SANS,weight:700});p.say('手動照準',1810,TITLE_Y+72,33,GO,{font:SANS,weight:700})
 FIGURES.forEach((c,i)=>figure(g,c,i*128+14,NUM_Y+16,160,ICE,2.15))
 ;['N','30','60','E','120','150','S','210','240','W','300','330'].forEach((s,i)=>/\d/.test(s)?figures(g,s,i*128+64-s.length*32*.35+1,BEAR_Y+12,32,ICE,2.3):p.say(s,i*128+64,BEAR_Y+45,48,s==='N'?AMBER:ICE,{at:'center',weight:700}))
 return p.map(8)
}

const GLSL=`uniform sampler2D tSheet;uniform sampler2D tPlan;uniform sampler2D tGuns;uniform float uKind;uniform vec4 uAt;uniform vec3 uGlass;uniform float uLevel;uniform float uClock;uniform vec4 uVal;uniform vec4 uMore;uniform float uHist[33];uniform vec4 uBlip[16];uniform vec2 uHave;
 const vec3 Ci=vec3(.86,.97,1.),Ca=vec3(1.,.68,.22),Cg=vec3(.36,1.,.72),Cr=vec3(1.,.27,.17);
 float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
 vec3 tone(vec3 c){float m=min(c.r,c.g);return Ci*(c.r-m)+Ca*(c.g-m)+Cg*m+Cr*c.b;}
 vec2 gX,gY;float gW;
 // The sheet at pixel p of it, k sheet pixels to one of the panel.
 vec3 sheet_(vec2 p,float k){vec2 s=vec2(${W}.,${H}.),u=vec2(p.x,s.y-p.y)/s,x=gX*k/s,y=gY*k/s;x.y=-x.y;y.y=-y.y;vec2 X=x*.6,Y=y*.6;
  return (textureGrad(tSheet,u+x*.125+y*.375,X,Y).rgb+textureGrad(tSheet,u-x*.375+y*.125,X,Y).rgb+textureGrad(tSheet,u+x*.375-y*.125,X,Y).rgb+textureGrad(tSheet,u-x*.125-y*.375,X,Y).rgb)*.25;}
 vec3 glow_(vec2 p){vec2 s=vec2(${W}.,${H}.);return textureLod(tSheet,vec2(p.x,s.y-p.y)/s,4.2).rgb;}
 float ln(float d,float w){return clamp((w-d)/gW+.5,0.,1.);}
 float bx(vec2 p,vec4 r){vec2 d=max(r.xy-p,p-r.zw);return clamp(.5-max(d.x,d.y)/gW,0.,1.);}
 float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
 float soft(vec2 p,vec4 r,float k){vec2 d=max(max(r.xy-p,p-r.zw),0.);return exp(-length(d)*k);}
 // A number: at is the upper left corner of its last figure (align 0) or of its first (align 1), h its height.
 float num(vec2 q,vec2 at,float h,float n,float align,float least){float st=h*.70;vec2 c=(q-at)/vec2(st,h);if(c.y<-.1||c.y>1.1)return 0.;n=floor(abs(n)+.5);float len=max(least,n<10.?1.:n<100.?2.:n<1000.?3.:4.),k=floor(c.x);if(align>.5)k-=len-1.;if(k>0.||k<=-len)return 0.;
  float f=mod(floor(n/pow(10.,-k)+.001),10.);vec2 l=q-at-vec2((align>.5?k+len-1.:k)*st,0.);return sheet_(vec2(f*128.+14.,${NUM_Y}.+16.)+l*160./h,160./h).r;}
 float glyph(vec2 q,vec2 at,float h,float i){vec2 l=q-at;if(l.x<-h*.08||l.x>h*.66||l.y<-h*.1||l.y>h*1.1)return 0.;return sheet_(vec2(i*128.+14.,${NUM_Y}.+16.)+l*160./h,160./h).r;}
 float word(vec2 q,vec2 mid,float h,float i){float k=56./h;vec2 l=(q-mid)*k;if(abs(l.x)>126.||abs(l.y)>27.)return 0.;return sheet_(vec2(mod(i,8.)*256.+128.,${WORD_Y}.+floor(i/8.+.01)*58.+28.)+l,k).r;}
 vec4 chip(vec2 q,vec2 mid,vec2 half_,float i,vec3 c,float full){float b=bx(q,vec4(mid-half_,mid+half_)),r=b-bx(q,vec4(mid-half_+2.5,mid+half_-2.5)),w=word(q,mid,half_.y*1.62,i);return vec4(mix(c*(.13*b+r)+c*w*1.05,c*(b*.92)*(1.-w*.94),full),b);}

 vec3 gauge(vec2 q,float hot){
  float v=clamp(uVal.x/100.,0.,1.),alarm=uVal.w;vec2 c=q-vec2(320.,304.);float r=length(c),a=(atan(c.x,-c.y)/3.14159265+.70)/1.40,in_=step(0.,a)*step(a,1.);vec3 e=vec3(0.);
  vec3 here=hot>.5?mix(mix(Ci,Ca,smoothstep(.50,.66,a)),Cr,smoothstep(.86,.90,a)):v<.15?Cr:Ci;vec3 now=hot>.5?(v>.88?Cr:v>.58?Ca:Ci):(v<.15?Cr:Ci);if(alarm>.5)here=now=Cr;
  float blink=alarm>.5?.72+.28*sin(uClock*13.):1.,s=fract(a*50.),gap=smoothstep(0.,gW/(r*.088)+.02,min(s,1.-s)-.07),lit=step(a,v),ring=ln(abs(r-157.),17.);
  e+=mix((hot<.5&&a<.15?Cr*1.9:here)*.085,here*blink,lit)*ring*in_*gap;e+=here*exp(-abs(r-157.)*.045)*.16*lit*in_*blink;
  // a second, thin band keeps the highest value of the last seconds
  float pk=uVal.y/100.;e+=Ca*ln(abs(r-157.),21.)*ln(abs(a-pk)*r*4.398,2.2)*in_*step(.02,abs(pk-v))*.9;
  // the hand: a light that rides on the scale
  float t=(v*1.40-.70)*3.14159265;vec2 d=vec2(sin(t),-cos(t)),n=vec2(-d.y,d.x);float along=dot(c,d),side=abs(dot(c,n)),w=mix(1.6,4.2,clamp((along-96.)/80.,0.,1.));e=mix(e,vec3(0.),ln(side,w+3.5)*step(114.,along)*step(along,184.)*.85);e+=mix(vec3(1.),now,.25)*ln(side,w)*step(114.,along)*step(along,186.)*1.15;e+=now*exp(-side*.16)*.30*smoothstep(80.,150.,along)*step(along,190.);
  float inner=exp(-max(0.,r-20.)*.022);e+=now*inner*.045;
  float n0=floor(v*100.+.5);vec2 at=vec2(n0<10.?292.:n0<100.?321.:348.,254.);float f=num(q,at-vec2(n0<100.?0.:4.,0.),84.,n0,0.,1.);e+=mix(vec3(1.),now,alarm>.5||now!=Ci?.8:.12)*f*1.05;
  vec3 k=uVal.z==1.||uVal.z==2.?Cg:uVal.z==3.?Ca:uVal.z==4.?Cr:Ci;if(hot<.5){vec4 z=chip(q,vec2(320.,398.),vec2(94.,27.),uVal.z,k,step(1.,uVal.z)*(uVal.z==4.?step(0.,sin(uClock*13.)):1.));e=mix(e,vec3(0.),z.a)+z.rgb;}
  else{vec4 z=chip(q,vec2(320.,398.),vec2(94.,27.),uVal.z,uVal.z==12.||uVal.z==13.?Cg:uVal.z==4.?Cr:Ca,uVal.z==4.?step(0.,sin(uClock*13.)):0.);if(uVal.z==11.||uVal.z==14.){float o=bx(q,vec4(229.,374.,229.+182.*uMore.x,422.));z.rgb+=Ca*.30*o;}e=mix(e,vec3(0.),z.a)+z.rgb;}
  // the record
  if(q.x>104.&&q.x<584.&&q.y>476.){float x=(q.x-104.)/480.*32.-uMore.y,i=floor(x);float A=uHist[int(clamp(i,0.,32.))],B=uHist[int(clamp(i+1.,0.,32.))],y=538.-mix(A,B,fract(x))*.58,m=(B-A)*.58/15.;vec3 l=hot>.5?mix(Ci,Cr,smoothstep(.55,.95,mix(A,B,fract(x))/100.)):Ci;
   e+=l*(ln(abs(q.y-y)/sqrt(1.+m*m),1.9)*.95+.16*step(y,q.y)*step(q.y,538.)*(1.-(q.y-y)/70.))*(.45+.55*(q.x-104.)/480.);}
  return e;}
 vec3 body(vec2 q){
  float hp=uVal.x/max(1.,uVal.y),hurt=uMore.x,guard=uVal.w,blink=.70+.30*sin(uClock*9.);vec3 c=hp>.55?Ci:hp>.28?Ca:Cr*blink,e=vec3(0.);c=mix(c,Cr*1.2,hurt);
  vec4 F=vec4(126.,92.,386.,417.);vec2 p=q;p.x+=(h2(vec2(floor(q.y/9.),floor(uClock*40.)))-.5)*34.*hurt*hurt;vec2 a=(p-F.xy)/(F.zw-F.xy);
  if(uHave.x>.5&&a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.){vec2 k=vec2(.6/260.,1./325.);vec4 m=textureGrad(tPlan,vec2(a.x*.6,1.-a.y),gX*k*.8,gY*k*.8),far=textureLod(tPlan,vec2(a.x*.6,1.-a.y),4.5);
   float top=1.-(.052+.905*hp),fill=smoothstep(top-.004,top+.004,a.y);e+=c*(m.r*mix(.50,1.05,fill)+m.g*mix(.04,.42,fill)*(.80+.20*step(.5,fract(q.y*.16))));e+=c*ln(abs(a.y-top)*325.,1.3)*(m.a*.9+.10)*step(hp,.995);e+=c*far.r*.18;
   if(guard>.5)e+=Cg*(max(0.,far.a-m.a)*1.5+m.r*.35)*(.75+.25*sin(uClock*6.));float s=fract(uClock*.22)*1.5-.25;e+=c*exp(-abs(a.y-s)*70.)*m.a*.22;}
  // the two columns
  for(int i=0;i<2;i++){float x=i==0?44.:444.,n=i==0?hp:uVal.z/100.;vec3 w=i==0?(hp>.55?Cg:hp>.28?Ca:Cr*blink):(n<.2?Cr:guard>.5?Cg:Ci);if(q.x>x-2.&&q.x<x+28.&&q.y>90.&&q.y<408.){float t=(404.-q.y)/15.5,id=floor(t),f=fract(t);float o=bx(q,vec4(x,94.,x+24.,404.))*smoothstep(.0,.08,min(f,1.-f)-.05);e+=w*o*mix(.09,.92,step(id+.5,n*20.));}}
  float d=num(q,vec2(240.,432.),62.,ceil(uVal.x-.001),0.,1.);e+=mix(vec3(1.),c,hp>.55?.1:.85)*d*1.05;
  vec3 z=uMore.y==7.?Cr:uMore.y==10.||uMore.y==3.?Ca:Cg;vec4 u=chip(q,vec2(256.,532.),vec2(150.,21.),uMore.y,z,uMore.y==7.?step(0.,sin(uClock*9.)):0.);return mix(e,vec3(0.),u.a)+u.rgb;}
 vec3 scope(vec2 q){
  vec2 c=q-256.;float r=length(c),a=atan(c.y,c.x);vec3 e=vec3(0.);float in_=step(r,204.);
  e+=Cg*(.075-.045*r/204.)*in_;float sw=uClock*2.2,g=fract((sw-a)/6.2831853);e+=Cg*in_*(pow(1.-g,5.)*.42+ln(g*r*6.2831853,1.6)*.9);
  e+=Cg*.05*in_*step(.93,h2(floor(q/3.)+floor(uClock*20.)))*pow(1.-g,2.);
  // the compass turns round the picture; the mark at the top is where the nose points
  float yaw=uVal.x,b=fract(atan(c.x,-c.y)/6.2831853+yaw/6.2831853+1.),deg=b*360.;if(r>207.){float m=abs(fract(deg/10.+.5)-.5)*10.,M=abs(fract(deg/30.+.5)-.5)*30.;e+=Ci*(ln(m*r*.0174533,1.1)*step(r,216.)*.55+ln(M*r*.0174533,1.8)*step(r,221.));
   float k=floor(deg/30.+.5),off=(deg-k*30.)*.0174533;vec2 l=vec2(off*234.,(235.-r));if(abs(l.x)<44.&&abs(l.y)<15.){vec3 t=sheet_(vec2(mod(k,12.)*128.+64.,${BEAR_Y}.+28.)+l*1.55,1.55);e+=tone(t)*.95;}}
  e+=Ca*ln(max(abs(c.x)*.9+(c.y+214.)*.55-1.,-(c.y+214.)-6.),3.)*step(c.y,-196.)*step(-226.,c.y);
  if(r<206.)for(int i=0;i<16;i++){vec4 t=uBlip[i];if(t.z<.5)break;vec2 d=c-t.xy*200.;float age=fract((sw-atan(t.y,t.x))/6.2831853),lit=.50+.65*exp(-age*2.6);
   if(t.z<2.5){vec3 k=t.z<1.5?Cr:Ca;float o=abs(d.x)+abs(d.y);e=mix(e,vec3(0.),ln(o,14.)*.7);e+=k*(ln(abs(o-10.),2.1)+ln(o,5.))*lit*1.1;e+=k*exp(-length(d)*.11)*.35*lit;e+=k*ln(abs(length(d)-10.-age*26.),1.2)*max(0.,1.-age*2.2)*.7;}
   else{float o=length(d);e=mix(e,vec3(0.),ln(o,10.)*.6);e+=Cg*(ln(abs(o-7.),1.8)+ln(o,2.6))*.85;}}
  float n=num(q,vec2(262.,406.),28.,uVal.y,0.,1.);e+=Ci*n*.9;return e;}
 vec4 monitor(vec2 uv){
  vec2 P=uAt.zw,q=vec2(uv.x,1.-uv.y)*P;gX=dFdx(uv)*P;gY=dFdy(uv)*P;gX.y=-gX.y;gY.y=-gY.y;gW=max(.5,.5*(length(gX)+length(gY)));float round_=step(2.5,uKind)*step(uKind,3.5),A=1.;
  vec2 rim=min(q,P-q);float near=min(rim.x,rim.y);vec3 e=vec3(.010,.017,.023)+vec3(.012,.022,.028)*exp(-length((uv-vec2(.5,.62))*vec2(1.,P.y/P.x))*3.2);e+=vec3(.020,.026,.030)*smoothstep(.0,.9,uv.y-uv.x*.35-.25)*.6;e*=.45+.55*smoothstep(0.,26.,round_>.5?256.-length(q-256.):near);
  if(uLevel<=.004)return vec4(e*.35,A);
  vec3 S=sheet_(uAt.xy+q,1.),Gl=glow_(uAt.xy+q),L=tone(S)+tone(Gl)*.30;vec3 k=vec3(0.);
  if(uKind<.5)k=gauge(q,0.);else if(uKind<1.5)k=gauge(q,1.);else if(uKind<2.5)k=body(q);else if(uKind<3.5)k=scope(q);
  else if(uKind<4.5){float n=uVal.x/100.,on=uVal.y;vec3 c=n<.2?Cr*(.7+.3*sin(uClock*9.)):on>.5?Cg:Ci;L*=on>.5?vec3(.55,1.,.8):vec3(1.);k+=mix(vec3(1.),c,.5)*num(q,vec2(408.,30.),76.,ceil(uVal.x-.001),0.,1.);float t=(q.x-26.)/26.75,f=fract(t);k+=c*bx(q,vec4(26.,136.,454.,172.))*smoothstep(0.,.05,min(f,1.-f)-.04)*mix(.10,.95,step(floor(t)+.5,n*16.));if(on>.5)k+=Cg*.10*(.6+.4*sin(uClock*6.));}
  else if(uKind<5.5){float n=uVal.x,sw=P.x/n,i=floor(q.x/sw),x=q.x-i*sw,me=step(abs(i-uVal.y),.5);vec3 c=me>.5?Cg:Ci*.55;L*=me>.5?vec3(1.):vec3(.62);float b=bx(vec2(x,q.y),vec4(9.,11.,sw-9.,P.y-11.))*(1.-step(x+q.y,36.));k+=Cg*me*b*(.10+.05*uv.y);
   float gw=min(sw*.92,206.);vec2 g=vec2(x-sw*.5,q.y-99.)/vec2(gw,gw*.4);if(uHave.y>.5&&abs(g.x)<.5&&abs(g.y)<.5){vec2 z=vec2(1./n,1.),u=vec2((i+g.x+.5)/n,.5-g.y),d=vec2(1./(gw*n),1./(gw*.4));vec4 m=textureGrad(tGuns,u,gX*d*.8,gY*d*.8),far=textureLod(tGuns,u,3.5);k+=c*(m.r*1.05+m.g*.45+far.r*.16);}
   float load=me>.5?uVal.z:0.;if(abs(i-uVal.w)<.5)load=max(load,uMore.x);float o=bx(vec2(x,q.y),vec4(18.,P.y-34.,18.+(sw-36.)*(1.-load),P.y-20.));k+=(load>.02?Ca:c)*(o*.95+.10*bx(vec2(x,q.y),vec4(18.,P.y-34.,sw-18.,P.y-20.)));}
  else if(uKind<6.5){k+=vec3(1.)*(num(q,vec2(24.,66.),70.,uVal.x,1.,3.)+glyph(q,vec2(178.,64.),62.,14.)+num(q,vec2(446.,66.),70.,uVal.y,0.,1.)+num(q,vec2(P.x-76.,66.),70.,uVal.z,0.,1.)*.95);
   float d=uMore.x+(q.x-P.x*.5)*.12,m=abs(fract(d/5.+.5)-.5)*5./.12,M=abs(fract(d/15.+.5)-.5)*15./.12;k+=Ci*(ln(m,1.6)*step(158.,q.y)*.6+ln(M,2.6)*step(150.,q.y))*step(q.y,176.)*(1.-smoothstep(.36,.5,abs(uv.x-.5)));k+=Ca*ln(abs(q.x-P.x*.5),3.)*step(144.,q.y)*step(q.y,178.);}
  else if(uKind<7.5){vec2 l=q-vec2(20.,66.);if(l.x>0.&&l.x<600.&&l.y>0.&&l.y<74.)k+=vec3(1.)*sheet_(vec2(uVal.x*600.+4.,${TITLE_Y}.)+l*vec2(1.),1.).r;l=q-vec2(20.,140.);if(l.x>0.&&l.x<230.&&l.y>0.&&l.y<36.)k+=tone(sheet_(vec2(1808.,${TITLE_Y}.+(uVal.y>.5?4.:42.))+l,1.));
   float busy=uVal.z;vec3 c=uVal.w>.5?Cr:busy>.03?Ca:Cg;vec4 z=chip(q,vec2(P.x-120.,34.),vec2(98.,26.),uMore.x,c,0.);k+=z.rgb;float t=(q.x-300.)/24.,f=fract(t);k+=c*bx(q,vec4(300.,150.,P.x-20.,172.))*smoothstep(0.,.06,min(f,1.-f)-.05)*mix(.12,.95,step(floor(t)+.5,(1.-busy)*20.));}
  else{float on=uVal.x;vec3 c=uKind>9.5?Ca:on>.5?Cg:Ci;L*=on>.5?vec3(.5,1.05,.8):vec3(1.);k+=c*bx(q,vec4(24.,P.y-19.,P.x-30.,P.y-13.))*(on>.5?1.:.35);if(on>.5)k+=Cg*.14;k+=c*.045*uv.y;}
  e+=L+k;float top=max(e.r,max(e.g,e.b));e*=top>1.?(1.+.22*(1.-1./top))/top:1.;
  float up=uLevel;e*=up*(up<.98?.75+.25*step(.3,h2(vec2(floor(uClock*30.),uKind))):1.);{float hi=max(uGlass.r,max(uGlass.g,uGlass.b)),sat=hi-min(uGlass.r,min(uGlass.g,uGlass.b));if(sat>.01)e=mix(e,vec3(max(e.r,max(e.g,e.b))),.72*sat)*uGlass*1.12/hi;}return vec4(e,A);}`

export function dials(panels){
 const none=new T.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true
 const sheetMap={value:none},gunMap={value:none},planMap={value:none},glass={value:new T.Color(1,1,1)},clock={value:0},have={value:new T.Vector2()},level=new Map(),U={}
 for(const [i,name] of NAMES.entries()){
  const w=panels[name],[x,y,a,b]=SHEET[name],u=U[name]={tSheet:sheetMap,tPlan:planMap,tGuns:gunMap,uKind:{value:i},uAt:{value:new T.Vector4(x,y,a,b)},uGlass:glass,uLevel:{value:0},uClock:clock,uVal:{value:new T.Vector4()},uMore:{value:new T.Vector4()},uHist:{value:new Float32Array(33)},uBlip:{value:Array.from({length:16},()=>new T.Vector4())},uHave:have}
  w.o.material.dispose();w.o.material=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...u,gExpo:G.gExpo},transparent:true,depthWrite:true,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:'out vec2 vM;void main(){vM=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'precision highp float;precision highp sampler2D;in vec2 vM;layout(location=0) out highp vec4 O;layout(location=1) out highp vec4 N;layout(location=2) out highp vec4 M;uniform sampler2D gExpo;'+GLSL+'\nvoid main(){N=vec4(0.);M=vec4(0.);vec4 q=monitor(vM);O=vec4(pow(min(q.rgb,vec3(1.4)),vec3(2.2))*1.05/max(1e-4,textureLod(gExpo,vec2(.5),0.).r),q.a);}'})
  w.o.userData.shadow=false;w.screen={glsl:GLSL,uniforms:u}
 }
 let role=-1,gunsFor=null,guns=null,last=-1,energy=100,heat=0,hp=0,shield=100,hurt=0,was=-1,peak=[100,0],mark=0,delayMax=.2,speed=0
 const box=new T.Box3(),size=v(),mid=v(),q=v(),up=v(0,1,0)
 // Every gun from its side, with the muzzle to the right.
 function portraits(renderer,actor,n){
  const slots=suits[n].slots,Wc=400,Hc=160,views=[],K=['x','y','z']
  for(const [i,k] of slots.entries()){
   const o=actor.j[['rifle','pod','rail','blade'][k]],p=o.position.clone(),r=o.quaternion.clone(),home=o.parent;o.position.set(0,0,0);o.quaternion.identity();home?.remove(o);o.updateMatrixWorld(true);box.makeEmpty();o.traverse(c=>{if(c.isMesh&&(c===o||c.visible)&&!c.material.transparent){c.geometry.computeBoundingBox();box.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld))}})
   o.position.copy(p);o.quaternion.copy(r);home?.add(o);box.getSize(size);box.getCenter(mid)
   // Seen along its thinnest side, the longest one level.
   const [thin,mid_,long]=[0,1,2].sort((a,b)=>size.getComponent(a)-size.getComponent(b)),eye=mid.toArray(),up=[0,0,0];eye[thin]+=60;up[mid_]=1;views.push([o,i*Wc,Wc,eye,mid.toArray(),up,Math.max(size.getComponent(long)/5,size.getComponent(mid_)/2)*1.04])
  }
  if(guns&&guns.width!==Wc*slots.length){guns.dispose();guns=null}
  guns=trace(renderer,views,Wc*slots.length,Hc,guns);gunMap.value=guns.texture;have.value.y=1
 }
 return {
  glass(c){glass.value.set(c||'#ffffff')},
  ready:n=>role===n,
  prepare(renderer,n,actor,key,plan){
   if(role!==n){sheetMap.value.dispose?.();sheetMap.value=paint(n);role=n;renderer?.initTexture(sheetMap.value)}
   if(plan?.value){planMap.value=plan.value;have.value.x=1}
   if(renderer&&actor&&gunsFor!==key){gunsFor=key;portraits(renderer,actor,n)}
  },
  // `s` as the cockpit gets it; `on(i)` how far panel i is lit; `trial` the needles' run while the machine wakes.
  step(s,on,trial){
   const m=s.me,t=s.time,dt=last<0||t<last||t-last>1?1:t-last,k=1-Math.exp(-dt*16),frame=suits[role]||suits[0];last=t;clock.value=t%211
   if(role<0){sheetMap.value=paint(role=m.role||0)}
   for(const [i,name] of NAMES.entries())U[name].uLevel.value=on(name)
   const E=trial?trial.energy:m.energy,Q=trial?trial.heat:m.heat;energy=trial?E:energy+(E-energy)*k;heat=trial?Q:heat+(Q-heat)*k
   const life=m.hp*(trial?trial.life:1);if(was>=0&&life<was-.5&&!trial&&dt<.5)hurt=Math.min(1,.45+(was-life)/60);was=life;hurt=Math.max(0,hurt-dt*2.2);hp+=(life-hp)*(trial||dt>.5?1:1-Math.exp(-dt*9))
   const cover=m.role===2?m.energy:m.shield??100;shield+=(cover-shield)*k
   peak[0]=Math.min(energy,peak[0]+dt*6);peak[1]=Math.max(heat,peak[1]-dt*7)
   // thirty-two marks, one every quarter of a second
   if(dt===1){U.boost.uHist.value.fill(energy);U.heat.uHist.value.fill(heat)}
   mark+=dt/.25;if(mark>8)mark=1;while(mark>=1){mark--;for(const [name,x] of [['boost',energy],['heat',heat]]){const h=U[name].uHist.value;h.copyWithin(0,1);h[32]=x}}
   U.boost.uHist.value[32]=energy;U.heat.uHist.value[32]=heat
   const gun=s.gun||{},wait=Math.max(0,m.delay||0);if(wait>delayMax)delayMax=wait;if(wait<=0)delayMax=Math.max(.35,gun.rate||.35);const load=wait>.02&&delayMax>.5?clamp(wait/delayMax):0
   const ready=load>.03?s.weapon===3?'構え中':'装填中':s.weapon===3?'攻撃可':'射撃可'
   U.boost.uVal.value.set(energy,peak[0],word(trial&&trial.busy?'点検中':m.air?'飛行中':m.jet?'加速中':'地上'),!trial&&m.energy<15?1:0);U.boost.uMore.value.set(0,mark,0,0)
   U.heat.uVal.value.set(heat,peak[1],word(trial&&trial.busy?'点検中':m.jam?'冷却中':ready),m.jam?1:0);U.heat.uMore.value.set(1-load,mark,0,0)
   const part=life/frame.hp;U.stats.uVal.value.set(hp,frame.hp,shield,m.brace||m.cloaked?1:0);U.stats.uMore.value.set(hurt,word(trial&&trial.busy?'点検中':m.cloaked?'迷彩中':m.brace?'防御中':m.servicing?'修理中':part>.55?'正常':part>.28?'損傷':'危険'),0,0)
   U.radar.uVal.value.set(-m.yaw,s.range,0,0);let n=0;const blip=(e,type)=>{if(n>15||!(e.hp>0)||e===m)return;q.copy(e.p).sub(m.p).applyAxisAngle(up,-m.yaw).multiplyScalar(1/s.range);q.y=0;const l=Math.hypot(q.x,q.z);if(l>1&&type===3)return;if(l>.98)q.multiplyScalar(.98/l);U.radar.uBlip.value[n++].set(q.x,q.z,type,0)}
   for(const e of s.friends||[])blip(e.actor||e,3);for(const e of s.enemies)blip(e,e.dummy?2:1);if(n<16)U.radar.uBlip.value[n].z=0
   U.guard.uVal.value.set(shield,m.brace||m.cloaked?1:0,0,0)
   const slot=frame.slots.indexOf(s.weapon||0),sniper=frame.slots.indexOf(2);U.rack.uVal.value.set(frame.slots.length,slot,load,m.role===2?sniper:-9);U.rack.uMore.value.set(m.role===2?clamp((m.rifleCycle||0)/1.73):0,0,0,0)
   const deg=((-m.yaw*180/Math.PI)%360+360)%360,go=Math.hypot(m.vel.x,m.vel.z)*3.6;speed+=(go-speed)*k;U.nav.uVal.value.set(Math.round(deg)%360,speed,Math.max(0,m.p.y),0);U.nav.uMore.value.set(deg,0,0,0)
   U.fcs.uVal.value.set(Math.max(0,slot),s.weapon===2?1:0,load,m.jam?1:0);U.fcs.uMore.value.x=word(m.jam?'冷却中':ready)
   U.night.uVal.value.set(s.night?1:0,0,0,0)
  }
 }
}
