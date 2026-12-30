// The hull of the carrier, as seen from its own deck, from the bridge and from the air. It lies in the real
// sun of the scene, so nothing of it is baked. Slab-sided, one broad blunt bow with the launch mouth under
// it, engines in two long outriggers aft, the tower set back over the hangar.
import {ROOMS,PANES,TONE,DB,DA,DT,rail,seed} from './ship.js'
const PI=Math.PI,H=PI/2,GREY=0x76838a,DARK=0x48545b,PALE=0xc9c8bd,RUST=0x7d3223,INK=0x2a3237,TOP=28.6
export {TOP}
// Half a section, from the keel up to the middle of the deck: [half width, height] per station along z.
const RIB=[
 [-172,[0,2],[5,2.5],[9,6],[10.5,12],[10,17],[8.5,20.5],[0,20.5]],
 [-166,[0,-1],[8,0],[14,5],[15.5,12],[14.5,19],[12.6,24],[0,24]],
 [-150,[0,-6],[10,-5],[18.5,2],[20,11],[18.5,21],[15.5,TOP],[0,TOP]],
 [-118,[0,-11],[12,-10],[23.5,-1],[25,10],[22.5,21.5],[17,TOP],[0,TOP]],
 [-60,[0,-14],[14,-13],[26.5,-3],[28,9],[24.5,21.5],[18,TOP],[0,TOP]],
 [0,[0,-15],[15,-14],[27,-4],[28.4,9],[24.8,21.5],[18,TOP],[0,TOP]],
 [58,[0,-14],[14,-13],[25,-4],[26.4,9],[23.2,21],[17,TOP],[0,TOP]],
 [84,[0,-10],[12,-9],[20.5,-2],[21.6,9],[19,19.6],[14,26],[0,26]],
 [98,[0,-5],[9,-4.4],[15,1],[16,9],[14,16.6],[10.6,21.4],[0,21.4]]
]
const mixc=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t)
export function hull(Y){
 Y.room('hull',0,()=>{
  const r=seed(12)
  for(let i=0;i+1<RIB.length;i++){ // plates between the stations
   const [za,...A]=RIB[i],[zb,...B]=RIB[i+1],n=Math.max(1,Math.round((zb-za)/11))
   for(let k=0;k<n;k++)for(const s of [-1,1]){
    const t0=k/n,t1=(k+1)/n,z0=za+(zb-za)*t0,z1=za+(zb-za)*t1
    for(let j=0;j<6;j++){
     const p=mixc(A[j],B[j],t0),q=mixc(A[j+1],B[j+1],t0),u=mixc(A[j],B[j],t1),w=mixc(A[j+1],B[j+1],t1),low=j<2,top=j===5,col=top?0x59646a:low?RUST:j===4?0x818d92:GREY,f=1-.09*r()
     if(top&&z0>=-9&&z1<=31)continue
     four(Y,'hull',shade(col,f),[s*p[0],p[1],z0],[s*u[0],u[1],z1],[s*w[0],w[1],z1],[s*q[0],q[1],z0],s)
    }
    if(k)continue
   }
  }
  Y.quad('hull',0x59646a,[-18,TOP,31],[36,0,0],[0,0,-40])
  {const [z,...A]=RIB[0];for(let j=0;j<6;j++)for(const s of [-1,1])four(Y,'hull',j<2?RUST:GREY,[0,A[j][1],z],[s*A[j][0],A[j][1],z],[s*A[j+1][0],A[j+1][1],z],[0,A[j+1][1],z],s)}
  {const [z,...A]=RIB[RIB.length-1];for(let j=0;j<6;j++)for(const s of [-1,1])four(Y,'hull',DARK,[0,A[j][1],z],[s*A[j][0],A[j][1],z],[s*A[j+1][0],A[j+1][1],z],[0,A[j+1][1],z],-s)}
  // Water-line stripe, armour belts, rows of vents
  for(const s of [-1,1]){for(let i=2;i<6;i++){const a=RIB[i],b=RIB[i+1];bar(Y,'hull',PALE,[s*(a[4][0]+.15),a[4][1]-.6,a[0]],[s*(b[4][0]+.15),b[4][1]-.6,b[0]],.5,1.5);bar(Y,'hull',DARK,[s*(a[5][0]+.1),a[5][1],a[0]],[s*(b[5][0]+.1),b[5][1],b[0]],.9,.9)}
   for(let z=-140;z<50;z+=13)Y.box('hull',shade(GREY,.9),s*side(z,15.5),15.5,z,1.2,7.4,10.6,{s:0,b:.35,rz:s*.27});for(let z=-134;z<80;z+=9)Y.box('hull',INK,s*(side(z,5)+.1),5,z,.5,1.1,5,{s:0,b:.1})
   for(let z=-128;z<40;z+=21)for(let k=0;k<4;k++)Y.box('hull',INK,s*(side(z+k*2.4,-6)+.05),-6,z+k*2.4,.6,1.6,1.3,{s:0,b:.08})}
  for(const s of [-1,1])for(const [y,a,b,g] of [[12.6,33,49,2.2],[17,31,58,2.6],[12.6,-20,20,5]])for(let z=a;z<b;z+=g)Y.box('hull',INK,s*(side(z,y)+.02),y,z,.5,1.3,1.5,{s:0,b:.1}),Y.box('lampx',0xffd49a,s*(side(z,y)+.26),y,z,.06,.8,1.0,{s:0,b:0})
  mouth(Y)
  for(let k=-1;k<2;k++)nozzle(Y,k*8.6,8,98,3.6);nozzle(Y,-5,-.4,98,2);nozzle(Y,5,-.4,98,2)
  numbers(Y)
 })
 Y.room('wings',0,()=>{for(const s of [-1,1]){outrigger(Y,s);Y.at({x:s*50.8,y:-.7,z:44,ry:s*H},()=>Y.pic('hullname',0,.2,.5,17,2.6,{mat:'hullprint'}))}})
 Y.room('tower',0,()=>tower(Y));Y.room('deck',0,()=>topside(Y))
}
const shade=(c,f)=>[16,8,0].reduce((a,s)=>a|Math.min(255,Math.round((c>>s&255)*f))<<s,0)
function side(z,y){let i=0;while(i<RIB.length-2&&RIB[i+1][0]<z)i++;const [za,...A]=RIB[i],[zb,...B]=RIB[i+1],t=(z-za)/(zb-za),S=A.map((p,j)=>mixc(p,B[j],t));for(let j=1;j<5;j++)if(y<=S[j+1][1]&&y>=S[j][1])return S[j][0]+(S[j+1][0]-S[j][0])*(y-S[j][1])/(S[j+1][1]-S[j][1]);return S[3][0]}
// Four corners; the face looks away from the ship on side s.
function four(Y,mat,col,a,b,c,d,s){const L=s>0?[a,d,c,b]:[a,b,c,d],b2=Y.bin(mat),e=(p,q)=>q.map((x,i)=>x-p[i]),x=(u,w)=>[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];let n=x(e(L[0],L[2]),e(L[1],L[3]));const l=Math.hypot(...n)||1;n=n.map(q=>q/l);const i=L.map(p=>Y.vert(b2,p,n,col,0,0,-1,0,0));b2.i.push(i[0],i[1],i[2],i[0],i[2],i[3])}
function bar(Y,mat,col,a,b,w,h){const d=b.map((q,i)=>q-a[i]),l=Math.hypot(...d);Y.box(mat,col,...a.map((q,i)=>(q+b[i])/2),w,h,l+.05,{s:0,b:.08,ry:Math.atan2(d[0],d[2]),rx:-Math.asin(d[1]/l)})}
function mouth(Y){ // the launch door under the brow of the bow
 Y.box('hull',INK,0,10,-171.6,17,12.4,1.4,{s:0,b:.2});for(const s of [-1,1]){Y.box('hull',DARK,s*4.1,10,-172.5,8,11.6,.7,{s:0,b:.15});for(let k=0;k<4;k++)Y.box('hull',shade(DARK,1.12),s*4.1,5.6+k*2.9,-172.95,7.2,2.3,.3,{s:0,b:.1});Y.box('hull',PALE,s*9.4,10,-170.6,1.6,13.4,3.6,{s:0,b:.4});for(const y of [6,10,14])Y.box('lampx',0xffb060,s*9.4,y,-172.45,.5,1.4,.1,{s:0,b:0})}
 Y.box('hull',PALE,0,17.6,-169.8,22,2.4,6,{s:0,b:.6,rx:.12});Y.box('hull',DARK,0,2.6,-170,19,1.6,5,{s:0,b:.4})
 for(const s of [-1,1])for(let k=0;k<3;k++)Y.box('hull',INK,s*(12.4+k*.9),20.6-k*.2,-160+k*3,.8,1.6,2.2,{s:0,b:.1})
}
function outrigger(Y,s){Y.at({x:s*43,y:-.6,z:42},()=>{
 Y.lathe('hull',GREY,0,0,0,[[4.2,-40],[4.6,-47],[5.4,-47.6],[6.9,-42],[7.6,-28],[7.6,22],[6.8,38],[5.6,44],[4.6,44]],{rx:H,seg:14,hard:1});for(const z of [-20,-4,12,28])Y.lathe('hull',z===-4?RUST:DARK,0,0,z,[[7.45,-1.2],[8.1,-1],[8.1,1],[7.45,1.2]],{rx:H,seg:14,hard:1});Y.box('hull',PALE,0,7.7,-6,3,1.2,54,{s:0,b:.3});Y.box('hull',DARK,s*7.7,0,4,1.4,4,40,{s:0,b:.4})
 Y.lathe('hull',INK,0,0,-41,[[0,0],[4.3,0]],{rx:-H,seg:14});for(let k=0;k<7;k++)Y.at({z:-41.6,rz:k*PI/7},()=>Y.box('hull',DARK,0,0,0,8.4,.3,1.2,{s:0,b:.06}));for(const k of [-1,1])Y.at({x:k*3.4,y:7.2,z:31,rz:-k*.5},()=>Y.ext('hull',GREY,[[0,0],[15,0],[19,11],[13,11]].map(p=>[p[0]-7,p[1]]),.8,{ry:-H}));Y.lathe('hull',INK,0,0,44,[[4.9,-1],[5.4,0],[4.7,6],[4.2,6.2],[4.4,.5]],{rx:H,seg:22});Y.lathe('jet',0x9fd6ff,0,0,45.4,[[0,0],[4.3,0]],{rx:H,seg:22})})
 // Two slanting arms to the hull
 for(const z of [22,58]){bar(Y,'hull',GREY,[s*24,3.6,z],[s*37.5,.2,z+3],3.4,5.4);bar(Y,'hull',DARK,[s*24,6.2,z],[s*37,2.8,z+3],1.2,2.4);bar(Y,'hull',PALE,[s*25,4,z-4.6],[s*36.6,.8,z-1.6],1.2,1.2)}
 Y.box('hull',GREY,s*31,2,41,13,1.6,32,{s:0,b:.4,rz:-s*.17});Y.box('hull',DARK,s*31.2,3.1,41,9,.8,24,{s:0,b:.2,rz:-s*.17})
}
function nozzle(Y,x,y,z,r){Y.lathe('hull',INK,x,y,z,[[r*.9,-1],[r*1.12,0],[r,r*1.5],[r*.9,r*1.55],[r*.86,.4]],{rx:H,seg:24});Y.lathe('jet',0x9fd6ff,x,y,z+r*.45,[[0,0],[r*.86,0]],{rx:H,seg:24});for(let k=0;k<8;k++)Y.at({x,y,z:z+r*.6,rz:k*PI/4},()=>Y.box('hull',DARK,r*1.1,0,0,r*.2,r*.24,r*1.4,{s:0,b:.06}))}
function numbers(Y){for(const s of [-1,1]){Y.at({x:s*(side(-104,14)+1.05),y:15.5,z:-104,ry:s*H,rx:-.27},()=>Y.pic('hullno',0,0,.12,17,5.6,{mat:'hullprint'}));}Y.pic('hullno',0,TOP+.02,-128,21,7,{rx:-H,mat:'hullprint'});Y.pic('crestbig',0,TOP+.02,-104,13,13,{rx:-H,mat:'hullprint'})}
function tower(Y){ // everything over the deck line that stands close around the bridge
 const y=TOP
 Y.bx('hull',GREY,-11.4,y,6,11.4,DT-1.25,12.3,{s:0,b:.2,no:'d'});Y.bx('hull',GREY,-11.4,y,12.3,11.4,DT-.42,30,{s:0,b:.2,no:'d'});Y.bx('hull',DARK,-10.4,y,1.6,10.4,DT-1.3,6.4,{s:0,b:.3,no:'d'});for(const s of [-1,1]){Y.box('hull',INK,s*11.45,y+1.7,18,.2,1.5,9,{s:0,b:.05});Y.box('hull',shade(GREY,.88),s*10.4,DT+2.1,19.5,2,5,8,{s:0,b:.25})}
 // Roof over the bridge, with a brow over the glass
 const poly=[[-10.2,22.4],[-10.2,8.4],[-6.0,1.2],[6.0,1.2],[10.2,8.4],[10.2,22.4]];Y.at({y:DT+5,rx:-H},()=>Y.ext('hull',DARK,poly.map(p=>[p[0],-p[1]]).reverse(),.7,{}));Y.at({y:DT+5.6,rx:-H},()=>Y.ext('hull',GREY,poly.map(p=>[p[0]*.86,-(p[1]*.9+2)]).reverse(),.7,{}))
 Y.at({y:DT-1.2,rx:-H},()=>Y.ext('hull',GREY,poly.map(p=>[p[0]*.98,-p[1]]).reverse(),.6,{}));for(const s of [-1,1])Y.bx('hull',GREY,s>0?9.5:-10.9,DT-1.3,8.6,s>0?10.9:-9.5,DT+.92,22.4,{s:0,b:.15});for(let i=0;i<3;i++){const a=[[-10.0,8.7],[-5.8,1.9],[5.8,1.9],[10.0,8.7]],p=a[i],q=a[i+1];bar(Y,'hull',GREY,[p[0],DT-.15,p[1]],[q[0],DT-.15,q[1]],.7,2.1)}
 Y.bx('hull',GREY,-4.2,DT+4.2,22.2,4.2,DT+6.6,30,{s:0,b:.3});Y.bx('hull',GREY,-3.85,DT-.6,22.4,7.2,DT+4.4,30,{s:0,b:.2,no:'l'})
 for(const [z0,z1,y0,y1] of [[22.4,24.8,DT-.6,DT+4.4],[26,30,DT-.6,DT+4.4],[24.8,26,DT+2.2,DT+4.4]])Y.bx('hull',shade(GREY,.95),-3.86,y0,z0,-3.8,y1,z1,{s:0,b:0});Y.solid(-3.9,DT-1,28.4,8,DT+5,30.4)
 // Dark panes and plain plates, as the bridge looks from outside
 {const P=[[-9,22],[-9,9.4],[-5.2,3],[5.2,3],[9,9.4],[9,22]],out=(p,k)=>{const l=Math.hypot(p[0],p[1]-15);return [p[0]*(1+k/l*1.4),(p[1]-15)*(1+k/l*1.4)+15]};for(let i=0;i<5;i++){const a=P[i],b=P[i+1],c=(y0,y1,k0,k1,m,col,s0=0,s1=1)=>{const u=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q],A=out(u(s0),k0),B=out(u(s1),k0),C=out(u(s1),k1),D=out(u(s0),k1);four(Y,m,col,[A[0],DT+y0,A[1]],[B[0],DT+y0,B[1]],[C[0],DT+y1,C[1]],[D[0],DT+y1,D[1]],1);return [A,B,C,D]};c(-1.2,.95,.45,.45,'hull',shade(GREY,.95));const side_=i===0||i===4,n=side_?3:i===2?5:3,f=side_?(i===0?[.42,1]:[0,.58]):[0,1];for(let k=0;k<n;k++)c(.98,3.5,.3,1.15,'visor',0x0c1216,f[0]+(f[1]-f[0])*(k+.03)/n,f[0]+(f[1]-f[0])*(k+.97)/n);if(side_)c(.95,5,.45,.45,'hull',shade(GREY,.92),i===0?0:.58,i===0?.42:1);c(.9,5,.28,1.05,'hull',INK,...(side_?f:[0,1]))}}
 for(const s of [-1,1])Y.bx('hull',GREY,s>0?1.05:-10.4,DT-.6,21.95,s>0?10.4:-1.05,DT+5,22.3,{s:0,b:0});
 // Mast with its scanners
 Y.at({y:DT+6.6,z:25},()=>{for(const [x,z] of [[-1.6,-1.6],[1.6,-1.6],[0,1.8]])bar(Y,'hull',DARK,[x,0,z],[x*.25,13,z*.25],.5,.5);for(const h of [3,6.4,9.6])Y.box('hull',INK,0,h,0,4.4-h*.24,.35,4.2-h*.24,{s:0,b:.06});Y.box('hull',PALE,0,6.9,-1.6,6.4,1.5,.5,{s:0,b:.12});Y.box('hull',INK,0,6.9,-1.9,5.8,1.1,.12,{s:0,b:.03});Y.box('hull',DARK,0,10.4,0,4.6,.3,.3,{s:0,b:.05});Y.cyl('hull',PALE,0,14.6,0,.12,5,{seg:8});Y.ball('hull',PALE,2.3,4.4,1,1.1,{seg:18,rows:10});Y.ball('hull',PALE,-2.5,4.4,1,.9,{seg:18,rows:10});for(const s of [-1,1])Y.cyl('hull',DARK,s*2.1,11.6,0,.05,2.6,{seg:6});Y.box('lampx',0xff2a18,0,17.2,0,.3,.3,.3,{s:0,b:0})})
 for(const s of [-1,1]){Y.at({x:s*8.4,y:DT+6.4,z:16},()=>{Y.lathe('hull',GREY,0,0,0,[[1.2,0],[1.2,.8],[1.0,1.0],[0,1.0]],{seg:18});Y.box('hull',PALE,0,1.7,0,1.3,1.4,1.6,{s:0,b:.2});for(let k=0;k<4;k++)Y.cyl('hull',INK,-.24+(k%2)*.48,1.55+(k>>1)*.4,-1.8,.07,2.2,{rx:H,seg:8})});Y.bx('hull',INK,s*4-1,DT+5.9,12,s*4+1,DT+6.7,20,{s:0,b:.12})}
}
// The walk round the tower and forward over the deck.
function topside(Y){
 const y=TOP,p=DT,PL=0x59666c;Y.solid(-18,y-1,-150,18,y,84);Y.solid(-11.6,y,6,11.6,p-1.3,12.2);Y.solid(-11.6,y,12.2,11.6,p-.3,30)
 const slab=(x0,z0,x1,z1,h=p)=>{Y.bx('hull',DARK,x0,h-.34,z0,x1,h-.02,z1,{s:0,b:.05,no:'u'});Y.quad('treadx',0x7c878b,[x0,h,z1],[x1-x0,0,0],[0,0,-(z1-z0)]);Y.solid(x0,h-.35,z0,x1,h,z1)}
 // Platform outside the door, gallery along the port side of the bridge, stairs down to the deck
 slab(-14.4,22.4,-3.8,30.6);slab(-14.4,6.4,-11.0,22.4);const c=0xd8d2c0;rail(Y,[[-3.9,p,30.5],[-14.3,p,30.5],[-14.3,p,8.75]],1.1,{col:c,gap:1.8});rail(Y,[[-11.1,p,6.5],[-14.3,p,6.5]],1.1,{col:c,gap:1.6});rail(Y,[[-11.1,p,6.5],[-11.1,p,8.6]],1.1,{col:c});Y.solid(-11.2,p,8,-10.6,p+3,22.4)
 const n=22,run=5.6/n;for(let i=0;i<n;i++)Y.box('treadx',0x7c878b,-15.1,y+(p-y)*(i+1)/n-.03,1.6+run*(i+.5)+.2,1.4,.06,run+.04,{s:1,b:.01});for(const s of [-1,1]){Y.at({x:-15.1+s*.74,y:(p+y)/2-.1,z:4.6,rx:-Math.atan2(p-y,5.6)},()=>Y.box('hull',DARK,0,0,0,.07,.4,7.1,{s:0,b:.02}));rail(Y,[[-15.1+s*.74,y+.2,1.8],[-15.1+s*.74,p,7.4]],1.05,{col:c,free:1,gap:1.6})}Y.solid(-15.95,y,1.8,-15.85,p+1,7.4);Y.solid(-14.35,y,1.8,-14.25,p+1,6.4);Y.bx('hull',DARK,-15.9,p-.34,7.3,-14.3,p-.02,8.6,{s:0,b:.04,no:'u'});Y.quad('treadx',0x7c878b,[-15.9,p,8.6],[1.6,0,0],[0,0,-1.3]);Y.solid(-15.9,p-.35,7.3,-14.3,p,8.6);rail(Y,[[-15.85,p,7.4],[-15.85,p,8.55],[-14.35,p,8.55]],1.1,{col:c})
 for(const [x,z] of [[-14,30],[-14,22],[-14,14],[-14,7]])Y.cyl('hull',DARK,x,(y+p)/2-.1,z,.16,p-y,{seg:10});strakes(Y)
 // Railing along the edge of the deck
 for(const s of [-1,1])rail(Y,[[s*14.6,y,-148],[s*16.4,y,-118],[s*17.4,y,-60],[s*17.4,y,56]],1.1,{col:c,gap:3});rail(Y,[[-14.6,y,-148],[14.6,y,-148]],1.1,{col:c,gap:3});rail(Y,[[-17.4,y,56],[17.4,y,56]],1.1,{col:c,gap:3})
 // Two great turrets forward, hatches, bollards, vents
 for(const z of [-84,-52])turret(Y,z);const r=seed(77)
 for(const [x,z] of [[-9,-30],[9,-30],[-9,-14],[9,-14],[-10,-112],[10,-112],[-9,42],[9,42]])Y.at({x,y,z},()=>{Y.box('hull',shade(GREY,.94),0,.5,0,4.2,1,5,{b:.16});for(let k=0;k<6;k++)Y.box('hull',INK,0,1.02,-1.9+k*.76,3.4,.1,.36,{s:0,b:.04})})
 for(let z=-140;z<56;z+=14)for(const s of [-1,1]){Y.lathe('hull',INK,s*(z<-118?13.4:15.2),y,z,[[.3,0],[.3,.1],[.16,.16],[.16,.42],[.28,.5],[.24,.6],[0,.6]],{seg:12,s:1});Y.box('lampx',r()<.5?0xffd9a0:0xffd9a0,s*(z<-118?13.6:15.9),y+.12,z+7,.3,.12,.3,{s:0,b:0})}
 Y.at({x:0,y,z:-22},()=>{Y.box('hull',DARK,0,.12,0,11,.24,13,{s:0,b:.06});Y.solid(-5.5,0,-6.5,5.5,.24,6.5);Y.pic('elev',0,.245,0,10.4,12.4,{rx:-H,mat:'hullprint'})})
 for(const s of [-1,1])Y.pic('laneX',s*5.6,y+.02,-60,.4,150,{rx:-H,mat:'hullprint'});for(const s of [-1,1])for(const z of [-122,36])Y.at({x:s*10.5,y,z},()=>ciws(Y));
 Y.at({x:0,y,z:46},()=>{Y.box('hull',GREY,0,1.7,0,7,3.4,9,{b:.3});for(let k=0;k<8;k++)Y.box('hull',INK,0,3.42,-3.6+k*1.04,5.8,.12,.5,{s:0,b:.04});for(const s of [-1,1])Y.lathe('hull',DARK,s*1.8,3.4,2.6,[[1.0,0],[.9,3],[1.0,3.1],[.8,3.1],[.7,.4]],{seg:18})})
}
function strakes(Y){for(const s of [-1,1])for(let z=-142;z<52;z+=1e3)Y.box('hull',PALE,s*13.2,TOP+.01,-46,.3,.03,190,{s:0,b:0,no:'d'})}
function turret(Y,z){Y.at({x:0,y:TOP,z},()=>{
 Y.lathe('hull',DARK,0,0,0,[[5.6,0],[5.6,.8],[5.0,1.1],[0,1.1]],{seg:28});Y.solid(-4.6,0,-4.6,4.6,4.6,4.6);const line=[[-4.4,1.1],[4.4,1.1],[4.0,3.6],[2.6,4.7],[-2.6,4.7],[-4.0,3.6]];Y.ext('hull',GREY,line,7.6,{z:.6});Y.at({z:-3.4},()=>Y.ext('hull',shade(GREY,1.08),line.map(p=>[p[0]*.86,1.1+(p[1]-1.1)*.82]),1.6,{}));Y.box('hull',PALE,0,4.8,1.6,2.2,.4,3.4,{s:0,b:.12});Y.box('hull',INK,-3.0,4.3,-1,.9,.9,1.4,{s:0,b:.12})
 for(const s of [-1,1]){Y.box('hull',DARK,s*1.55,2.7,-4.3,1.5,1.6,1.4,{s:0,b:.18});Y.lathe('hull',0x5b676c,s*1.55,2.9,-4.8,[[0,0],[.62,0],[.62,2.4],[.46,2.8],[.40,12],[.54,12.1],[.54,13.6],[.3,13.6],[.3,13],[0,13]],{rx:-H+.05,seg:16})}
 })}
function ciws(Y){Y.lathe('hull',GREY,0,0,0,[[1.5,0],[1.5,.7],[1.1,1.1],[1.1,1.6],[0,1.6]],{seg:20,s:1});Y.box('hull',PALE,0,2.4,.1,1.6,1.5,2.0,{s:0,b:.26});for(let k=0;k<6;k++){const a=k*PI/3;Y.cyl('hull',INK,Math.cos(a)*.16,2.4+Math.sin(a)*.16,-2.2,.055,3,{rx:H,seg:7})}Y.lathe('hull',DARK,0,2.4,-3.0,[[.28,-.1],[.28,.1]],{rx:H,seg:14})}
