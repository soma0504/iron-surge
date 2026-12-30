// The three places of the launch film: the maintenance cage, the catapult tunnel and the gate in the cliff.
// They are built when the film is first shown (film.js) and handed back to the phone's memory after it.
import {T,v,up,TAU,clamp,mix,ease,group,mesh,box,face,flat,metal,sheet,radial,seed,Batch} from './parts.js'
// A point of light. film.js hands the ones that burn over to the shading (gfx.js).
export class Lamp extends T.Object3D{constructor(color,intensity,reach){super();this.isLamp=true;this.color=new T.Color(color);this.intensity=intensity;this.reach=reach}}
const Y=0xd19a2a,INK=0x15191d,WHITE=0xd9dbd6,RED=0xb23a22
export const finishes=()=>({
 conc:metal(0xffffff,{vertexColors:true,pbr:{nrm:'cement',space:'world',scale:.10,metal:0,rough:.98,bump:.9}}),
 floor:metal(0xffffff,{vertexColors:true,pbr:{nrm:'cement',space:'world',scale:.085,metal:.05,rough:.46,bump:.4}}),
 steel:metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'world',scale:.21,metal:.55,rough:1}}),
 paint:metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'world',scale:.27,metal:.12,rough:1.1,bump:.8}}),
 rust:metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'world',scale:.13,metal:.35,rough:1.25,bump:1.2}}),
 light:flat(0xffffff,{vertexColors:true,glow:6}),
 dim:flat(0xffffff,{vertexColors:true,glow:2.2})
})
const tube=new T.CylinderGeometry(1,1,1,14),tube6=new T.CylinderGeometry(1,1,1,7)
export function decal(parent,draw,w,h,x,y,z,W,H,rx=0,ry=0,rz=0,{lit=true,glow=2}={}){
 const {g,map,c}=sheet(W,H);draw(g,W,H);map.anisotropy=8
 const m=lit?metal(0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,pbr:{nrm:'steel',space:'world',scale:.27,metal:.05,rough:1.1,bump:.6}}):flat(0xffffff,{map,transparent:true,depthWrite:false,glow})
 const o=face(parent,m,x,y,z,w,h);o.rotation.set(rx,ry,rz,'YXZ');o.userData.shadow=false;o.userData.redraw=f=>{g.clearRect(0,0,W,H);f(g,W,H);map.needsUpdate=true};return o
}
const stencil=(msg,size,color='rgba(224,222,210,.82)',font='Arial Black, Impact, Arial')=>(g,W,H)=>{const r=seed(msg.length*77+size);g.clearRect(0,0,W,H);g.fillStyle=color;g.font='900 '+size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillText(msg,W/2,H/2+size*.04,W*.96)
 g.globalCompositeOperation='destination-out';for(let i=0;i<W*H/260;i++){g.globalAlpha=r()*.7;const a=r()*3.2;g.fillRect(r()*W,r()*H,a*(1+r()*3),a)}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
const chevrons=(a='#d19a2a',b='#15181b',n=10)=>(g,W,H)=>{g.fillStyle=b;g.fillRect(0,0,W,H);g.fillStyle=a;const s=W/n;for(let i=-2;i<n+2;i++){g.beginPath();g.moveTo(i*s,H);g.lineTo(i*s+s*.5,H);g.lineTo(i*s+s*.5+H,0);g.lineTo(i*s+H,0);g.fill()}
 const r=seed(9);g.globalCompositeOperation='destination-out';for(let i=0;i<W*H/300;i++){g.globalAlpha=r()*.6;g.fillRect(r()*W,r()*H,r()*6,r()*2)}g.globalCompositeOperation='source-over';g.globalAlpha=1}
// Structural pieces ------------------------------------------------------------------
const beam=(b,x0,y0,z0,x1,y1,z1,t,c,key='steel',d=t)=>{const a=v(x0,y0,z0),e=v(x1,y1,z1),m=a.clone().add(e).multiplyScalar(.5),q=e.sub(a),L=q.length(),ry=Math.atan2(q.x,q.z),rx=-Math.asin(clamp(q.y/L,-1,1));b.box(c,m.x,m.y,m.z,t,d,L,rx,ry,0,key)}
export function pipe(b,pts,r,c,key='steel'){for(let i=1;i<pts.length;i++){const a=v(...pts[i-1]),e=v(...pts[i]),m=a.clone().add(e).multiplyScalar(.5),q=e.clone().sub(a),L=q.length(),ry=Math.atan2(q.x,q.z),tilt=Math.acos(clamp(q.y/L,-1,1));b.add(tube,c,m.x,m.y,m.z,r,L+r*.6,r,tilt,ry,0,key)}}
export function hose(parent,pts,r,mat){const o=mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),36,r,8),mat,0,0,0);return o}
function lattice(b,x,z,y0,y1,w,c,step=2.2){for(const i of [-1,1])for(const k of [-1,1])b.box(c,x+i*w/2,(y0+y1)/2,z+k*w/2,.26,y1-y0,.26,0,0,0,'paint')
 for(let y=y0,n=0;y<y1-.1;y+=step,n++){const h=Math.min(step,y1-y),s=n%2?1:-1;for(const k of [-1,1]){beam(b,x-s*w/2,y,z+k*w/2,x+s*w/2,y+h,z+k*w/2,.12,c,'paint');beam(b,x+k*w/2,y,z-s*w/2,x+k*w/2,y+h,z+s*w/2,.12,c,'paint')}for(const i of [-1,1]){b.box(c,x+i*w/2,y,z,.16,.16,w,0,0,0,'paint');b.box(c,x,y,z+i*w/2,w,.16,.16,0,0,0,'paint')}}}
