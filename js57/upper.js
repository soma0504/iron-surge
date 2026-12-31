// The officers' deck, the lifts and the bridge of the carrier.
import {ROOMS,TONE,DA,DT,shell,strip,spot,rail,sign,hang,extinguisher,vent,phone,duct,pipes,desk,seat,seed,DAY,COOL,WARM,CYAN,AMBER,RED,wallFrame,wall,Yp,Yd,hex} from './ship.js'
import {frame} from './yard.js'
import {lobbyCommon,handrail,bench,plant,sofa,mug,books,boxes,rackUnit} from './rooms.js'
const PI=Math.PI,H=PI/2
const mount=(Y,name,side,fn)=>{const m=Y.m;Y.m=frame();Y.at(wallFrame(ROOMS[name],side),fn);Y.m=m} // on a wall, wherever the hand is just now
export function upperDeck(Y){
 Y.room('lobbyA',10,()=>{const {R}=shell(Y,'lobbyA',{floor:'carpet'});lobbyCommon(Y,R,2);Y.at({y:DA},()=>{plant(Y,2.9,0,28.4,1.2,seed(14));Y.at({x:0,z:22.6},()=>{Y.box('wood',0x5a3d26,0,.42,.14,2.2,.84,.36,{b:.015});Y.pic('shipname',0,1.75,-.17,2.6,.78);model(Y,0,.86,.14,1.5);Y.light({y:2.86,z:.5,rx:H},.3,.3,WARM,30,{hidden:true})})});mount(Y,'lobbyA','l',()=>{sign(Y,'sg-stair',1.3,2.56,.9,.22);sign(Y,'map2',4.1,1.6,1.5,1.05)})})
 Y.room('corrA',10,()=>{
  const {R}=shell(Y,'corrA',{wall:{pitch:1.5},floor:'carpet',look:{floor:0x3f4d63}});Y.at({y:DA},()=>{for(let z=31;z<46;z+=2.4)for(const x of [-.6,.6])spot(Y,x,R.h-.02,z,.085,WARM,30)
   for(const s of [-1,1]){Y.quad('dim',0xffc88a,s<0?[-1.27,.128,45.9]:[1.27,.128,29.4],[0,0,s<0?-16.5:16.5],[0,.02,0],{dull:true})}hang(Y,'sg-captain',-.55,2.36,33.6,1,.22);hang(Y,'sg-brief',.55,2.36,37.2,1,.22);hang(Y,'sg-lounge',0,2.36,45,1.6,.24)})
  mount(Y,'corrA','l',()=>{sign(Y,'nm-captain',12.78,1.55,.36,.42);sign(Y,'nm-xo',2.45,1.55,.3,.38);sign(Y,'painting1',7.6,1.62,1.5,.95);sign(Y,'painting2',5.2,1.62,1.1,.95);handrail(Y,4.4,8.8)});mount(Y,'corrA','r',()=>{sign(Y,'nm-cag',13.35,1.55,.3,.38);sign(Y,'painting3',9.4,1.62,1.5,.95);sign(Y,'nm-brief',4.55,1.55,.3,.38);extinguisher(Y,2.2)})
 })
 captain(Y);brief(Y);lounge(Y);bridge(Y)
 Y.room('lobbyD',10,()=>{const {R}=shell(Y,'lobbyD',{look:{floor:0x59646a}});lobbyCommon(Y,R,3);Y.at({y:DT},()=>{Y.at({x:0,z:27.9,ry:PI},()=>{sign(Y,'crest',-1.6,1.7,1.0,1.0);sign(Y,'notice3',.9,1.65,1.8,1.0)})});mount(Y,'lobbyD','f',()=>{sign(Y,'sg-bridge',3.4,2.72,1.4,.28);extinguisher(Y,5.4);phone(Y,1.6,1.45)});mount(Y,'lobbyD','l',()=>{sign(Y,'sg-deck',2.6,2.52,1.4,.24);sign(Y,'rule5',4.3,1.65,.9,.62)})})
 for(let i=0;i<4;i++)lift(Y,'lift'+'CBAT'[i],i)
}
function lift(Y,name,i){Y.room(name,14,()=>{
 const {R}=shell(Y,name,{look:{hi:0x9ba3a3,mid:0xa8b0af,low:0x59666d,trim:[TONE.y,TONE.t,0xb08c4a,TONE.r][i],ceil:0xb9bebc,floor:0x4c575c},wall:{pitch:.8,mat:'metal'},ceil:{pitch:1.2}});Y.at({x:5,y:R.y,z:25.6},()=>{
  Y.light({y:R.h-.03,rx:H},1.5,1.5,DAY,5.5);Y.box('metal',0x6d777a,0,R.h-.02,0,1.62,.03,1.62,{s:0,b:0,no:'ud'});for(const s of [-1,1])Y.tube('metal',0xc3c8c7,[[-1,.95,s*1.17],[-1,.95,s*1.1],[1.05,.95,s*1.1],[1.05,.95,s*1.17]],.02,{round:.05});Y.tube('metal',0xc3c8c7,[[1.17,.95,-1],[1.1,.95,-1],[1.1,.95,1],[1.17,.95,1]],.02,{round:.05})
  Y.at({x:-1.16,z:-1.035,ry:H},()=>{Y.box('metal',0x717c80,0,1.35,.02,.3,.86,.04,{s:0,b:.01});Y.pic('liftpanel',0,1.35,.0415,.26,.8,{glow:true})});Y.at({x:1.17,ry:-H},()=>sign(Y,'floors',0,1.65,.62,.93));Y.at({x:-1.17,ry:H,y:2.435},()=>Y.pic('liftsign'+i,0,0,.03,.62,.155,{glow:true}))})
})}
// The ship as a model under glass.
function model(Y,x,y,z,l){Y.at({x,y,z,ry:H,s:1},()=>{Y.box('wood',0x3a2616,0,.02,0,.34,.04,l+.1,{s:0,b:.006});Y.at({y:.02,s:1e-5},()=>{/* the ship she was before; her shapes stay in the count, the light is stored in their order. The new one is put in by tour.js */const c=0x7d888c,d=0x6e2b20;Y.lathe('gloss',c,0,0,-4,[[0,-96],[7,-94],[15,-70],[17,-20],[17,40],[13,70],[9,82],[0,82]],{rx:H,seg:14,hard:1});Y.box('gloss',d,0,-9,0,22,8,140,{s:0,b:2,dull:1});Y.box('gloss',0xd8d2c4,0,16,-20,24,4,120,{s:0,b:1,dull:1});Y.box('gloss',c,0,24,18,18,14,24,{s:0,b:2,dull:1});for(const s of [-1,1]){Y.box('gloss',c,s*27,-2,40,20,4,34,{s:0,b:1,dull:1});Y.box('gloss',0x59666c,s*38,-2,34,12,13,74,{s:0,b:3,dull:1})}});for(const s of [-.5,.5])Y.cyl('metal',0xb08c4a,0,.08,s*l*.5,.008,.1,{seg:8});Y.box('glass',0xffffff,0,.24,0,.46,.42,l+.1,{s:0,b:0,dull:1})})}

