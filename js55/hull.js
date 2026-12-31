// What the crew can touch of the carrier's outside: the wheelhouse round the glass of the bridge, the gallery and
// the stairs beside it, the rails and small things of the upper deck, the way down to the forward gun and out onto
// the bow. The great shape itself, with guns, shoulders and engines, comes from a file (exterior.js). All of this
// lies in the real sun of the scene, so nothing of it is baked.
import {DT,rail} from './ship.js'
const PI=Math.PI,H=PI/2,GREY=0x8b949a,DARK=0x48545b,WHITE=0xcfcec5,NAVY=0x2f4054,RED=0xb23a24,INK=0x2a3237,TREAD=0x7c878b,CREAM=0xd8d2c0
// Height of the upper deck, and of the deck before it: a step down to the forward gun, then slowly up to the bow
export const TOP=28.72,fore=z=>z>-72?23.74+(z+72)/22:24.34+(-72-z)/34*2.42
export function hull(Y){Y.room('tower',0,()=>tower(Y));Y.room('deck',0,()=>topside(Y))}
const shade=(c,f)=>[16,8,0].reduce((a,s)=>a|Math.min(255,Math.round((c>>s&255)*f))<<s,0)
// Four corners; the face looks away from the ship on side s.
function four(Y,mat,col,a,b,c,d,s){const L=s>0?[a,d,c,b]:[a,b,c,d],b2=Y.bin(mat),e=(p,q)=>q.map((x,i)=>x-p[i]),x=(u,w)=>[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];let n=x(e(L[0],L[2]),e(L[1],L[3]));const l=Math.hypot(...n)||1;n=n.map(q=>q/l);const i=L.map(p=>Y.vert(b2,p,n,col,0,0,-1,0,0));b2.i.push(i[0],i[1],i[2],i[0],i[2],i[3])}
function bar(Y,mat,col,a,b,w,h){const d=b.map((q,i)=>q-a[i]),l=Math.hypot(...d);Y.box(mat,col,...a.map((q,i)=>(q+b[i])/2),w,h,l+.05,{s:0,b:.08,ry:Math.atan2(d[0],d[2]),rx:-Math.asin(d[1]/l)})}
function tower(Y){ // the wheelhouse, from the deck to the roof over the glass
 const y=TOP
 Y.bx('hull',WHITE,-11.4,y,6,11.4,DT-1.25,12.3,{s:0,b:.2,no:'d'});Y.bx('hull',WHITE,-11.4,y,12.3,11.4,DT-.42,31.2,{s:0,b:.2,no:'d'});Y.bx('hull',NAVY,-10.4,y,1.6,10.4,DT-1.3,6.4,{s:0,b:.3,no:'d'});for(const s of [-1,1]){Y.box('hull',INK,s*11.45,y+1.7,18,.2,1.5,9,{s:0,b:.05});for(let k=0;k<4;k++)Y.box('hull',shade(WHITE,.86),s*11.5,y+1.1+k*.4,18,.26,.16,8.6,{s:0,b:.03});Y.box('hull',shade(WHITE,.92),s*10.4,DT+2.1,19.5,2,5,8,{s:0,b:.25})}
 // Roof over the bridge, and the dark underside of the house above it, which reaches out over the platform
 const poly=[[-10.2,22.4],[-10.2,8.4],[-6.0,1.2],[6.0,1.2],[10.2,8.4],[10.2,22.4]];Y.at({y:DT+5,rx:-H},()=>Y.ext('hull',NAVY,poly.map(p=>[p[0],-p[1]]).reverse(),.72,{}));for(const s of [-1,1])Y.box('hull',RED,s*8.2,DT+5.74,14,1.2,.08,8,{s:0,b:.02})
 Y.bx('hull',NAVY,-8.7,DT+5.2,22.2,8.7,DT+5.74,31.3,{s:0,b:.08});for(const z of [26.6,30.2]){Y.cyl('hull',WHITE,-8.3,DT+2.6,z,.2,5.2,{seg:12});Y.lathe('hull',GREY,-8.3,DT,z,[[.36,0],[.36,.1],[.24,.16]],{seg:14});Y.solid(-8.6,DT,z-.3,-8,DT+3,z+.3)}for(const x of [-7.6,-5.2])Y.box('lampx',0xfff0d4,x,DT+5.18,26.2,.16,.05,1.6,{s:0,b:0})
 Y.at({y:DT-1.2,rx:-H},()=>Y.ext('hull',NAVY,poly.map(p=>[p[0]*.98,-p[1]]).reverse(),.6,{}));for(const s of [-1,1])Y.bx('hull',WHITE,s>0?9.5:-10.9,DT-1.3,8.6,s>0?10.9:-9.5,DT+.92,22.4,{s:0,b:.15});for(let i=0;i<3;i++){const a=[[-10.0,8.7],[-5.8,1.9],[5.8,1.9],[10.0,8.7]],p=a[i],q=a[i+1];bar(Y,'hull',WHITE,[p[0],DT-.15,p[1]],[q[0],DT-.15,q[1]],.7,2.1)}
 Y.bx('hull',WHITE,-4.2,DT+4.2,22.2,7.6,DT+5.3,30,{s:0,b:.1});Y.bx('hull',WHITE,-3.85,DT-.6,22.4,7.6,DT+4.4,30,{s:0,b:.2,no:'l'})
 for(const [z0,z1,y0,y1] of [[22.4,24.8,DT-.6,DT+4.4],[26,30,DT-.6,DT+4.4],[24.8,26,DT+2.2,DT+4.4]])Y.bx('hull',shade(WHITE,.95),-3.86,y0,z0,-3.8,y1,z1,{s:0,b:0});Y.solid(-3.9,DT-1,28.4,8,DT+5,30.4)
 // Dark panes and plain plates, as the bridge looks from outside
 {const P=[[-9,22],[-9,9.4],[-5.2,3],[5.2,3],[9,9.4],[9,22]],out=(p,k)=>{const l=Math.hypot(p[0],p[1]-15);return [p[0]*(1+k/l*1.4),(p[1]-15)*(1+k/l*1.4)+15]};for(let i=0;i<5;i++){const a=P[i],b=P[i+1],c=(y0,y1,k0,k1,m,col,s0=0,s1=1)=>{const u=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q],A=out(u(s0),k0),B=out(u(s1),k0),C=out(u(s1),k1),D=out(u(s0),k1);four(Y,m,col,[A[0],DT+y0,A[1]],[B[0],DT+y0,B[1]],[C[0],DT+y1,C[1]],[D[0],DT+y1,D[1]],1);return [A,B,C,D]};c(-1.2,.95,.45,.45,'hull',shade(WHITE,.95));const side_=i===0||i===4,n=side_?3:i===2?5:3,f=side_?(i===0?[.42,1]:[0,.58]):[0,1];for(let k=0;k<n;k++)c(.98,3.5,.3,1.15,'visor',0x0c1216,f[0]+(f[1]-f[0])*(k+.03)/n,f[0]+(f[1]-f[0])*(k+.97)/n);if(side_)c(.95,5,.45,.45,'hull',shade(WHITE,.92),i===0?0:.58,i===0?.42:1);c(.9,5,.28,1.05,'hull',INK,...(side_?f:[0,1]))}}
 for(const s of [-1,1])Y.bx('hull',WHITE,s>0?1.05:-10.4,DT-.6,21.95,s>0?10.4:-1.05,DT+5,22.3,{s:0,b:0})
}
// A flight of steps along z, with a rail on either side.
function flight(Y,x,z0,y0,z1,y1,w){const n=Math.round((y0-y1)/.2),run=Math.abs(z1-z0)/n,s=Math.sign(z1-z0);for(let i=0;i<n;i++)Y.box('treadx',TREAD,x,y0-(y0-y1)*(i+1)/n-.03,z0+s*run*(i+.5),w,.06,run+.04,{s:1,b:.01});const l=Math.hypot(y0-y1,z1-z0);for(const k of [-1,1]){Y.at({x:x+k*(w/2+.04),y:(y0+y1)/2-.1,z:(z0+z1)/2,rx:Math.atan2(y0-y1,z1-z0)},()=>Y.box('hull',DARK,0,0,0,.07,.4,l,{s:0,b:.02}));rail(Y,[[x+k*(w/2+.04),y0,z0],[x+k*(w/2+.04),y1,z1]],1.05,{col:CREAM,free:1,gap:1.6});Y.solid(Math.min(x+k*(w/2+.04),x+k*(w/2+.12)),y1,Math.min(z0,z1),Math.max(x+k*(w/2+.04),x+k*(w/2+.12)),y0+1,Math.max(z0,z1))}}
// The gallery round the wheelhouse, and the decks forward and aft of it.
function topside(Y){
 const y=TOP,p=DT,c=CREAM;Y.solid(-18.4,y-1,-49,18.4,y,84);Y.solid(-11.6,y,6,11.6,p-1.3,12.2);Y.solid(-11.6,y,12.2,11.6,p-.3,31.2);Y.solid(-10.4,y,1.6,10.4,p-1.3,6.2);for(const s of [-1,1])Y.solid(s*9.6-3.1,y,-3.6,s*9.6+3.1,y+4,6.2)
 for(let z=-72;z<-49;z+=2)Y.solid(-16.6,fore(z+1)-1,z,16.6,fore(z+1),Math.min(-48.9,z+2));for(let z=-106.4;z<-72;z+=2)Y.solid(-8.8,fore(z+1)-1,z,8.8,fore(z+1),Math.min(-72,z+2))
 const slab=(x0,z0,x1,z1,h=p)=>{Y.bx('hull',DARK,x0,h-.34,z0,x1,h-.02,z1,{s:0,b:.05,no:'u'});Y.quad('treadx',TREAD,[x0,h,z1],[x1-x0,0,0],[0,0,-(z1-z0)]);Y.solid(x0,h-.35,z0,x1,h,z1)}
 // Platform outside the door, gallery along the port side of the bridge, stairs down to the deck
 slab(-14.4,22.4,-3.8,30.6);slab(-14.4,6.4,-11.0,22.4);rail(Y,[[-3.9,p,30.5],[-14.3,p,30.5],[-14.3,p,8.75]],1.1,{col:c,gap:1.8});rail(Y,[[-11.1,p,6.5],[-14.3,p,6.5]],1.1,{col:c,gap:1.6});rail(Y,[[-11.1,p,6.5],[-11.1,p,8.6]],1.1,{col:c});Y.solid(-11.2,p,8,-10.6,p+3,22.4)
 const n=22,run=5.6/n;for(let i=0;i<n;i++)Y.box('treadx',TREAD,-15.1,y+(p-y)*(i+1)/n-.03,1.6+run*(i+.5)+.2,1.4,.06,run+.04,{s:1,b:.01});for(const s of [-1,1]){Y.at({x:-15.1+s*.74,y:(p+y)/2-.1,z:4.6,rx:-Math.atan2(p-y,5.6)},()=>Y.box('hull',DARK,0,0,0,.07,.4,7.1,{s:0,b:.02}));rail(Y,[[-15.1+s*.74,y+.2,1.8],[-15.1+s*.74,p,7.4]],1.05,{col:c,free:1,gap:1.6})}Y.solid(-15.95,y,1.8,-15.85,p+1,7.4);Y.solid(-14.35,y,1.8,-14.25,p+1,6.4);Y.bx('hull',DARK,-15.9,p-.34,7.3,-14.3,p-.02,8.6,{s:0,b:.04,no:'u'});Y.quad('treadx',TREAD,[-15.9,p,8.6],[1.6,0,0],[0,0,-1.3]);Y.solid(-15.9,p-.35,7.3,-14.3,p,8.6);rail(Y,[[-15.85,p,7.4],[-15.85,p,8.55],[-14.35,p,8.55]],1.1,{col:c})
 for(const [x,z] of [[-14,30],[-14,22],[-14,14],[-14,7]])Y.cyl('hull',DARK,x,(y+p)/2-.1,z,.16,p-y,{seg:10})
 // Rails along the edges, open where the two flights of steps go down to the forward gun
 for(const s of [-1,1]){rail(Y,[[s*17.3,y,-48.5],[s*17.9,y,-20],[s*17.9,y,44],[s*16.8,y-.02,82.6]],1.1,{col:c,gap:3});rail(Y,[[s*17.3,y,-48.5],[s*13.4,y,-48.5]],1.1,{col:c,gap:2});flight(Y,s*12.5,-48.9,y,-54.1,fore(-54),1.6)
  rail(Y,[[s*16.3,fore(-50),-49.6],[s*15.0,fore(-60),-60],[s*13.4,fore(-71.6),-71.6],[s*8.5,fore(-71.6),-71.6]],1.1,{col:c,gap:2.4});rail(Y,[[s*8.5,fore(-72.4),-72.4],[s*8.5,fore(-105.6),-105.6]],1.1,{col:c,gap:2.6})}
 rail(Y,[[-11.6,y,-48.5],[11.6,y,-48.5]],1.1,{col:c,gap:2.6});rail(Y,[[-16.8,y-.02,82.6],[16.8,y-.02,82.6]],1.1,{col:c,gap:3});rail(Y,[[-8.5,fore(-105.6),-105.6],[8.5,fore(-105.6),-105.6]],1.1,{col:c,gap:2.4})
 Y.box('treadx',TREAD,0,24.0,-72.1,17,.06,1.0,{s:0,b:.02});Y.solid(-8.5,23,-72.6,8.5,24.06,-71.6)
 // Guns, launchers, the house and the funnel aft: they come with the great shape, here they only stop the feet
 Y.solid(-5.4,fore(-59)-1,-65.6,5.4,fore(-59)+5,-52.4);Y.solid(-5.4,y,67.4,5.4,y+5,80.6);Y.solid(-15,y,31.2,15,y+8,52)
 for(const s of [-1,1]){Y.solid(s*14-2.6,y,-29,s*14+2.6,y+.8,-15);Y.solid(s*14-1.7,y,-38,s*14+1.7,y+4,-34);Y.solid(s*14-1.7,y,55,s*14+1.7,y+4,59)}
 // Hatches, bollards, lamps
 for(const [x,z] of [[-8.6,-40],[8.6,-40],[-7.6,-10],[7.6,-10],[-9,62],[9,62]])Y.at({x,y,z},()=>{Y.box('hull',shade(GREY,.94),0,.42,0,3.6,.84,4.2,{b:.14});for(let k=0;k<5;k++)Y.box('hull',INK,0,.86,-1.5+k*.76,2.8,.1,.36,{s:0,b:.04})})
 for(let z=-42;z<80;z+=14)for(const s of [-1,1]){const x=s*(z>50?16.2:17.3);Y.lathe('hull',INK,x,y,z,[[.3,0],[.3,.1],[.16,.16],[.16,.42],[.28,.5],[.24,.6],[0,.6]],{seg:12,s:1});Y.box('lampx',0xffd9a0,x+s*.1,y+.08,z+7,.3,.12,.3,{s:0,b:0})}
 for(let z=-102;z<-74;z+=7)for(const s of [-1,1])Y.box('lampx',0xffd9a0,s*8.0,fore(z)+.06,z,.24,.12,.24,{s:0,b:0})
}