function rail(b,x0,z0,x1,z1,y,c=Y){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.5));for(const h of [.55,1.08])beam(b,x0,y+h,z0,x1,y+h,z1,h>1?.075:.05,c,'paint');for(let i=0;i<=n;i++){const k=i/n;b.box(c,mix(x0,x1,k),y+.54,mix(z0,z1,k),.06,1.08,.06,0,0,0,'paint')}beam(b,x0,y+.08,z0,x1,y+.08,z1,.03,0x3a4147,'paint',.16)}
function deck(b,x,z,w,d,y,edges='nesw'){b.box(0x3c4349,x,y-.09,z,w,.18,d,0,0,0,'rust');b.box(0x596168,x,y-.32,z-d/2+.1,w,.34,.14,0,0,0,'paint');b.box(0x596168,x,y-.32,z+d/2-.1,w,.34,.14,0,0,0,'paint')
 for(let q=-w/2+.6;q<w/2;q+=1.3)b.box(0x4a5258,x+q,y-.27,z,.1,.22,d-.2,0,0,0,'paint')
 if(edges.includes('n'))rail(b,x-w/2,z-d/2,x+w/2,z-d/2,y);if(edges.includes('s'))rail(b,x-w/2,z+d/2,x+w/2,z+d/2,y);if(edges.includes('w'))rail(b,x-w/2,z-d/2,x-w/2,z+d/2,y);if(edges.includes('e'))rail(b,x+w/2,z-d/2,x+w/2,z+d/2,y)}
function truss(b,x0,x1,y,z,h,c){b.box(c,(x0+x1)/2,y,z,x1-x0,.32,.42,0,0,0,'paint');b.box(c,(x0+x1)/2,y+h,z,x1-x0,.32,.42,0,0,0,'paint');const n=Math.round((x1-x0)/h/1.2);for(let i=0;i<n;i++){const a=mix(x0,x1,i/n),e=mix(x0,x1,(i+1)/n),m=(a+e)/2;beam(b,a,y,z,m,y+h,z,.16,c,'paint');beam(b,m,y+h,z,e,y,z,.16,c,'paint')}}
function crate(b,x,y,z,w,h,d,c,ry=0){b.box(c,x,y+h/2,z,w,h,d,0,ry,0,'paint');for(const k of [-1,1])b.box(INK,x+Math.cos(ry)*k*w*.36,y+h/2,z-Math.sin(ry)*k*w*.36,.09,h+.06,d+.06,0,ry,0,'paint')}
function cart(b,x,z,ry){const c=Math.cos(ry),s=Math.sin(ry),P=(a,y,d,w,h,l,col,key='paint')=>b.box(col,x+a*c+d*s,y,z-a*s+d*c,w,h,l,0,ry,0,key);P(0,.62,0,1.7,.14,3.1,0x4a5258);P(0,1.05,.5,1.4,.75,1.5,0x6b5a2e);P(0,.95,-1.1,1.3,.5,.7,0x8f3b26);for(const a of [-.75,.75])for(const d of [-1.1,1.1])P(a,.3,d,.22,.6,.6,INK,'rust');P(0,1.6,-1.35,.05,1.1,.05,0x777f84)}