function captain(Y){Y.room('captain',12,()=>{
 const {R}=shell(Y,'captain',{floor:'carpet',look:{hi:0xd9d3c4,mid:0xdfd9ca,low:0x7a5638,trim:0xb08c4a,ceil:0xd6d2c8,floor:0x45536e},wall:{pitch:1.5,low:1.0},f:{},ceil:{pitch:1.6}}),r=seed(71);Y.at({y:DA},()=>{
  for(const [x,z] of [[-4,32],[-4,36.6],[-8,32],[-8,36.6],[-12,32],[-12,36.6]])spot(Y,x,R.h-.02,z,.1,WARM,44)
  // The desk stands before the hull, chair behind it, two chairs in front
  Y.at({x:-14.0,z:34.2,ry:H},()=>{const w=0x6b3f22;Y.box('wood',w,0,.765,0,2.6,.06,1.1,{s:0,b:.014});Y.box('cloth',0x23402f,0,.798,.05,1.3,.006,.7,{s:0,b:0});for(const s of [-1,1]){Y.box('wood',w,s*.95,.37,0,.6,.74,1.0,{b:.014});for(let k=0;k<3;k++){Y.box('wood',0x7a4a2a,s*.95,.17+k*.21,-.505,.52,.19,.02,{s:0,b:.008});Y.box('metal',0xc09a4a,s*.95,.17+k*.21,-.525,.12,.014,.02,{s:0})}}Y.box('wood',w,0,.42,.46,1.4,.62,.04,{s:0,b:.01});Y.solid(-1.3,0,-.55,1.3,.8,.55)
   Y.at({x:.8,y:.795,z:-.1},()=>{Y.lathe('metal',0xb08c4a,0,0,0,[[0,0],[.09,0],[.09,.015],[.014,.03],[.012,.3]],{seg:18});Y.lathe('gloss',0x1f5a3f,0,.36,0,[[.15,-.06],[.13,.0],[.05,.045],[0,.05]],{seg:20});Y.lathe('lamp',0xffd9a0,0,.33,0,[[0,0],[.12,0]],{rx:PI,seg:16});Y.light({y:.325,rx:H},.2,.2,WARM,60,{hidden:true})})
   Y.at({x:-.8,y:.795,z:-.05,ry:PI-.35},()=>{Y.box('dark',0x15191b,0,.2,0,.52,.34,.025,{s:0});Y.pic('sc-log',0,.2,.0135,.49,.31,{glow:true});Y.box('metal',0x59646a,0,.03,-.03,.18,.05,.1,{s:0})})
   mug(Y,.42,.797,.12,0xe6e2d6);Y.pic('letter',-.12,.804,-.05,.22,.3,{rx:-H,ry:PI+.12});Y.pic('chart',.12,.8035,.16,.5,.35,{rx:-H,ry:PI-.2});Y.box('wood',0x5a3520,-.35,.84,.36,.32,.08,.03,{s:0,rx:-.3});Y.pic('nm-desk',-.35,.842,.379,.3,.07,{rx:-.3});Y.cyl('gloss',0x101316,.05,.809,-.12,.006,.15,{rz:H,ry:.7,seg:7,b:0})
   Y.at({z:-1.0,ry:PI},()=>seat(Y,{mat:'leather',col:0x3a1d14,head:1,h:.48}));for(const s of [-.7,.7])Y.at({x:s,z:1.3,ry:s*.25},()=>seat(Y,{mat:'leather',col:0x4a2a1c,arms:1}))})
  // Books, the scroll, the safe along the forward wall
  Y.at({x:-9.6,z:30.24},()=>{const w=0x6b3f22;Y.box('wood',w,0,1.05,0,3.2,2.1,.4,{b:.014,no:'b'});Y.solid(-1.6,0,-.2,1.6,2.1,.22);for(let k=0;k<4;k++)for(let i=0;i<3;i++){Y.box('dark',0x24150c,-1.04+i*1.04,.38+k*.46,.175,.98,.42,.01,{s:0,b:0,no:'lrudf'});if(k)books(Y,-1.5+i*1.04,-1.5+i*1.04+(.4+r()*.5),.18+k*.46,.13,r)}for(let k=0;k<5;k++)Y.box('wood',w,0,.16+k*.46,.12,3.2,.03,.22,{s:0,b:.006});for(let i=0;i<4;i++)Y.box('wood',w,-1.56+i*1.04,1.05,.12,.04,2.0,.22,{s:0,b:.006});for(let i=0;i<3;i++)Y.box('wood',0x7a4a2a,-1.04+i*1.04,.36,.215,.94,.36,.02,{s:0,b:.008})
   Y.at({x:.75,y:1.12,z:.1},()=>{Y.lathe('metal',0xb08c4a,0,0,0,[[0,0],[.07,0],[.07,.012],[.01,.02],[.01,.07]],{seg:16});Y.ball('gloss',0x3f6f8f,0,.19,0,.12,{seg:20,rows:12})})})
  Y.at({x:-6.6,z:30.02},()=>{Y.pic('scroll',0,1.75,.02,.62,1.7);for(const y of [.88,2.62])Y.cyl('wood',0x2a180e,0,y,.03,.018,.74,{rz:H,seg:10})});Y.at({x:-5.4,z:30.35},()=>{Y.box('wood',0x5a3520,0,.35,0,1.0,.7,.5,{b:.014});Y.lathe('gloss',0x37524a,0,.7,0,[[.16,0],[.2,.03],[.21,.09],[.19,.09],[.17,.05]],{seg:18});Y.tube('wood',0x4a3322,[[0,.76,0],[.05,.9,.02],[-.04,1.02,0],[.12,1.14,-.02],[.24,1.16,0]],.022,{round:.1});for(const [a,b,c,q] of [[-.1,1.06,.0,.11],[.08,1.18,.02,.13],[.27,1.2,0,.1]])Y.lathe('leaf',0x2f5a34,a,b,c,[[0,-.03],[q,-.01],[q*.8,.04],[0,.07]],{seg:12})});Y.at({x:-12.6,z:30.4},()=>{Y.box('paint',0x3d474c,0,.55,0,.8,1.1,.7,{b:.03});Y.lathe('metal',0xb9bfbf,.0,.65,.36,[[.1,0],[.1,.03],[.08,.04],[0,.04]],{rx:H,seg:20});Y.box('metal',0xb9bfbf,-.24,.65,.37,.05,.24,.04,{s:0});recordPlayer(Y)})
  // Sitting corner by the door
  Y.at({x:-4.6,z:36.9},()=>{Y.box('cloth',0x7a3a2e,0,.008,-.2,3.8,.014,2.7,{s:0,b:.003});Y.box('wood',0x6b3f22,0,.38,-.2,1.4,.045,.75,{s:0,b:.014});for(const a of [-.6,.6])for(const b of [-.48,.08])Y.box('wood',0x5a3520,a,.18,b,.06,.36,.06,{s:0,b:.008});Y.solid(-.7,0,-.58,.7,.42,.18);Y.lathe('gloss',0x3b4d3f,-.2,.403,-.2,[[.05,0],[.09,.03],[.1,.08],[.07,.13],[.03,.14],[.0,.16]],{seg:18});Y.tube('gloss',0x3b4d3f,[[-.1,.46,-.2],[-.05,.5,-.2],[-.03,.55,-.2]],.014,{seg:8});for(const [a,b] of [[.2,-.05],[.35,-.35]])Y.lathe('gloss',0x6d8a78,a,.403,b,[[.02,0],[.035,.01],[.042,.05],[.036,.05],[.03,.015],[0,.015]],{seg:14})});sofa(Y,-4.6,0,38.3,PI,2.4,0x5b3324,'leather');Y.at({x:-7.1,z:36.7,ry:H},()=>sofa(Y,0,0,0,0,1.1,0x5b3324,'leather'))
  // Berth behind a curtain
  Y.at({x:-12.4,z:38.3},()=>{Y.box('wood',0x6b3f22,0,.22,0,2.3,.44,1.2,{b:.014});Y.box('cloth',0xe9e5da,0,.5,0,2.2,.16,1.12,{s:0,b:.05});Y.box('cloth',0x2e4a73,.25,.6,0,1.7,.08,1.16,{s:0,b:.03});Y.box('cloth',0xf2efe6,-.85,.63,0,.4,.13,.7,{s:0,b:.055});Y.solid(-1.15,0,-.6,1.15,.56,.6);Y.tube('metal',0xb08c4a,[[-1.5,2.5,-.85],[1.5,2.5,-.85]],.014);for(let k=0;k<11;k++)Y.box('cloth',0x24406a,.45+k*.1,1.28,-.85+(k%2?.035:-.035),.115,2.4,.03,{s:0,b:.01});Y.box('wood',0x6b3f22,1.55,.3,.2,.5,.6,.5,{b:.014});Y.lathe('metal',0xb08c4a,1.55,.6,.2,[[0,0],[.07,0],[.07,.012],[.012,.02],[.012,.2]],{seg:14});Y.lathe('lamp',0xffcf90,1.55,.78,.2,[[.13,0],[.08,.17]],{seg:18});Y.light({x:1.55,y:.98,z:.2,rx:-H},.16,.16,WARM,46,{hidden:true});Y.light({x:1.55,y:.77,z:.2,rx:H},.2,.2,WARM,46,{hidden:true})})
  mount(Y,'captain','b',()=>{Y.at({y:0},()=>{sign(Y,'worldmap',7.6,1.85,2.2,1.4);sign(Y,'flag',3.4,2.0,1.3,.85)})});mount(Y,'captain','r',()=>{sign(Y,'photo-crew',5.6,1.7,1.15,.78);sign(Y,'medals',7.4,1.7,.8,.6);phone(Y,3.3,1.45)});Y.at({x:-16.55,z:34.2},()=>plant(Y,0,0,0,1.25,seed(72)));model(Y,-16.6,.86,38.0-.0,1.2);Y.box('wood',0x5a3520,-16.6,.43,38,.5,.84,1.5,{b:.014})
 })})}
