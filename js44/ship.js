// The assault carrier KAZAKIRI: where every room lies, how rooms are joined, and the walls, floors, doors
// and small fittings that all of them share. What stands in each room is in rooms.js, the hull in hull.js.
// Metres. The bow points to -z, starboard is +x, the hangar floor is at 0.
import {Yard,seed} from './yard.js'
export const NAME='カザキリ',CODE='LS-07'
const D=11.2,C=15.6,B=33
export const DECKS=[{id:'c',jp:'格納甲板',no:'第4甲板',y:0},{id:'b',jp:'居住甲板',no:'第3甲板',y:D},{id:'a',jp:'士官甲板',no:'第2甲板',y:C},{id:'t',jp:'艦橋甲板',no:'第1甲板',y:B}]
// x0,x1,z0,z1 clear of the walls; y floor; h height; see: what may be in view through glass
export const ROOMS={
 hangar:{jp:'格納庫',deck:0,x0:-20,x1:20,z0:-46,z1:22,y:0,h:25,den:3,see:['ready','control']},
 lobbyC:{jp:'格納甲板ロビー',deck:0,x0:-3.4,x1:3.4,z0:22.4,z1:29,y:0,h:3.2},
 shop:{jp:'整備工場',deck:0,x0:-20,x1:-3.8,z0:22.4,z1:38,y:0,h:6.4,den:7},
 corrC:{jp:'格納甲板通路',deck:0,x0:-1.3,x1:1.3,z0:29.4,z1:38,y:0,h:2.8},
 store:{jp:'補給倉庫',deck:0,x0:1.7,x1:13,z0:29.4,z1:38,y:0,h:3.6},
 engine:{jp:'機関室',deck:0,x0:-13,x1:13,z0:38.4,z1:62,y:0,h:10,den:6},
 lobbyB:{jp:'居住甲板ロビー',deck:1,x0:-3.4,x1:3.4,z0:22.4,z1:28.9,y:D,h:2.9},
 stair:{jp:'階段室',deck:1,x0:-7.2,x1:-3.8,z0:22.4,z1:28.9,y:D,h:7.4},
 ready:{jp:'パイロット待機室',deck:1,x0:6.6,x1:20,z0:22.4,z1:28.9,y:D,h:3.1,see:['hangar']},
 control:{jp:'格納庫管制室',deck:1,x0:-20,x1:-7.6,z0:22.4,z1:28.9,y:D,h:3.1,see:['hangar']},
 cross:{jp:'居住甲板 横通路',deck:1,x0:-20,x1:20,z0:29.3,z1:31.7,y:D,h:2.7,sky:true},
 corrB:{jp:'居住区通路',deck:1,x0:-1.3,x1:1.3,z0:32.1,z1:61,y:D,h:2.7},
 mess:{jp:'食堂',deck:1,x0:-17,x1:-1.7,z0:33,z1:55,y:D,h:3.4,sky:true},
 wash:{jp:'浴室・洗面所',deck:1,x0:-17,x1:-1.7,z0:55.4,z1:61,y:D,h:2.7},
 crew1:{jp:'乗組員室 301',deck:1,x0:1.7,x1:8.3,z0:33,z1:37,y:D,h:2.7,den:13},
 crew2:{jp:'乗組員室 302',deck:1,x0:1.7,x1:8.3,z0:37.4,z1:41.4,y:D,h:2.7,den:13},
 crew3:{jp:'乗組員室 303',deck:1,x0:1.7,x1:8.3,z0:41.8,z1:45.8,y:D,h:2.7,den:13},
 crew4:{jp:'乗組員室 304',deck:1,x0:1.7,x1:8.3,z0:46.2,z1:50.2,y:D,h:2.7,den:13},
 med:{jp:'医務室',deck:1,x0:1.7,x1:13,z0:50.6,z1:58,y:D,h:2.9},
 lobbyA:{jp:'士官甲板ロビー',deck:2,x0:-3.4,x1:3.4,z0:22.4,z1:28.9,y:C,h:2.9},
 corrA:{jp:'士官甲板通路',deck:2,x0:-1.3,x1:1.3,z0:29.3,z1:46,y:C,h:2.7},
 captain:{jp:'艦長室',deck:2,x0:-17,x1:-1.7,z0:30,z1:39,y:C,h:3.1,den:12,sky:true},
 brief:{jp:'作戦室',deck:2,x0:1.7,x1:15,z0:30,z1:41,y:C,h:3.4},
 lounge:{jp:'展望ラウンジ',deck:2,x0:-17,x1:17,z0:46.4,z1:58,y:C,h:3.6,sky:true},
 lobbyD:{jp:'艦橋ロビー',deck:3,x0:-3.4,x1:3.4,z0:22.4,z1:28,y:B,h:2.9},
 bridge:{jp:'艦橋',deck:3,x0:-9,x1:9,z0:3,z1:22,y:B,h:4.6,den:9,sky:true},
 deck:{jp:'上甲板',deck:3,x0:-40,x1:40,z0:-150,z1:110,y:27,h:90,den:0,sky:true}
}
for(let i=0;i<4;i++)ROOMS['lift'+'CBAT'[i]]={jp:'昇降機',deck:i,x0:3.8,x1:6.2,z0:24.4,z1:26.8,y:DECKS[i].y,h:2.55,den:14,lift:i}
// How strongly the lamps of a room burn
export const LIT={hangar:6,lobbyC:8,shop:4.5,corrC:9,store:20,engine:9,lobbyB:7,stair:10,ready:8,control:13,cross:7,corrB:7,mess:7,wash:11,crew1:9,crew2:9,crew3:9,crew4:9,med:12,lobbyA:7,corrA:11,captain:32,brief:16,lounge:20,bridge:32,lobbyD:7,liftC:2.4,liftB:2.4,liftA:2.4,liftT:2.4}
// Doors. ax: the wall they stand in runs across this axis. `at` is the middle of the opening on the other.
// from,to: the faces of the two walls. kind: slide (two leaves), side (one leaf), open (no leaf), lift, lock.
export const DOORS=[
 {id:'hangarC',a:'hangar',b:'lobbyC',ax:'z',from:22,to:22.4,at:0,y:0,w:2.6,h:2.5,kind:'slide',tone:'y'},
 {id:'hangarS',a:'hangar',b:'shop',ax:'z',from:22,to:22.4,at:-12,y:0,w:6,h:5,kind:'slide',tone:'y',slow:1},
 {id:'shop',a:'shop',b:'lobbyC',ax:'x',from:-3.8,to:-3.4,at:26,y:0,w:1.6,h:2.3,kind:'slide'},
 {id:'corrC',a:'lobbyC',b:'corrC',ax:'z',from:29,to:29.4,at:0,y:0,w:2.2,h:2.5,kind:'open'},
 {id:'store',a:'corrC',b:'store',ax:'x',from:1.3,to:1.7,at:33.5,y:0,w:1.8,h:2.3,kind:'slide'},
 {id:'engine',a:'corrC',b:'engine',ax:'z',from:38,to:38.4,at:0,y:0,w:1.8,h:2.4,kind:'slide',tone:'r'},
 {id:'hangarB',a:'hangar',b:'lobbyB',ax:'z',from:22,to:22.4,at:0,y:D,w:2,h:2.4,kind:'slide',tone:'y'},
 {id:'stairB',a:'stair',b:'lobbyB',ax:'x',from:-3.8,to:-3.4,at:27.6,y:D,w:1.4,h:2.3,kind:'open'},
 {id:'crossB',a:'lobbyB',b:'cross',ax:'z',from:28.9,to:29.3,at:0,y:D,w:3.6,h:2.4,kind:'open'},
 {id:'ready',a:'ready',b:'cross',ax:'z',from:28.9,to:29.3,at:10,y:D,w:1.6,h:2.3,kind:'slide'},
 {id:'control',a:'control',b:'cross',ax:'z',from:28.9,to:29.3,at:-12,y:D,w:1.6,h:2.3,kind:'slide'},
 {id:'corrB',a:'cross',b:'corrB',ax:'z',from:31.7,to:32.1,at:0,y:D,w:2.2,h:2.4,kind:'open'},
 {id:'mess',a:'mess',b:'corrB',ax:'x',from:-1.7,to:-1.3,at:36.4,y:D,w:2.2,h:2.3,kind:'slide',tone:'w'},
 {id:'wash',a:'wash',b:'corrB',ax:'x',from:-1.7,to:-1.3,at:58.2,y:D,w:1.2,h:2.2,kind:'side'},
 {id:'crew1',a:'corrB',b:'crew1',ax:'x',from:1.3,to:1.7,at:34.2,y:D,w:1,h:2.15,kind:'side'},
 {id:'crew2',a:'corrB',b:'crew2',ax:'x',from:1.3,to:1.7,at:38.6,y:D,w:1,h:2.15,kind:'side'},
 {id:'crew3',a:'corrB',b:'crew3',ax:'x',from:1.3,to:1.7,at:43,y:D,w:1,h:2.15,kind:'side'},
 {id:'crew4',a:'corrB',b:'crew4',ax:'x',from:1.3,to:1.7,at:47.4,y:D,w:1,h:2.15,kind:'side'},
 {id:'med',a:'corrB',b:'med',ax:'x',from:1.3,to:1.7,at:54,y:D,w:1.6,h:2.3,kind:'slide',tone:'g'},
 {id:'stairA',a:'stair',b:'lobbyA',ax:'x',from:-3.8,to:-3.4,at:27.6,y:C,w:1.4,h:2.3,kind:'open'},
 {id:'corrA',a:'lobbyA',b:'corrA',ax:'z',from:28.9,to:29.3,at:0,y:C,w:2.2,h:2.4,kind:'open'},
 {id:'captain',a:'captain',b:'corrA',ax:'x',from:-1.7,to:-1.3,at:32.2,y:C,w:1.2,h:2.25,kind:'side',tone:'n'},
 {id:'brief',a:'corrA',b:'brief',ax:'x',from:1.3,to:1.7,at:35.5,y:C,w:1.8,h:2.3,kind:'slide',tone:'n'},
 {id:'xo',a:null,b:'corrA',ax:'x',from:-1.7,to:-1.3,at:42.6,y:C,w:1,h:2.15,kind:'lock'},
 {id:'cag',a:'corrA',b:null,ax:'x',from:1.3,to:1.7,at:43.6,y:C,w:1,h:2.15,kind:'lock'},
 {id:'lounge',a:'corrA',b:'lounge',ax:'z',from:46,to:46.4,at:0,y:C,w:2,h:2.35,kind:'slide'},
 {id:'bridge',a:'bridge',b:'lobbyD',ax:'z',from:22,to:22.4,at:0,y:B,w:2,h:2.45,kind:'slide',tone:'r'},
 {id:'outside',a:'deck',b:'lobbyD',ax:'x',from:-3.8,to:-3.4,at:25.4,y:B,w:1.2,h:2.2,kind:'side',tone:'y'},
 ...DECKS.map((d,i)=>({id:'lift'+i,a:'lobby'+'CBAD'[i],b:'lift'+'CBAT'[i],ax:'x',from:3.4,to:3.8,at:25.6,y:d.y,w:1.5,h:2.2,kind:'lift',lift:i}))
]
// Panes: same bookkeeping as doors. sky: what lies behind is the open air.
export const PANES=[
 {a:'hangar',b:'ready',ax:'z',from:22,to:22.4,at:13.4,y:D+.95,w:11,h:1.75,split:5},
 {a:'hangar',b:'control',ax:'z',from:22,to:22.4,at:-13.8,y:D+.85,w:11,h:1.9,split:5},
 ...[-20,20].map((x,i)=>({[i?'a':'b']:'cross',ax:'x',from:i?20:-20.35,to:i?20.35:-20,at:30.5,y:D+.95,w:1.3,h:1.2,sky:true})),
 ...[37,40.4,43.8,47.2].map(z=>({b:'mess',ax:'x',from:-17.35,to:-17,at:z,y:D+.95,w:2.6,h:1.6,sky:true})),
 ...[32.4,36].map(z=>({b:'captain',ax:'x',from:-17.35,to:-17,at:z,y:C+.8,w:2.9,h:1.75,sky:true})),
 ...[0,1].flatMap(i=>[49.3,52.6,55.9].map(z=>({[i?'a':'b']:'lounge',ax:'x',from:i?17:-17.35,to:i?17.35:-17,at:z,y:C+.35,w:3,h:2.75,sky:true}))),
 ...[-13,-6.5,0,6.5,13].map(x=>({a:'lounge',ax:'z',from:58,to:58.35,at:x,y:C+.35,w:6,h:2.75,sky:true}))
]
const TONE={y:0xc98d1f,r:0xa33a28,g:0x3b8f6a,n:0x2e4a73,w:0xb96f2c,t:0x2f7c86},K=.012
export const LOOKS={
 deck0:{hi:0xa9aeab,mid:0xb4b8b3,low:0x59646a,trim:TONE.y,ceil:0x8f9695,floor:0x6d7474,seam:0x15191c},
 deck1:{hi:0xc6c8c1,mid:0xcfd0c8,low:0x667c82,trim:TONE.t,ceil:0xb6bab6,floor:0x7a8486,seam:0x1a1f22},
 deck2:{hi:0xcfcdc4,mid:0xd6d3c8,low:0x4c5a70,trim:0xb08c4a,ceil:0xbcbdb8,floor:0x5b6573,seam:0x1a1f24},
 deck3:{hi:0x9aa2a6,mid:0xa9b0b2,low:0x3d4a55,trim:TONE.r,ceil:0x6f777c,floor:0x545d63,seam:0x111417}
}
// ---- walls ------------------------------------------------------------------------------------------
// The openings of a room: for each of its four walls [from, to, bottom, top] in metres from the wall's corner.
export function openings(name){
 const R=ROOMS[name],out={f:[],b:[],l:[],r:[]}
 for(const [list,pane] of [[DOORS,0],[PANES,1]])for(const d of list){
  if(d.a!==name&&d.b!==name)continue
  const low=d.b===name // the room lies behind the `to` face
  const side=d.ax==='z'?(low?'f':'b'):(low?'l':'r'),a=d.at-d.w/2,c=d.at+d.w/2
  const s={f:[a-R.x0,c-R.x0],b:[R.x1-c,R.x1-a],l:[R.z1-c,R.z1-a],r:[a-R.z0,c-R.z0]}[side]
  out[side].push({s0:s[0],s1:s[1],t0:d.y-R.y,t1:d.y-R.y+d.h,d,pane:!!pane})
 }
 return out
}
export const wallFrame=(R,side)=>({f:{x:R.x0,y:R.y,z:R.z0,ry:0},b:{x:R.x1,y:R.y,z:R.z1,ry:Math.PI},l:{x:R.x0,y:R.y,z:R.z1,ry:Math.PI/2},r:{x:R.x1,y:R.y,z:R.z0,ry:-Math.PI/2}})[side]
const wide=(R,side)=>side==='f'||side==='b'?R.x1-R.x0:R.z1-R.z0
// Panelled wall in its own frame: x along the wall, y up, z into the room.
export function wall(Y,W,h,holes,L,o={}){
 const G=o.big?4:1,sheet=Y.sheet(Yp(Y,[0,0,0]),Yd(Y,[W,0,0]),Yd(Y,[0,h,0]),.041*G),pitch=o.pitch||1.5,low=o.low??1,top=o.top??Math.min(h-.25,2.35),mat=o.mat||'paint'
 let S=[0,W];const n=Math.max(1,Math.round(W/pitch));for(let i=1;i<n;i++)S.push(W*i/n)
 for(const q of holes)S.push(q.s0-.13,q.s1+.13)
 S=[...new Set(S.map(s=>+Math.min(W,Math.max(0,s)).toFixed(3)))].sort((a,b)=>a-b);S=S.filter((s,i)=>!i||s-S[i-1]>.05||i===S.length-1)
 const T0=[0,.12,low,top,h];if(h>5)for(let t=top+2.2;t<h-1;t+=2.6)T0.push(t)
 for(let i=0;i+1<S.length;i++){
  const a=S[i],b=S[i+1],m=(a+b)/2,own=holes.filter(q=>m>q.s0-.13&&m<q.s1+.13)
  let T=[...T0];for(const q of own)T.push(q.t0-(q.pane?.13:0),q.t1+.13);T=[...new Set(T.map(t=>+Math.min(h,Math.max(0,t)).toFixed(3)))].sort((x,y)=>x-y)
  for(let k=0;k+1<T.length;k++){
   const c=T[k],e=T[k+1],t=(c+e)/2;if(e-c<.02||own.some(q=>t>q.t0-(q.pane?.13:0)&&t<q.t1+.13))continue
   Y.quad(mat,L.seam,[a,c,0],[b-a,0,0],[0,e-c,0],{sheet})
   const kick=e<=.121,col=kick?0x2a3034:e<=low+.001?L.low:t>top?L.hi:L.mid
   Y.plate(kick?'dark':mat,col,sheet,a+K*G/2,c+K*G/2,b-K*G/2,e-K*G/2,(kick?.03:.02)*G,.014*G)
  }
 }
 if(L.trim&&!o.plain){ // the coloured line that leads along the wall
  let from=0;const cut=holes.filter(q=>q.t0<low+.06&&q.t1>low).sort((a,b)=>a.s0-b.s0);for(const q of [...cut,{s0:W+.13,s1:W}]){if(q.s0-.13-from>.1)Y.plate(mat,L.trim,sheet,from+.01,low-.035*G,q.s0-.14,low+.035*G,.034*G,.006*G);from=q.s1+.13}
 }
 if(o.ribs)for(let i=1;i<n;i+=o.ribs){const s=W*i/n;if(holes.some(q=>s>q.s0-.3&&s<q.s1+.3))continue;Y.box(mat,L.rib??L.low,s,h/2,.05,.11,h,.1,{s:0,no:'fud'})}
 return sheet
}
const Yp=(Y,p)=>{const {r,t}=Y.m;return [r[0]*p[0]+r[1]*p[1]+r[2]*p[2]+t[0],r[3]*p[0]+r[4]*p[1]+r[5]*p[2]+t[1],r[6]*p[0]+r[7]*p[1]+r[8]*p[2]+t[2]]}
const Yd=(Y,p)=>{const {r}=Y.m;return [r[0]*p[0]+r[1]*p[1]+r[2]*p[2],r[3]*p[0]+r[4]*p[1]+r[5]*p[2],r[6]*p[0]+r[7]*p[1]+r[8]*p[2]]}
// The frame around an opening and its half of the way through the wall. Same frame as the wall.
function jamb(Y,q,L){
 const {s0,s1,t0,t1,d,pane}=q,dep=Math.abs(d.to-d.from),half=pane&&d.sky||!d.a||!d.b?dep:dep/2,col=pane?0x3a4348:d.tone?TONE[d.tone]:L.low,f=.13,w=s1-s0,m=(s0+s1)/2
 for(const i of [0,1])Y.box('paint',col,i?s1+f/2:s0-f/2,(t0+t1)/2+(pane?0:f/2),.02,f,t1-t0+(pane?2*f:f),.09,{s:0,b:.018,no:'f'})
 Y.box('paint',col,m,t1+f/2,.02,w,f,.09,{s:0,b:.018,no:'flr'});if(pane)Y.box('paint',col,m,t0-f/2,.02,w,f,.09,{s:0,b:.018,no:'flr'})
 const dark=pane?0x2b3236:0x343c41
 Y.quad('paint',dark,[s0,t0,0],[0,0,-half],[0,t1-t0,0]);Y.quad('paint',dark,[s1,t0,-half],[0,0,half],[0,t1-t0,0]);Y.quad('paint',dark,[s0,t1,-half],[w,0,0],[0,0,half]);Y.quad(pane?'paint':'metal',pane?dark:0x7d8385,[s0,t0,0],[w,0,0],[0,0,-half])
 if(pane){
  const n=d.split||1;for(let i=1;i<n;i++)Y.box('paint',0x2f373c,s0+w*i/n,(t0+t1)/2,-half*.5,.07,t1-t0,half*.9,{s:0,no:'ud'})
  if(!q.back)Y.quad(d.sky?'shade':'glass',0xffffff,[s0,t0,-half*(d.sky?.6:.98)],[w,0,0],[0,t1-t0,0],{dull:true})
  if(d.sky)Y.light({x:m,y:(t0+t1)/2,z:-half},w,t1-t0,[1,1,1],1,{sky:true,hidden:true})
  else if(!d.sky)Y.light({x:m,y:(t0+t1)/2,z:-half},w,t1-t0,q.back?[.9,.95,1]:[1,.93,.8],q.back?.35:.5,{hidden:true})
 }else if(d.kind!=='open'&&t1-t0<4){ // the lamp and the plate beside a door
  Y.box('dark',0x1c2226,s1+f+.16,t0+1.18,.02,.13,.2,.05,{s:0,b:.01,no:'f'});Y.quad('dim',d.kind==='lock'?0xff3a22:0x3affb0,[s1+f+.12,t0+1.21,.047],[.08,0,0],[0,.03,0],{dull:true})
  for(let i=0;i<6;i++)Y.box('dark',0x4d565b,s1+f+.13+(i%3)*.03,t0+1.12+(i/3|0)*.03,.046,.02,.02,.008,{s:0,b:0,no:'f'})
 }
}
export const RECT=(name)=>ROOMS[name]
// Walls, floor and ceiling of a room with all its openings.
export function shell(Y,name,o={}){
 const R=ROOMS[name],L={...LOOKS['deck'+R.deck],...o.look},holes=openings(name),W=R.x1-R.x0,Dp=R.z1-R.z0,sheets={}
 for(const side of 'fblr'){
  if(o.skip?.includes(side))continue
  Y.at(wallFrame(R,side),()=>{const w=wide(R,side);sheets[side]=wall(Y,w,R.h,holes[side],L,{...o.wall,...o[side]});for(const q of holes[side])jamb(Y,{...q,back:q.pane&&!q.d.sky&&q.d.b===name},L)
   // What stops a walker: the wall between its doorways.
   const gaps=holes[side].filter(q=>!q.pane&&q.d.kind!=='lock'),cut=[...new Set([-.4,w+.4,...gaps.flatMap(q=>[q.s0,q.s1])])].sort((a,b)=>a-b);for(let i=0;i+1<cut.length;i++){const m=(cut[i]+cut[i+1])/2;let t=-.2;for(const q of gaps.filter(q=>m>q.s0&&m<q.s1).sort((a,b)=>a.t0-b.t0)){if(q.t0>t+.3)Y.solid(cut[i],t,-.4,cut[i+1],q.t0,0);t=q.t1}if(t<R.h)Y.solid(cut[i],t,-.4,cut[i+1],R.h,0)}
  })
 }
 if(!o.nofloor){
  sheets.floor=Y.quad(o.floor||'deck',L.floor,[R.x0,R.y,R.z1],[W,0,0],[0,0,-Dp],{den:o.fden});Y.solid(R.x0-.4,R.y-.4,R.z0-.4,R.x1+.4,R.y,R.z1+.4)
 }
 if(!o.noceil)sheets.ceil=ceiling(Y,R,L,o.ceil)
 return {R,L,sheets,holes}
}
export function ceiling(Y,R,L,o={}){
 const W=R.x1-R.x0,Dp=R.z1-R.z0,h=o.h??R.h,s=Y.sheet(Yp(Y,[R.x0,R.y+h,R.z0]),Yd(Y,[W,0,0]),Yd(Y,[0,0,Dp]),.03),p=o.pitch||1.3,nx=Math.max(1,Math.round(W/p)),nz=Math.max(1,Math.round(Dp/p))
 Y.quad('paint',L.seam,[R.x0,R.y+h,R.z0],[W,0,0],[0,0,Dp],{sheet:s});for(let i=0;i<nx;i++)for(let k=0;k<nz;k++)Y.plate('paint',L.ceil,s,W*i/nx+.01,Dp*k/nz+.01,W*(i+1)/nx-.01,Dp*(k+1)/nz-.01,.018,.01);return s
}
// ---- fittings ----------------------------------------------------------------------------------------
export const WARM=[1,.87,.70],COOL=[.86,.95,1],DAY=[1,.96,.9],CYAN=[.35,.9,1],AMBER=[1,.6,.22],RED=[1,.16,.08]
export const hex=c=>c.reduce((a,q)=>a*256+Math.round(255*Math.min(1,q)**.55),0)
// A tube light under the ceiling, l metres long along `ax`.
export function strip(Y,x,y,z,l,ax='z',rgb=DAY,power=6,o={}){
 const w=o.w||.2;Y.at({x,y,z,ry:ax==='x'?Math.PI/2:0},()=>{Y.box('metal',0x6a7276,0,-.035,0,w+.1,.07,l+.1,{s:0,b:.015,no:'u',dull:1});Y.light({y:-.073,rx:Math.PI/2},w,l,rgb,power,{col:hex(rgb)})
  if(o.cage)for(let k=-l/2+.2;k<l/2;k+=.3)Y.box('metal',0x3a4146,0,-.1,k,w+.12,.012,.012,{s:0,b:0})})
}
// A round lamp let into the ceiling.
export function spot(Y,x,y,z,r=.11,rgb=WARM,power=22){Y.lathe('metal',0x8f979a,x,y,z,[[r+.035,0],[r+.03,-.022],[r,-.024]],{seg:16});Y.light({x,y:y-.012,z,rx:Math.PI/2},r*1.7,r*1.7,rgb,power,{hidden:true});Y.lathe('lamp',hex(rgb),x,y-.012,z,[[0,0],[r,0]],{seg:14,down:1})}
export function rail(Y,pts,h=1.05,o={}){
 const c=o.col??0xc7ccca;Y.tube('metal',c,pts.map(p=>[p[0],p[1]+h,p[2]]),.024,{seg:8,long:2.4});for(const k of o.mids||[.36,.7])Y.tube('metal',c,pts.map(p=>[p[0],p[1]+h*k,p[2]]),.013,{seg:6,long:2.4})
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(l/(o.gap||1.5)));for(let k=i>1?1:0;k<=n;k++){const t=k/n,p=a.map((e,j)=>e+(b[j]-e)*t);Y.cyl('metal',c,p[0],p[1]+h/2,p[2],.02,h,{seg:7,b:0,open:1});Y.box('metal',0x6d7577,p[0],p[1]+.012,p[2],.1,.024,.1,{s:0,b:0,no:'d'})}
  if(!o.free){const dx=b[0]-a[0],dz=b[2]-a[2];if(Math.abs(dx)<.01||Math.abs(dz)<.01)Y.solid(Math.min(a[0],b[0])-.04,Math.min(a[1],b[1]),Math.min(a[2],b[2])-.04,Math.max(a[0],b[0])+.04,Math.max(a[1],b[1])+h,Math.max(a[2],b[2])+.04);else Y.segs.push([...Yp(Y,a),...Yp(Y,b),h])}}
}
// Everything below stands in the frame of a wall or of the floor: x along, y up, z out of the wall.
export function sign(Y,art,x,y,w,h,o={}){Y.box('dark',0x23292d,x,y,.025,w+.03,h+.03,.034,{s:0,b:.006,no:'f'});Y.pic(art,x,y,.0445,w,h,{glow:o.glow})}
export function hang(Y,art,x,y,z,w,h,o={}){ // a sign that hangs from the ceiling and reads from both sides
 Y.at({x,y,z,ry:o.ry||0},()=>{Y.box(o.glow?'dark':'paint',0x1d2327,0,0,0,w+.05,h+.05,.07,{s:0});for(const k of [0,1])Y.pic(k&&(o.back||Y.art[art+'~']&&art+'~')||art,0,0,k?-.037:.037,w,h,{ry:k?Math.PI:0,glow:o.glow});for(const s of [-1,1])Y.cyl('metal',0x8a9194,s*w*.38,h/2+(o.drop||.12)/2+.02,0,.01,o.drop||.12,{seg:6,open:1,b:0})})
}
export function extinguisher(Y,x,y=0){Y.at({x,y,z:.14},()=>{Y.lathe('paint',0xb3261c,0,.18,0,[[0,0],[.07,.005],[.075,.03],[.075,.36],[.055,.43],[.025,.46],[.025,.5]],{seg:14});Y.box('dark',0x15181a,0,.70,.01,.05,.05,.11,{s:0});Y.tube('dark',0x111416,[[.03,.69,.02],[.11,.62,.03],[.1,.36,.05]],.011,{round:.08,seg:6});Y.box('metal',0x8b9194,0,.42,-.09,.2,.05,.03,{s:0});Y.box('print',0xffffff,0,.4,.0,.001,.001,.001,{s:0,b:0,no:'lrudfb'})})}
export function vent(Y,x,y,w=.6,h=.34){Y.box('metal',0x5a6368,x,y,.015,w,h,.03,{s:0,b:.008,no:'f'});for(let i=0;i<Math.round(h/.045);i++)Y.box('dark',0x1a1f22,x,y-h/2+.03+i*.045,.034,w-.08,.016,.012,{s:0,b:0,no:'fud',rx:.5})}
export function phone(Y,x,y){Y.box('paint',0x3c4a55,x,y,.05,.2,.32,.1,{s:0});Y.box('dark',0x111517,x-.04,y+.02,.115,.055,.24,.05,{s:0,b:.02});Y.pic('keypad',x+.045,y+.03,.102,.075,.12);Y.tube('dark',0x101315,[[x-.04,y-.12,.12],[x-.02,y-.28,.12],[x+.05,y-.24,.09],[x+.06,y-.15,.08]],.007,{round:.07,seg:5})}
export function duct(Y,pts,w=.4,h=.28,col=0x8e9698){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),ry=Math.atan2(dx,dz);Y.at({x:(a[0]+b[0])/2,y:a[1],z:(a[2]+b[2])/2,ry},()=>{Y.box('metal',col,0,0,0,w,h,l,{s:0,b:.02});for(let k=-l/2+.6;k<l/2;k+=1.2)Y.box('metal',0x6e7679,0,0,k,w+.05,h+.05,.05,{s:0,b:.006,dull:1})})}}
export function pipes(Y,list){for(const [pts,r,c,mat] of list){Y.tube(mat||'metal',c,pts,r,{seg:r>.12?14:9,round:r*3.2,long:1.5})
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(...a.map((e,k)=>b[k]-e));if(l<1.6)continue;const n=Math.round(l/2.4);for(let k=0;k<n;k++){const t=(k+.5)/n,p=a.map((e,j)=>e+(b[j]-e)*t),ax=Math.abs(b[0]-a[0])>l*.7?'x':Math.abs(b[1]-a[1])>l*.7?'y':'z';Y.cyl('metal',0x555e62,...p,r*1.35,.05,{seg:12,b:.006,rz:ax==='x'?Math.PI/2:0,rx:ax==='z'?Math.PI/2:0})}}}}
// A desk instrument: a cabinet with a slanting face of keys and one or more screens. Faces +z, 1 m deep.
export function desk(Y,w,arts,o={}){
 const c=o.col??0x48525a,h=.72;Y.box('paint',c,0,h/2,-.05,w,h,.55,{b:.02});Y.at({y:h,z:.18,rx:.22},()=>{Y.box('paint',c,0,.03,0,w,.06,.62,{s:0,b:.02});const n=Math.max(1,Math.round(w/.62));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;Y.pic(['keysA','keysB','keysC'][(i+(o.k||0))%3],x,.0625,.02,w/n*.9,.46,{rx:-Math.PI/2,glow:false})}})
 const k=arts.length,W=w/k;arts.forEach((a,i)=>Y.at({x:(i-(k-1)/2)*W,y:h+.36,z:-.14,rx:-.16},()=>{Y.box('dark',0x14181b,0,0,-.03,W-.04,.52,.07,{s:0,b:.014});Y.pic(a,0,0,.0075,W-.11,.45,{glow:true})}))
 if(o.glow!==0)Y.light({y:h+.36,z:-.1,rx:-.16},w*.9,.42,o.rgb||CYAN,o.glow??.9,{hidden:true})
}
// Chair with arms on a pillar, as on every duty station. Faces -z.
export function seat(Y,o={}){
 const c=o.col??0x2c3338,m=o.mat||'cloth',H=o.h??.46;Y.lathe('metal',0x70787c,0,0,0,[[.24,0],[.24,.02],[.07,.05],[.045,.08],[.045,H-.1]],{seg:14});Y.box(m,c,0,H,0,.5,.1,.48,{b:.035,s:0});Y.at({y:H+.06,z:.24,rx:.14},()=>{Y.box(m,c,0,.34,0,.46,.66,.09,{b:.04,s:0});Y.box('dark',0x171b1e,0,.32,.05,.4,.56,.03,{s:0});if(o.head)Y.box(m,c,0,.78,-.01,.3,.18,.08,{b:.035,s:0})})
 if(o.arms!==0)for(const s of [-1,1]){Y.box('dark',0x1a1f22,s*.29,H+.2,.02,.07,.045,.34,{b:.015,s:0});Y.box('metal',0x5b6468,s*.29,H+.09,.1,.04,.2,.05,{b:.008,s:0})}
 Y.solid(-.24,0,-.22,.24,H+.05,.28)
}
export {seed}
export {Yard,TONE,Yp,Yd,D as DB,C as DA,B as DT}
// ---- leaves ------------------------------------------------------------------------------------------
// Each leaf is made as two halves back to back, one for the light of either room; tour.js puts them together
// and moves them along the wall. Returns what it needs to know about each door.
export function leaves(Y){
 const out=[]
 for(const d of DOORS){
  if(d.kind==='open')continue
  const n=d.kind==='slide'||d.kind==='lift'?2:1,big=d.h>4,sides=[d.a,d.b].filter(Boolean)
  for(const name of sides){
   const R=ROOMS[name],low=d.b===name,side=d.ax==='z'?(low?'f':'b'):(low?'l':'r'),q=openings(name)[side].find(e=>e.d===d),flip=side==='b'||side==='l'?-1:1,dep=Math.abs(d.to-d.from)/2
   for(let i=0;i<n;i++)Y.room(d.kind==='lock'?name:'d:'+d.id+':'+i+':'+(low?'b':'a'),R.den??10,()=>Y.at(wallFrame(R,side),()=>{
    const w=d.w/n+.01,m=(q.s0+q.s1)/2+(n===2?(i?1:-1)*flip*d.w/4:0),h=d.h+.01;Y.at({x:m,y:q.t0,z:d.kind==='lock'&&!(d.a&&d.b)?-.1:-dep},()=>{
     const tone=d.kind==='lift'?0x8f999b:d.tone==='n'?0x6b4a30:d.tone==='w'?0x8a5a34:big?0x8b938f:0x9aa3a3,line=d.tone?TONE[d.tone]:d.kind==='lift'?0x3d484e:0x59666d,mat=d.kind==='lift'?'metal':d.tone==='n'?'wood':'paint'
     Y.bx('dark',0x20272b,-w/2,0,0,w/2,h,.012,{s:0,b:0,no:'flrud'});const s=Y.sheet(Yp(Y,[-w/2,0,.012]),Yd(Y,[w,0,0]),Yd(Y,[0,h,0]),.03),e=big?.05:.018,rows=big?[.12,1.5,2.9,4.9]:d.kind==='lift'?[.03,h-.03]:[.05,.82,h-.05];Y.quad('dark',0x20272b,[-w/2,0,.012],[w,0,0],[0,h,0],{sheet:s})
     for(let k=0;k+1<rows.length;k++)Y.plate(mat,k?tone:d.kind==='lift'?tone:d.tone==='n'?0x5a3c26:0x7c878a,s,.02,rows[k]+.008,w-.02,rows[k+1]-.008,e,.012)
     if(!big&&d.kind!=='lift'){Y.plate('paint',line,s,.06,1.0,w-.06,1.09,e+.008,.006);if(n===2||d.kind==='side'){const wx=n===2?(i?-1:1)*flip*(-w/2+.28):0;Y.box('dark',0x15191c,wx,1.62,.03,.2,.52,.03,{s:0,b:.008,no:'b'});Y.quad('dim',0x9fd4e6,[wx-.07,1.39,.0462],[.14,0,0],[0,.46,0],{dull:true})}
      const hx=n===2?(i?-1:1)*flip*(w/2-.09):w/2-.12;Y.box('metal',0xc3c8c7,hx,1.05,.04,.035,.3,.03,{s:0,b:.008})}
     if(big)Y.pic('chevron3',0,.78,.075,w-.3,.6);if(d.kind==='lift')Y.box('dark',0x15191c,(i?-1:1)*flip*(w/2-.006),h/2,.02,.012,h-.06,.022,{s:0,b:0,no:'ud'})
    })}))
  }
  out.push({...d,n})
 }
 return out
}