// ---- 1. the cage --------------------------------------------------------------------
export function hangar(scene){
 const root=group(scene),m=finishes(),b=new Batch(),r=seed(41),top=new Batch(),L={}
 // floor and walls
 b.box(0x5b5f60,0,-.5,-26,84,1,104,0,0,0,'floor')
 for(const s of [-1,1]){
  b.box(0x6e716f,s*40.5,6,-26,1,12,104,0,0,0,'conc');b.box(0x4b565d,s*40.6,22,-26,1,20,104,0,0,0,'paint')
  for(let z=22;z>-76;z-=8){b.box(0x59646b,s*39.4,16,z,1.2,32,.9,0,0,0,'paint');b.box(0x59646b,s*39.0,16,z,.3,32,1.5,0,0,0,'paint');beam(b,s*39,21,z,s*31,30,z,.5,0x59646b,'paint',.7)
   for(let k=0;k<3;k++)b.box(k===1?0x434d53:0x505b62,s*39.95,14.6+k*5.2,z-4,.35,4.9,6.4,0,0,0,'paint')
   if(r()<.7)b.box(0xffb45e,s*39.5,11.2,z-4,.16,.22,1.7,0,0,0,'dim')}
  pipe(b,[[s*38.6,9.3,24],[s*38.6,9.3,-76]],.34,0x7a4a35,'rust');pipe(b,[[s*38.5,10.4,24],[s*38.5,10.4,-76]],.22,0x4e6063);pipe(b,[[s*38.6,8.4,24],[s*38.6,8.4,-76]],.16,0x8a8d86)
  for(let z=18;z>-70;z-=13)pipe(b,[[s*38.6,9.3,z],[s*38.6,1.2,z],[s*37.4,.7,z]],.2,0x7a4a35,'rust')
 }
 b.box(0x6e716f,0,6,24.5,84,12,1,0,0,0,'conc');b.box(0x47525a,0,22,24.6,84,20,1,0,0,0,'paint')
 for(let x=-36;x<=36;x+=8){b.box(0x59646b,x,16,23.6,1,32,1.1,0,0,0,'paint');for(let k=0;k<3;k++)b.box(k%2?0x434d53:0x505b62,x+4,14.6+k*5.2,23.9,6.4,4.9,.35,0,0,0,'paint')}
 // front wall with the way out to the catapult
 for(const s of [-1,1])b.box(0x68706f,s*27,15,-78,30,32,2,0,0,0,'conc');b.box(0x5a6367,0,28,-78,26,8,2,0,0,0,'conc');for(const s of [-1,1])b.box(Y,s*12.4,12,-76.9,.8,24,.5,0,0,0,'paint')
 b.box(0x0a0c0e,0,12,-110,26,26,1,0,0,0,'conc');for(let z=-84;z>-108;z-=7)for(const s of [-1,1]){b.box(0x59646b,s*12.6,12,z,1.2,24,1.6,0,0,0,'paint');b.box(0xffa24a,s*11.8,14,z,.15,3.4,.3,0,0,0,'light')}b.box(0x4b5054,0,-.5,-94,28,1,32,0,0,0,'floor')
 // lane paint and rails in the floor
 for(const s of [-1,1]){b.box(0x2d3235,s*4.4,.03,-34,.5,.09,88,0,0,0,'steel');b.box(0x8b9196,s*4.4,.085,-34,.16,.05,88,0,0,0,'steel');b.box(Y,s*8.6,.012,-32,.28,.024,92,0,0,0,'paint')
  for(let z=8;z>-76;z-=6)b.box(WHITE,s*7.7,.012,z,.2,.024,2.6,0,0,0,'paint')}
 for(let z=-14;z>-72;z-=14)b.box(0x34393c,0,.03,z,17,.07,.7,0,0,0,'steel')
 for(let i=0;i<26;i++)b.box(0x3a3d3e,(r()-.5)*60,.008,14-r()*84,1+r()*5,.016,.6+r()*3.4,0,r()*3,0,'floor')
 // roof: trusses, crane, lamps. Nothing up here throws a shadow.
 top.box(0x39434a,0,33,-26,84,1,104,0,0,0,'paint');for(let z=20;z>-76;z-=12)truss(top,-40,40,28.4,z,2.6,0x57626a)
 for(const x of [-26,-13,13,26])top.box(0x57626a,x,28.2,-26,.5,.6,104,0,0,0,'paint')
 for(let z=14;z>-74;z-=12)for(const x of [-19.5,0,19.5]){top.box(0x2b3237,x,27.7,z,1.5,.4,6.4,0,0,0,'paint');for(const k of [-.36,.36])top.box(0xe9f0f2,x+k,27.46,z,.22,.08,5.9,0,0,0,'light')}
 for(const z of [-3,3])top.box(Y,0,26.4,z+9,78,1.1,.7,0,0,0,'paint');top.box(0x3a3f42,9,26.2,9,3.2,1.8,5.4,0,0,0,'paint');pipe(top,[[9,25.4,9],[9,18.6,9]],.05,INK);top.box(Y,9,18.2,9,.9,1.1,.5,0,0,0,'paint')
 // the cage itself
 for(const s of [-1,1]){
  lattice(b,s*7.2,7.6,0,24,1.7,0x6f7a80,2.4);beam(b,s*7.2,20,7.6,s*3.3,20,7.6,.5,0x6f7a80,'paint',.7);beam(b,s*7.2,13.2,7.6,s*2.6,13.2,6.4,.5,0x6f7a80,'paint',.8);b.box(0x3b4348,s*2.3,13.2,5.3,.9,1.2,2.6,0,0,0,'steel');b.box(Y,s*2.3,13.2,3.95,1.1,1.4,.35,0,0,0,'paint')
  for(const x of [9.6,13.4])for(const z of [-5.4,6]){b.box(0x6f7a80,s*x,9.2,z,.34,18.4,.34,0,0,0,'paint');b.box(INK,s*x,.12,z,.9,.24,.9,0,0,0,'rust')}
  for(const [y,k] of [[4,0],[7.8,1],[11.2,2],[15.4,3]]){deck(b,s*11.5,.3,4.2,12,y,s<0?(k===2?'wse':'wnse'):'wnse'.replace('w','')+(k>2?'w':''));beam(b,s*9.6,y-3.4,-5.4,s*13.4,y-.3,-5.4,.12,0x6f7a80,'paint');beam(b,s*13.4,y-3.4,6,s*9.6,y-.3,6,.12,0x6f7a80,'paint')}
  for(let y=.4;y<15;y+=.42)b.box(0x9aa1a4,s*13.9,y,4.6,.05,.05,.7,0,0,0,'paint');for(const z of [4.22,4.98])b.box(0x9aa1a4,s*13.9,8,z,.07,16.2,.07,0,0,0,'paint')
  for(const [y,z] of [[6.6,-5.6],[14,-5.6],[17.8,6.2]]){b.box(0x23292d,s*9.3,y,z,.9,.7,.6,0,s*.5,0,'paint');b.box(0xffd9a0,s*9.08,y,z-.22,.68,.5,.2,0,s*.5,0,'light')}
 }
 b.box(0x6f7a80,0,24.2,7.6,16.4,.8,1.9,0,0,0,'paint')
 b.box(0x34393c,0,-.02,.4,13,.10,11,0,0,0,'steel')
 // clutter
 for(const [x,z,w,h,d,c,ry] of [[-20,2,4,2.4,3,0x4b5a46,.1],[-20.3,2.1,3,1.8,2.2,0x6b6b5c,.3,2.4],[-23.4,4,2.4,2.2,2.4,0x7a3f2b,0],[20,-6,5.8,2.5,2.5,0x46565e,.05],[20.4,-6.2,5.6,2.4,2.4,0x6d5b34,-.04],[24,-12,2.2,1.6,2.2,0x4b5a46,.5],[-31,-24,6,2.6,2.6,0x5b3327,0],[-31,-28,6,2.6,2.6,0x46565e,0],[31,-34,2.6,2.6,6,0x4b5a46,0],[-16,-32,2,1.3,2,0x6d5b34,.7],[17,-22,1.8,1.2,1.6,0x46565e,.2]])crate(b,x,ry===-.04?2.5:ry===.3?2.4:0,z,w,h,d,c,ry||0)
 cart(b,-13.5,-13,.5);cart(b,15.2,-15,-1.1);cart(b,24,-26,.2)
 for(let i=0;i<9;i++){const x=16.8+(i%3)*.95,z=9+(i/3|0)*1;b.add(tube,[0x7a3f2b,0x46565e,0x6d5b34][i%3],x,.62,z,.42,1.24,.42,0,0,0,'rust')}
 // a missile rack and spare shells waiting for the next machine
 for(let k=0;k<2;k++)for(let i=0;i<5;i++)b.add(tube,k?0x8f9489:0x6b7065,-28,1.1+k*.95,-8-i*1.0,.36,4.6,.36,Math.PI/2,Math.PI/2,0,'paint');b.box(0x3a4147,-28,.4,-10,4.4,.5,5.6,0,0,0,'paint')
 top.finish(root,m);for(const o of root.children)o.userData.shadow=false
 b.finish(root,m)
 // the boarding bridge, hinged on its own tower to the front and left
 const tw=new Batch(),hx=-16.6,hz=-18.7,bl=22.6,ang=Math.atan2(16.6,15.5);lattice(tw,hx,hz,0,13,2.2,0x6f7a80,2.2);deck(tw,hx-1.4,hz-1.2,5.2,3.4,11.2,'nws');tw.finish(root,m)
 const arm=group(root,hx,11.2,hz),ab=new Batch();ab.box(0x42494e,0,-.1,bl/2,2.1,.2,bl,0,0,0,'rust');for(let z=.4;z<bl;z+=.42)ab.box(0x6b747a,0,.02,z,1.9,.05,.1,0,0,0,'steel')
 for(const s of [-1,1]){rail(ab,s*1.05,.2,s*1.05,bl-.4,0);ab.box(Y,s*1.0,-.35,bl/2,.16,.5,bl,0,0,0,'paint');for(let z=0;z<bl-2;z+=2.2)beam(ab,s*1.0,-.5,z,s*1.0,-1.5,z+1.1,.1,0x6f7a80,'paint'),beam(ab,s*1.0,-1.5,z+1.1,s*1.0,-.5,z+2.2,.1,0x6f7a80,'paint');ab.box(0x6f7a80,s*1.0,-1.55,bl/2-.6,.18,.18,bl-2,0,0,0,'paint');for(let z=1.5;z<bl;z+=3.1)ab.box(0xffa24a,s*.98,.13,z,.07,.07,.5,0,0,0,'light')}
 for(let z=2;z<bl;z+=4)ab.box(0x6f7a80,0,-1.3,z,2,.12,.12,0,0,0,'paint');ab.finish(arm,m);arm.rotation.y=ang
 // cables from the cage to the machine
 const rubber=metal(0x23282b,{pbr:{nrm:'rubber',space:'world',scale:1.4,metal:.05,rough:.8}}),cables=group(root)
 for(const [a,c,d] of [[[-8.9,16,4.6],[-5.2,11.6,4.4],[-1.4,12.2,2.9]],[[8.9,16,4.6],[5.4,10.6,4.6],[1.5,11.4,2.9]],[[-7.2,8,7],[-4.4,5,5.6],[-1.3,8.6,2.4]],[[7.2,8,7],[4.8,4.2,5.4],[1.4,8.8,2.4]]]){hose(cables,[a,[(a[0]+c[0])/2,(a[1]+c[1])/2-1.4,(a[2]+c[2])/2],c,d],.13,rubber);hose(cables,[[a[0],a[1]+.5,a[2]],[c[0],c[1]-1,c[2]+.4],[d[0]*1.25,d[1]+.4,d[2]+.2]],.075,rubber)}
 decal(root,stencil('07',420),12,8,-20,20.5,22.95,768,512,0,Math.PI);decal(root,stencil('BAY 07　SEVENTH MOBILE UNIT',60),22,1.8,15,24.6,22.95,1200,100,0,Math.PI)
 for(const s of [-1,1]){decal(root,chevrons(),92,1.0,s*39.9,1.2,-27,2048,24,0,-s*Math.PI/2);decal(root,stencil(s<0?'A-1':'A-3',260),7,4,s*39.7,21,-14,512,300,0,-s*Math.PI/2)}
 decal(root,stencil('CATAPULT 2　▲',150),13,2.2,0,.02,-24,1024,176,-Math.PI/2,0);decal(root,chevrons(),25,1.3,0,24.6,-76.9,1024,54,0,0);decal(root,stencil('CATAPULT 2',170,'rgba(235,190,90,.95)'),15,2.6,0,27.6,-76.9,1024,180,0,0)
 for(const s of [-1,1])decal(root,chevrons(),13,.8,0,.045,s*5.9+.4,1024,62,-Math.PI/2,0)
 // working lights
 const sodium=0xffa95c,cool=0xcfe4ff,P=(c,I,x,y,z,d=70)=>{const l=new Lamp(c,I,d);l.position.set(x,y,z);root.add(l);return l}
 L.a=P(sodium,900,-13,6.5,-13);L.b=P(sodium,800,13,15,-9);L.c=P(cool,900,0,24,-30);L.d=P(cool,700,0,20,14);L.e=P(0xff8a3c,1200,0,14,-92);L.f=P(sodium,420,-9,16,6)
 return {root,arm,cables,L,swing:k=>{arm.rotation.y=ang+k*1.9}}
}