function recordPlayer(Y){Y.box('wood',0x7a4a2a,0,1.17,0,.5,.12,.4,{s:0,b:.01});Y.lathe('gloss',0x0c0d0f,-.05,1.23,0,[[.15,0],[.15,.006],[0,.006]],{seg:26});Y.lathe('card',0xc7301f,-.05,1.237,0,[[0,0],[.045,0]],{seg:16});Y.tube('metal',0xc3c8c7,[[.19,1.23,-.14],[.19,1.27,-.14],[.13,1.26,.08]],.006,{round:.02})}
function brief(Y){Y.room('brief',10,()=>{
 const {R}=shell(Y,'brief',{floor:'carpet',look:{hi:0x4d5a66,mid:0x5a6874,low:0x2f3a46,trim:0x2e8aa0,ceil:0x39444e,floor:0x333e4c},wall:{pitch:1.7},ceil:{pitch:1.7}});Y.at({y:DA},()=>{
  for(const [x,z] of [[3.4,32],[3.4,39],[13.2,32],[13.2,39],[8.3,31.2],[8.3,39.8]])spot(Y,x,R.h-.02,z,.1,COOL,26)
  // The table: a dark slab with a lit well in the middle, over which the chart hangs in the air (tour.js)
  Y.at({x:8.0,z:35.5},()=>{Y.box('paint',0x2a343d,0,.42,0,4.2,.84,2.6,{b:.05});Y.box('dark',0x14191d,0,.87,0,4.6,.08,3.0,{s:0,b:.03});Y.pic('sc-table',0,.9125,0,3.9,2.3,{rx:-H,glow:true});Y.light({y:.95,rx:-H},3.6,2.1,CYAN,3.2,{hidden:true});for(const s of [-1,1])Y.quad('dim',0x59e0ff,s>0?[2.302,.86,1.4]:[-2.302,.86,-1.4],[0,0,s>0?-2.8:2.8],[0,.02,0],{dull:true});Y.solid(-2.3,0,-1.5,2.3,.92,1.5)
   for(let i=0;i<4;i++)for(const s of [-1,1])if(i<4)Y.at({x:-1.7+i*1.13,z:s*2.15,ry:s>0?0:PI},()=>seat(Y,{col:0x26323d,mat:'leather'}))})
  mount(Y,'brief','r',()=>{});Y.at({x:14.98,z:35.5,ry:-H},()=>{Y.box('dark',0x12171a,0,1.85,.06,6.6,2.3,.1,{s:0,b:.03});Y.pic('sc-chart',0,1.85,.1125,6.4,2.12,{glow:true});Y.light({y:1.85,z:.14},6.2,2,[.4,.8,1],2,{hidden:true});for(const s of [-1,1])Y.box('dark',0x1a2126,s*4.0,1.7,.1,.5,2.4,.2,{s:0,b:.03})})
  Y.at({x:8,z:30.03},()=>{for(const s of [-2.6,0,2.6]){Y.box('dark',0x12171a,s,1.8,.05,2.3,1.3,.08,{s:0});Y.pic(['sc-unit1','sc-unit2','sc-unit3'][s/2.6+1],s,1.8,.0925,2.2,1.2,{glow:true})}Y.light({y:1.8,z:.12},7,1.1,CYAN,.9,{hidden:true})});Y.at({x:8,z:40.97,ry:PI},()=>{sign(Y,'whiteboard',-2.4,1.7,2.4,1.3);sign(Y,'worldmap',1.4,1.75,2.4,1.5)});Y.at({x:3.2,z:40.4,ry:PI},()=>{Y.box('paint',0x3a4752,0,.55,0,1.4,1.1,.5,{b:.02});mug(Y,.3,1.1,0);mug(Y,.42,1.1,.1,0x33475c);Y.box('dark',0x1a1e20,-.3,1.3,0,.34,.4,.3,{s:0,b:.03})})
  mount(Y,'brief','l',()=>{phone(Y,3.4,1.45);sign(Y,'rule5',8.8,1.7,.9,.62)})
 })})}
function lounge(Y){Y.room('lounge',9,()=>{
 const {R}=shell(Y,'lounge',{floor:'plank',look:{hi:0xd6d0c2,mid:0xd9d3c5,low:0x5c4a3a,trim:0xb08c4a,ceil:0xd2cfc6,floor:0xa78c6c},wall:{pitch:1.6,low:.3,top:3.2},ceil:{pitch:1.9}}),r=seed(81);Y.at({y:DA},()=>{
  for(let x=-14;x<=14;x+=4)for(const z of [48.4,53])spot(Y,x,R.h-.02,z,.11,DAY,38)
  // Two groups of sofas before the panes, a bar on the inner wall
  for(const s of [-1,1]){Y.at({x:s*9.6,z:53.4},()=>{Y.box('cloth',s<0?0x4b6a72:0x7a4a36,0,.008,0,5,.014,4.2,{s:0,b:.003});Y.lathe('wood',0x6b4a30,0,.4,0,[[0,0],[.6,0],[.62,.02],[.6,.045],[0,.045]],{seg:28});Y.lathe('metal',0x59646a,0,0,0,[[.32,0],[.32,.015],[.04,.03],[.04,.4]],{seg:16});Y.solid(-.5,0,-.5,.5,.44,.5);mug(Y,.2,.445,.1);mug(Y,-.25,.445,-.15,0x33475c);Y.pic('magazine',-.1,.4465,.22,.22,.3,{rx:-H,ry:.5});Y.at({x:-1.95,ry:H},()=>sofa(Y,0,0,0,0,2.2,0x3d4d55));Y.at({x:1.95,ry:-H},()=>sofa(Y,0,0,0,0,2.2,0x3d4d55));Y.at({z:-1.75},()=>sofa(Y,0,0,0,0,1.9,0x3d4d55))})
   plant(Y,s*16.4,0,47.2,1.7,seed(82+s));plant(Y,s*3.2,0,57.4,1.5,seed(85+s))}
  // Telescope and a low bench before the stern panes
  Y.at({x:0,z:55.9},()=>{for(let k=0;k<3;k++)Y.at({ry:k*2.09},()=>Y.tube('metal',0xb08c4a,[[0,1.15,0],[0,0,.5]],.018));Y.at({y:1.3,rx:.18},()=>{Y.lathe('metal',0xd8d2c4,0,0,0,[[0,-.5],[.04,-.5],[.045,-.3],[.07,-.28],[.07,.5],[.082,.5],[.082,.62],[.06,.62],[.06,.6],[0,.6]],{rx:H,seg:20})});Y.solid(-.3,0,-.3,.3,1.3,.3)});for(const s of [-1,1])bench(Y,s*6,0,56.8,0,2.6,0x5b3324)
  Y.at({x:-9.6,z:46.75},()=>{Y.box('wood',0x5c3a22,0,1.35,-.12,6,2.5,.26,{b:.014});for(let k=0;k<3;k++){Y.box('wood',0x7a5232,0,1.0+k*.5,.1,5.7,.03,.24,{s:0,b:.006});for(let i=0;i<18;i++)if(r()<.8)Y.lathe('gloss',[0x3f5a34,0x7a3a1c,0xd6d2c4,0x33475c,0x9fb7b9,0xb08c4a][Math.floor(r()*6)],-2.6+i*.31,1.015+k*.5,.1,[[0,0],[.045,0],[.045,.16],[.016,.22],[.016,.29],[0,.29]],{seg:10})}Y.light({y:2.52,z:.12,rx:H},5.4,.05,WARM,60);Y.solid(-3,0,-.25,3,2.6,.24)})
  Y.at({x:-9.6,z:48.7},()=>{Y.box('wood',0x5c3a22,0,.52,0,6,1.04,.5,{b:.014});Y.box('wood',0x8a5a34,0,1.07,.06,6.3,.05,.78,{s:0,b:.014});Y.tube('metal',0xb08c4a,[[-3,.22,.42],[3,.22,.42]],.022);for(let i=0;i<5;i++){Y.at({x:-2.4+i*1.2,z:.85},()=>{Y.lathe('metal',0x8d9698,0,0,0,[[.2,0],[.2,.015],[.03,.04],[.025,.7]],{seg:14});Y.lathe('leather',0x5b3324,0,.7,0,[[0,0],[.18,0],[.2,.03],[.18,.08],[0,.09]],{seg:18});Y.solid(-.17,0,-.17,.17,.78,.17)})}mug(Y,-1.1,1.095,.2);mug(Y,1.3,1.095,.16,0xb96f2c);Y.box('metal',0xaab1b1,2.5,1.34,-.02,.55,.48,.4,{s:0,b:.03});Y.box('dark',0x1a1e20,2.5,1.28,.2,.36,.2,.02,{s:0});Y.solid(-3.1,0,-.3,3.1,1.1,.44)
   for(const s of [-1.8,0,1.8]){Y.cyl('dark',0x1c2124,s,3.1,.1,.008,.9,{seg:6,open:1});Y.lathe('metal',0xb08c4a,s,2.55,.1,[[.16,0],[.13,.14],[.03,.2]],{seg:18});Y.lathe('lamp',0xffd9a0,s,2.57,.1,[[0,0],[.14,0]],{rx:PI,seg:16});Y.light({x:s,y:2.56,z:.1,rx:H},.24,.24,WARM,70,{hidden:true})}})
  Y.at({x:9.6,z:46.62},()=>{sign(Y,'painting1',-2.4,1.8,2.2,1.4);Y.box('wood',0x5c3a22,1.6,.45,.1,3.4,.9,.42,{b:.014});books(Y,0,1.2,.905,.1,r);books(Y,1.9,3.2,.905,.1,r);Y.box('wood',0xb98a52,1.55,.92,.12,.2,.02,.2,{s:0});sign(Y,'poster2',1.6,1.85,.72,1.0)});Y.at({x:4.2,z:49.4},()=>{Y.box('wood',0x8a5a34,0,.68,0,.9,.05,.9,{b:.012});Y.cyl('metal',0x59646a,0,.34,0,.04,.66,{seg:10});Y.solid(-.45,0,-.45,.45,.7,.45);Y.box('wood',0xc79a62,0,.73,0,.4,.06,.4,{s:0,b:.006});Y.pic('shogi',0,.7605,0,.38,.38,{rx:-H});for(const s of [-1,1])Y.at({x:s*.85,ry:s*H},()=>seat(Y,{arms:0,mat:'leather',col:0x5b3324}))})
 })})}