// ---- 2. the catapult: a tunnel through the cliff, 110 m from the machine to the open air --------------
export const MOUTH=-110
export function tunnel(root){
 const m=finishes(),b=new Batch(),r=seed(77),Z0=30,Z1=MOUTH,mid=(Z0+Z1)/2,L=Z0-Z1,w=13.4,h=27
 b.box(0x4e5254,0,-.5,mid,30,1,L,0,0,0,'floor');b.box(0x5b6061,0,h+.6,mid,30,1.2,L,0,0,0,'conc');for(const s of [-1,1])b.box(0x666b6a,s*(w+.8),h/2,mid,1.6,h+1,L,0,0,0,'conc');b.box(0x434b50,0,h/2,Z0+.5,30,h+1,1,0,0,0,'paint')
 for(let z=Z0-4;z>Z1+2;z-=10){
  for(const s of [-1,1]){b.box(0x5c676e,s*12.7,h/2,z,1.5,h,1.7,0,0,0,'paint');b.box(0x6d777d,s*11.85,h/2,z,.3,h,2.3,0,0,0,'paint');beam(b,s*12.4,18.5,z,s*6.6,26.2,z,1.0,0x5c676e,'paint',1.3);b.box(0x23292d,s*11.6,4.4,z,.3,1.2,1.0,0,0,0,'paint')
   b.box(0xffb260,s*11.62,10.6,z,.16,2.6,.34,0,0,0,'light')}
  b.box(0x5c676e,0,26.2,z,26,1.6,1.7,0,0,0,'paint');b.box(0x2b3237,0,25.2,z-5,2.8,.5,6.2,0,0,0,'paint');for(const k of [-.8,.8])b.box(0xe4eef2,k,24.9,z-5,.3,.1,5.7,0,0,0,'light')
  for(const s of [-1,1])for(let k=0;k<4;k++)if(r()<.8)b.box(k%2?0x4c565c:0x575f63,s*13.2,4.6+k*5.4+r()*.5,z-5,.6,4.6,7.4-r()*2,0,0,0,'paint')
 }
 for(const s of [-1,1]){
  // raised walkways with railings, pipes and cable trays
  b.box(0x5a5f60,s*11.4,.75,mid,4.2,1.5,L,0,0,0,'conc');b.box(Y,s*9.34,1.42,mid,.12,.2,L,0,0,0,'paint');rail(b,s*9.55,Z0-2,s*9.55,Z1+6,1.5)
  for(let z=Z0-3;z>Z1;z-=3)b.box(0x9fe4ff,s*9.25,.9,z,.08,.12,.9,0,0,0,'dim')
  pipe(b,[[s*12.2,8.4,Z0],[s*12.2,8.4,Z1+4]],.3,0x7a4a35,'rust');pipe(b,[[s*12.3,9.3,Z0],[s*12.3,9.3,Z1+4]],.18,0x8a8d86);pipe(b,[[s*12.3,21,Z0],[s*12.3,21,Z1+4]],.42,0x59646b);b.box(0x2b3237,s*11.9,19.8,mid,.9,.25,L-6,0,0,0,'paint')
  // the rails the shuttle runs on
  b.box(0x2a2f33,s*3.3,.12,mid,1.5,.26,L,0,0,0,'steel');b.box(0xb4babd,s*3.3,.32,mid,.42,.16,L,0,0,0,'steel');b.box(Y,s*5.3,.012,mid,.34,.024,L,0,0,0,'paint')
 }
 b.box(0x0c0e10,0,.03,mid,1.1,.08,L,0,0,0,'steel');for(const s of [-1,1])b.box(0x4a5258,s*.72,.06,mid,.3,.14,L,0,0,0,'steel')
 for(let z=Z0-6;z>Z1;z-=5)b.box(0x3b4043,0,.02,z,9,.05,.5,0,0,0,'steel')
 // the flight controller's room
 b.box(0x4b555b,12.6,8.6,-22,3.4,6.2,13,0,0,0,'paint');b.box(0x2c3337,10.85,5.4,-22,.3,.6,13.4,0,0,0,'paint');b.box(0x2c3337,10.85,11.9,-22,.3,.6,13.4,0,0,0,'paint');for(let k=0;k<4;k++){b.box(0xffc98a,10.86,8.8,-17.1-k*3.27,.1,3.0,2.7,0,0,0,'dim');b.box(0x2c3337,10.8,8.8,-18.75-k*3.27,.24,3.6,.3,0,0,0,'paint')}
 // jet blast deflector
 for(let k=-2;k<=2;k++){b.box(0x4b5257,k*3.6,2.6,12.6,3.4,6.6,.5,.62,0,0,'steel');b.box(0x343a3e,k*3.6,2.3,14.2,.4,5.4,.4,-.5,0,0,'paint')}
 // gate frame
 b.box(0x4f575b,0,h+1.6,Z1+1,34,4.4,5,0,0,0,'paint');for(const s of [-1,1])b.box(0x4f575b,s*15.2,h/2,Z1+1,4,h+4,5,0,0,0,'paint')
 b.finish(root,m)
 const gates=[-1,1].map(s=>{const g=group(root),q=new Batch();q.box(0x59636a,s*6.8,h/2,Z1+3,13.6,h,1.5,0,0,0,'paint');for(let y=2;y<h;y+=4.2)q.box(0x6b757b,s*6.8,y,Z1+3.95,13.4,.6,.5,0,0,0,'paint');for(let k=0;k<4;k++)q.box(0x475056,s*(1.7+k*3.4),h/2,Z1+3.9,.5,h-.5,.45,0,0,0,'paint');q.box(Y,s*.3,h/2,Z1+3.95,.5,h,.5,0,0,0,'paint');q.finish(g,m)
  decal(g,stencil(s<0?'0':'2',500),9,11,s*6.6,14,Z1+4.3,512,640);return g})
 // signal gantry and the lights that run towards the mouth
 const red=flat(0xff2a16,{glow:9}),off=()=>flat(0x1a0503,{glow:1}),lamps=[],gb=new Batch(),zs=-46
 gb.box(0x4b555b,0,22.6,zs,25,1.4,1.6,0,0,0,'paint');for(const s of [-1,1]){gb.box(0x23292d,s*8.2,20.6,zs,3.4,3.0,.9,0,0,0,'paint')}gb.finish(root,m)
 for(const s of [-1,1])for(let k=0;k<3;k++){const mat=flat(0xff2a16,{glow:9}),o=mesh(root,tube,mat,s*8.2+(k-1)*1.02,20.6,zs+.5,.38,.12,.38);o.rotation.x=Math.PI/2;const o2=mesh(root,tube,mat,s*8.2+(k-1)*1.02,20.6,zs-.5,.38,.12,.38);o2.rotation.x=Math.PI/2;lamps.push({mat,k,s})}
 const rabbit=[];for(let z=2;z>Z1+4;z-=5){const mat=flat(0x2dff9a,{glow:6});for(const s of [-1,1])box(root,mat,s*6.5,.1,z,.34,.1,1.7);rabbit.push({mat,z})}
 decal(root,stencil('▲　▲　▲',150),8,2,0,.05,-14,800,160,-Math.PI/2,0);decal(root,stencil('CAUTION  JET BLAST',90,'rgba(230,180,70,.9)'),12,1.3,-11.55,3.2,2,900,100,0,Math.PI/2);decal(root,stencil('2',500),7,9,-12.0,15,-15,512,640,0,Math.PI/2);decal(root,chevrons(),25,1.2,0,23.6,Z0-.2,1024,50,0,Math.PI)
 // shuttle: the plate, its bogies and the shoes that hold the feet
 const sled=group(root),q=new Batch();q.box(0x4c555b,0,.72,0,9.4,.5,11.6,0,0,0,'steel');q.box(0x30373b,0,.99,0,8.6,.06,10.8,0,0,0,'steel');for(const s of [-1,1]){q.box(0x3a4247,s*3.3,.5,0,1.9,.5,12.4,0,0,0,'steel');q.box(Y,s*4.75,.72,0,.12,.5,11.6,0,0,0,'paint');for(const z of [-4.6,-1.5,1.5,4.6])q.add(tube,0x8b9195,s*3.3,.55,z,.5,.5,.5,0,0,Math.PI/2,'steel')}
 for(const s of [-1,1])for(let k=0;k<9;k++)q.box(k%2?INK:Y,-4.2+k*1.05,.72,s*5.84,.95,.46,.08,0,0,0,'paint');q.box(0x5c676e,0,.6,-6.6,1.2,.6,1.8,0,0,0,'steel');q.box(0xff6a2a,0,1.0,-5.5,1.6,.06,.12,0,0,0,'light');q.finish(sled,m)
 const shoes=[-1,1].map(s=>{const g=group(sled),p=new Batch();for(const k of [-1,1]){p.box(0x59636a,k*1.95,.72,.1,.6,1.35,4.0,0,0,k*.12,'steel');p.box(Y,k*1.95,1.42,.1,.64,.12,4.0,0,0,k*.12,'paint');for(const z of [-1.2,1.2])p.add(tube,0xa9afb2,k*2.5,.55,z,.16,1.3,.16,0,0,Math.PI/2,'steel')}p.finish(g,m);return g})
 const heel=group(sled),hb=new Batch();for(const s of [-1,1]){hb.box(0x59636a,s*2.0,.9,3.6,3.0,1.7,.8,-.25,0,0,'steel');hb.box(Y,s*2.0,1.7,3.42,3.0,.14,.6,-.25,0,0,'paint')}hb.finish(heel,m)
 return {gates,lamps,rabbit,sled,shoes,heel,signal(k){for(const l of lamps){const on=k<0?true:k>=3||l.k<=Math.floor(k);if(k>=3)l.mat.color.set(0x1cff86);else l.mat.color.set(on?0xff2a16:0x140403)}},
  run(t,on){for(const [i,q] of rabbit.entries()){const p=((t*3.2-i*.16)%1+1)%1;q.mat.color.set(on?0x2dff9a:0xff9a3a).multiplyScalar(on?.12+.88*Math.exp(-p*5):.25)}}}
}
// ---- 3. the cliff the tunnel opens from, and the ridges beyond ---------------------------------------
export function cliff(root,noise){
 const m=finishes(),b=new Batch(),Z=MOUTH-2,rock=metal(0xffffff,{vertexColors:true,pbr:{nrm:'rock',space:'world',scale:.021,metal:0,rough:1,bump:1.2}}),n=noise(19),n2=noise(53)
 // rock face: a grid pushed in and out by noise, with a hole for the gate
 const X=190,Y0=-150,Y1=170,nx=150,ny=126,P=[],C=[],I=[],c=new T.Color(),at=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=mix(-X,X,i/nx),y=mix(Y0,Y1,j/ny),k=Math.max(0,1-Math.max(0,Math.max(Math.abs(x)-19,y-32,-12-y))/22),big=n(x*.011,y*.013,4)*26+n2(x*.05,y*.028,4)*9,lean=(y-10)*.34,ledge=Math.abs(((y+n(x*.02,3,2)*16)/27%1+1)%1-.5)*7
  const z=mix(-14+big+lean+ledge+Math.abs(x)*.10,3,ease(k));P.push(x+n2(y*.04,x*.03,2)*5*(1-k),y,Z+z);const g=clamp(.5+n(x*.03,y*.05,3)*.8),snow=clamp((ledge-2.3)*.5)*clamp((y-10)/70);c.set(0x6c675f).lerp(new T.Color(0x3f4a34),g*.55*(1-k)).lerp(new T.Color(0xcfd6db),snow*.85);C.push(c.r,c.g,c.b);at.push(Math.abs(x)<17&&y>-3&&y<31)}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,d=a+1,e=a+nx+1,f=e+1;if(at[a]&&at[d]&&at[e]&&at[f])continue;I.push(a,e,d,d,e,f)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals();const face_=mesh(root,g,rock,0,0,0);rock.side=T.DoubleSide
 // concrete portal, apron and struts
 for(const s of [-1,1]){b.box(0x777b79,s*19,12,Z-6,7,46,20,0,0,0,'conc');b.box(0x5e6362,s*15.9,12,Z-15.6,1.4,40,1.4,0,0,0,'paint');for(let y=-6;y<32;y+=7)b.box(0x8b8f8c,s*19,y,Z-16.1,7.4,.8,.5,0,0,0,'conc');b.box(0xffb260,s*15.3,14,Z-15.7,.3,18,.4,0,0,0,'light');beam(b,s*11,-2.2,Z-34,s*15,-26,Z-6,1.5,0x5c676e,'paint',1.8);b.box(0xff2a16,s*20,36.4,Z-14,.8,.9,.8,0,0,0,'light')}
 b.box(0x777b79,0,31.6,Z-6,45,8,20,0,0,0,'conc');b.box(0x6b6f6d,0,36.2,Z-7,49,1.6,23,0,0,0,'conc');b.box(0x5b6061,0,-1.1,Z-17,27,2.2,36,0,0,0,'conc');b.box(0x4b555b,0,-2.9,Z-17,24,1.6,35,0,0,0,'paint')
 for(const s of [-1,1]){b.box(0x2a2f33,s*3.3,.12,Z-17,1.5,.26,36,0,0,0,'steel');b.box(0xb4babd,s*3.3,.32,Z-17,.42,.16,36,0,0,0,'steel');for(let z=Z-2;z>Z-34;z-=4)b.box(0x2dff9a,s*12.6,.12,z,.4,.2,1.6,0,0,0,'light');b.box(Y,s*13.4,.1,Z-17,.3,.5,36,0,0,0,'paint')}
 for(const s of [-1,1])b.box(0x3b4348,s*3.3,.9,Z-34,2,1.6,1.6,0,0,0,'steel')
 b.finish(root,m)
 decal(root,stencil('07',420,'rgba(232,228,214,.8)'),10,7,-19,22,Z-16.45,768,540,0,Math.PI);decal(root,chevrons(),31,1.4,0,28.4,Z-16.2,1024,46,0,Math.PI)
 // far ridges
 const far=[];for(const [d,h,s,col] of [[620,150,3,0x3f4838],[1300,300,7,0x4a5349],[2600,560,12,0x55606a]]){const N=220,p=[],q=[],k=[],w=noise(100+s);for(let i=0;i<=N;i++){const a=-Math.PI*.5+(i/N-.5)*Math.PI*1.7,x=Math.cos(a)*d,z=Math.sin(a)*d,y=-120+h*(.12+.95*Math.pow(1-Math.min(1,Math.abs(w(i*.045,s,5))*1.7),1.5))+w(i*.3,1,3)*h*.07;for(const [Yy,R] of [[y,d],[-130+h*.12,d*.93],[-260,d*.8]]){p.push(Math.cos(a)*R,Yy,Math.sin(a)*R+MOUTH);c.set(col);if(Yy===y&&d>1000)c.lerp(new T.Color(0xd5dce2),clamp((y-h*.2)/(h*.3))*.8);q.push(c.r,c.g,c.b)}if(i<N){const o=i*3;k.push(o,o+1,o+3,o+1,o+4,o+3,o+1,o+2,o+4,o+2,o+5,o+4)}}
  const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setAttribute('color',new T.Float32BufferAttribute(q,3));e.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));e.setIndex(k);e.computeVertexNormals();const o=mesh(root,e,rock,0,0,0);o.userData.shadow=false;far.push(o)}
 return {face:face_,far}
}