// ---- the bridge -------------------------------------------------------------------------------------
// Six-sided: two bevelled corners forward, all glass from the rail up. The helm lies in a well before the
// captain's platform.
export const POLY=[[-9,22],[-9,9.4],[-5.2,3],[5.2,3],[9,9.4],[9,22]]
const SILL=.95,TOP=3.55,LEAN=.8,LOW=-.8
export function pane(i){const [a,b]=[POLY[i],POLY[i+1]],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d);return {a,b,l,ry:Math.atan2(-d[1],d[0]),n:[-d[1]/l,d[0]/l]}}
function bridge(Y){Y.room('bridge',9,()=>{
 const L={hi:0x59656b,mid:0x6d7a80,low:0x36424b,trim:0xa33a28,ceil:0x39444a,floor:0x3e484d,seam:0x0e1113},R=ROOMS.bridge,h=R.h
 // Rear wall with the door, from the kit of the other rooms
 shell(Y,'bridge',{look:L,skip:'flr',nofloor:1,noceil:1,wall:{pitch:1.8,ribs:2}})
 Y.at({y:DT},()=>{
  for(let i=0;i<5;i++){const p=pane(i),side=i===0||i===4,from=side?0:0
   Y.at({x:p.a[0],z:p.a[1],ry:p.ry},()=>{ // x along the wall from a to b, z into the room
    const low=LOW;Y.at({y:low},()=>{const W=p.l,sh=Y.sheet(Yp(Y,[0,0,0]),Yd(Y,[W,0,0]),Yd(Y,[0,SILL-low,0]),.04),n=Math.round(W/1.5);for(let k=0;k<n;k++){Y.quad('paint',L.seam,[W*k/n,0,0],[W/n,0,0],[0,SILL-low,0],{sheet:sh});Y.plate('paint',L.low,sh,W*k/n+.01,.01,W*(k+1)/n-.01,SILL-low-.01,.025)}})
    if(i%2)Y.segs.push([p.a[0],DT+LOW-.2,p.a[1],p.b[0],DT+LOW-.2,p.b[1],6]);else Y.solid(0,LOW-.2,-.4,p.l,5,0)
    const solidAft=i===0?[5.2,p.l]:i===4?[0,p.l-5.2]:null // the side walls are glass only in their forward half
    const g0=i===4?0:solidAft?5.2:0,g1=i===4?p.l-5.2:p.l,n=Math.max(1,Math.round((g1-g0)/2.2));if(i===0){}
    Y.box('metal',0x59646a,p.l/2,SILL+.02,.02,p.l,.06,.34,{s:0,b:.012});Y.box('paint',0x2b353b,p.l/2,TOP+.12,-LEAN+.12,p.l+.8,.26,.5,{s:0,b:.02})
    const lean=Math.atan2(LEAN,TOP-SILL),len=Math.hypot(LEAN,TOP-SILL);for(let k=0;k<=n;k++)Y.at({x:g0+(g1-g0)*k/n,y:(SILL+TOP)/2,z:-LEAN/2,rx:-lean},()=>Y.box('paint',0x2b353b,0,0,.0,k===0||k===n?.26:.13,len,.2,{s:0,b:.02,no:'ud'}))
    for(let k=0;k<n;k++){const a=g0+(g1-g0)*k/n,w=(g1-g0)/n;Y.quad('shade',0xffffff,[a,SILL,-.02],[w,0,0],[0,TOP-SILL,-LEAN],{dull:true});}
    Y.light({x:(g0+g1)/2,y:(SILL+TOP)/2,z:-LEAN/2-.05,rx:-lean},g1-g0,len,[1,1,1],1,{sky:true,hidden:true})
    if(side){const a=i===0?0:p.l-5.2+.0,W=5.2;if(i===0||i===4)Y.at({x:i===0?0:p.l-5.2,y:SILL},()=>{const sh=Y.sheet(Yp(Y,[0,0,0]),Yd(Y,[W,0,0]),Yd(Y,[0,h-SILL,0]),.04);for(let k=0;k<3;k++)for(let j=0;j<2;j++){Y.quad('paint',L.seam,[W*k/3,(h-SILL)*j/2,0],[W/3,0,0],[0,(h-SILL)/2,0],{sheet:sh});Y.plate('paint',j?L.hi:L.mid,sh,W*k/3+.01,(h-SILL)*j/2+.01,W*(k+1)/3-.01,(h-SILL)*(j+1)/2-.01,.025)}})}
    if(!side||true){const a=i===0?5.2:0,b=i===4?p.l-5.2:p.l;Y.quad('paint',L.hi,[a,TOP,-LEAN+.36],[b-a,0,0],[0,h-TOP,LEAN*.0-.0],{});}
   })}
  for(const [x,z] of POLY.slice(1,5)){const d=[x*.9,z-15],l=Math.hypot(...d);Y.box('paint',0x2b353b,x+d[0]/l*.72,(TOP+h)/2-.1,z+d[1]/l*.72,.95,h-TOP+.5,.95,{s:0,b:.03})}
  // Roof, floor of the platform and of the well
  const ring=POLY.map(p=>[p[0]*1.12,p[0]===undefined?0:p[1]<9?p[1]-.9:p[1]]);Y.at({y:h,rx:H},()=>flat(Y,'paint',L.ceil,ring,1.35));
  Y.quad('deck',L.floor,[-9,0,22],[18,0,0],[0,0,-10.2]);Y.solid(-9.4,-.4,11.8,9.4,0,22.4);Y.at({y:LOW,rx:-H},()=>flat(Y,'deck',0x353e43,POLY.map(p=>[p[0],-Math.min(p[1],12)]).filter((p,i)=>true),0));Y.solid(-9.4,LOW-.4,2,9.4,LOW,12)
  // The step between them
  for(const [a,b] of [[-9,-6.6],[-5,5],[6.6,9]])Y.quad('paint',0x2c363c,[b,LOW,11.8],[a-b,0,0],[0,-LOW,0],{});for(const s of [-1,1])for(let i=0;i<4;i++)Y.box('tread',0x828b8d,s*5.8,LOW+.2*(i+1)-.1,11.8-.3*(3-i)-.0+.15-.3,1.6,.2,.3,{s:1,b:.01});for(const s of [-1,1])Y.quad('paint',0x2c363c,[s*5.8+.8,LOW,11.8],[-1.6,0,0],[0,-LOW,0],{})
  rail(Y,[[-5,0,11.9],[5,0,11.9]],.95);for(const s of [-1,1])rail(Y,[[s*6.6,0,11.9],[s*8.9,0,11.9]],.95)
  // Lights: slim lines in the roof, amber at the feet
  for(const s of [-1,1]){strip(Y,s*4.4,h,16.8,7,'z',[.86,.94,1],13,{w:.14});strip(Y,s*4.2,h,8,3.4,'z',[.86,.94,1],9,{w:.12});for(const z of [13.5,17,20.5])Y.at({x:s*8.95,y:.16,z,ry:-s*H},()=>Y.light({},.5,.05,AMBER,16))}
  // Helm and weapons, side by side before the glass
  Y.at({y:LOW},()=>{for(const [x,z,ry,a,k] of [[-2.0,5.6,0,['sc-helm','sc-horizon'],0],[2.0,5.6,0,['sc-weapon','sc-radar'],1],[-6.3,8.3,.85,['sc-flow','sc-load'],2],[6.3,8.3,-.85,['sc-radio','sc-power'],0]]){Y.at({x,z,ry},()=>desk(Y,2.4,a,{k,col:0x333f47}));Y.at({x:x+Math.sin(ry)*1.3,z:z+Math.cos(ry)*1.3,ry},()=>seat(Y,{col:0x26323d,head:1,mat:'leather'}))}
   Y.at({x:0,z:5.3},()=>{Y.box('paint',0x333f47,0,.45,0,1.2,.9,.6,{b:.03});Y.pic('sc-radar',0,.94,.0,.9,.46,{rx:-H+.0,glow:true})});Y.at({x:-2.0,z:5.75},()=>{Y.tube('dark',0x15191b,[[-.24,.98,.5],[-.24,1.16,.44],[.24,1.16,.44],[.24,.98,.5]],.022,{round:.07})})})
  // The captain's place: a round dais with chair, screens on arms
  Y.at({z:16.2},()=>{Y.lathe('paint',0x2c363c,0,0,0,[[1.75,0],[1.75,.16],[1.7,.18]],{seg:36});Y.lathe('deck',0x4a555b,0,.18,0,[[1.7,0],[0,0]],{seg:36});Y.lathe('dim',0xff7a3a,0,.075,0,[[1.756,0],[1.756,.018]],{seg:36});Y.solid(-1.5,0,-1.5,1.5,.18,1.5);captainChair(Y)})
  Y.at({x:-1.75,z:18.6},()=>seat(Y,{col:0x26323d,mat:'leather',head:1}));Y.at({x:1.75,z:18.6},()=>seat(Y,{col:0x26323d,mat:'leather',head:1}))
  // Stations along the sides
  for(const s of [-1,1])for(let i=0;i<3;i++){Y.at({x:s*8.45,z:13.4+i*2.7,ry:-s*H},()=>desk(Y,2.4,[['sc-radio','sc-chartS'],['sc-radar','sc-cam1'],['sc-core','sc-flow'],['sc-load','sc-bay'],['sc-helm','sc-radio'],['sc-power','sc-cam2']][i+(s>0?3:0)],{k:i,col:0x333f47}));Y.at({x:s*7.1,z:13.4+i*2.7,ry:-s*H},()=>seat(Y,{col:0x26323d,mat:'leather'}))}
  // Great screens under the roof, the frame they hang from
  Y.at({y:3.95,z:10.6},()=>{Y.box('paint',0x2b353b,0,.5,0,9.6,.14,.3,{s:0,b:.03});for(const [x,a,ry] of [[-3.15,'sc-big1',.16],[0,'sc-big2',0],[3.15,'sc-big3',-.16]])Y.at({x,rx:.16,ry},()=>{Y.box('dark',0x12171a,0,0,-.04,3,1.02,.09,{s:0,b:.02});Y.pic(a,0,0,.0075,2.9,.93,{glow:true})});Y.light({z:.1,rx:.4},8.6,.8,CYAN,.5,{hidden:true})})
  Y.at({z:21.98,ry:PI},()=>{for(const s of [-1,1]){sign(Y,'plaque'+(s>0?2:1),s*2.6,1.7,1.2,.8);for(let k=0;k<3;k++)Y.at({x:s*(5+k*.95),z:.36},()=>rackUnit(Y,k+(s>0?3:0)))}sign(Y,'sg-lift',0,2.78,1.2,.24);extinguisher(Y,-1.7);phone(Y,1.75,1.45)});for(const s of [-1,1])pipes(Y,[[[[s*8.6,4.3,12],[s*8.6,4.3,21.8]],.08,0x4d5a61],[[[s*8.35,4.42,12],[s*8.35,4.42,21.8]],.05,0x8d9698]])
 })})}
// A flat many-cornered face in the plane of its frame, facing +z.
function flat(Y,mat,col,line,pitch){const b=Y.bin(mat),xs=line.map(p=>p[0]),ys=line.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sh=Y.sheet(Yp(Y,[x0,y0,0]),Yd(Y,[x1-x0,0,0]),Yd(Y,[0,y1-y0,0]),pitch?.03:.004),n=[...Yd(Y,[0,0,1])]
 let P=line.slice(),area=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];area+=p[0]*q[1]-q[0]*p[1]});if(area<0)P.reverse()
 const c=[xs.reduce((a,b)=>a+b)/xs.length,ys.reduce((a,b)=>a+b)/ys.length],at=p=>{const w=Yp(Y,[p[0],p[1],0]),a=Y.on(sh,w);return Y.vert(b,w,n,pitch?0x20282c:col,0,0,sh,a[0],a[1])},m=at(c),id=P.map(at);for(let i=0;i<id.length;i++)b.i.push(m,id[i],id[(i+1)%id.length])
 if(pitch){const inside=(x,y)=>P.every((p,i)=>{const q=P[(i+1)%P.length];return (q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])>=-.001}),nx=Math.round((x1-x0)/pitch),ny=Math.round((y1-y0)/pitch),w=(x1-x0)/nx,d=(y1-y0)/ny;for(let i=0;i<nx;i++)for(let k=0;k<ny;k++){const a=x0+i*w,e=y0+k*d;if([[a,e],[a+w,e],[a+w,e+d],[a,e+d]].every(p=>inside(...p)))Y.plate('paint',col,sh,a-x0+.01,e-y0+.01,a-x0+w-.01,e-y0+d-.01,.022,.01)}}}
function captainChair(Y){Y.at({y:.18},()=>{const c=0x3a1d14;Y.lathe('metal',0x59646a,0,0,0,[[.42,0],[.42,.03],[.16,.08],[.12,.4]],{seg:22});Y.box('leather',c,0,.5,0,.66,.16,.62,{s:0,b:.05});Y.at({y:.56,z:.3,rx:.16},()=>{Y.box('leather',c,0,.46,0,.62,.92,.14,{s:0,b:.055});Y.box('leather',c,0,1.0,-.02,.4,.22,.12,{s:0,b:.05});Y.box('paint',0x2b353b,0,.45,.085,.66,.98,.05,{s:0,b:.03})})
 for(const s of [-1,1]){Y.box('paint',0x2b353b,s*.42,.72,-.02,.16,.1,.66,{s:0,b:.025});Y.box('leather',c,s*.42,.785,.08,.14,.03,.34,{s:0,b:.012});Y.pic('keysB',s*.42,.7725,-.2,.13,.2,{rx:-H});Y.tube('metal',0x59646a,[[s*.5,.7,-.1],[s*.72,.85,-.35],[s*.72,1.02,-.5]],.02,{round:.1});Y.at({x:s*.72,y:1.12,z:-.52,ry:-s*.6+0,rx:0},()=>{Y.box('dark',0x14181b,0,0,-.02,.42,.28,.03,{s:0});Y.pic(s<0?'sc-radar':'sc-log',0,0,-.003,.39,.25,{glow:true})})}Y.solid(-.5,0,-.3,.5,.6,.45)})}
