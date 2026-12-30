// What a machine of the highest rank wears on top of its paint: crests, reliefs, coils, vanes. The pieces
// are laid onto the armour where it really is (a ray finds the plate and the way it faces) and become part of
// the plate itself, so they move, cast shadows and are joined for the distance like everything else.
// They carry no weight in the battle: nothing here is read by the simulation.
import * as T from '../vendor/three.core.min.js'
import {gfx} from './parts.js'
import {place} from './finish.js'
const TAU=Math.PI*2

// ---- outlines, all within a box of about two by two ----
const BOLT=[[.26,1],[-.42,-.04],[-.03,-.02],[-.24,-1],[.42,.16],[.05,.15]].reverse()
const curve=(...L)=>{const s=new T.Shape();s.moveTo(...L[0]);for(const q of L.slice(1))q.length===2?s.lineTo(...q):q.length===4?s.quadraticCurveTo(...q):s.bezierCurveTo(...q);s.closePath();return s}
const FLAME=curve([-.42,-1],[-.95,-.35,-.62,.10],[-.55,-.10,-.38,-.18],[-.60,.45,-.06,1],[-.10,.55,.16,.25],[.28,.45,.24,.68],[.72,.20,.52,-.35],[.48,-.80,.30,-1])
const TONGUE=curve([-.26,-1],[-.55,-.2,-.05,.35],[.10,.62,-.02,1],[.42,.55,.36,.02],[.34,-.55,.22,-1])
const crescent=(k=.74,shift=.36)=>{const s=new T.Shape(),n=28,a=Math.acos(Math.max(-1,Math.min(1,(1+shift*shift-k*k)/(2*shift)))),b=Math.atan2(Math.sin(a),Math.cos(a)-shift);for(let i=0;i<=n;i++){const t=a+(TAU-2*a)*i/n;i?s.lineTo(Math.cos(t),Math.sin(t)):s.moveTo(Math.cos(t),Math.sin(t))}for(let i=1;i<n;i++){const t=TAU-b-(TAU-2*b)*i/n;s.lineTo(shift+k*Math.cos(t),k*Math.sin(t))}s.closePath();return s}
const MOON=crescent(),star=(n,r)=>{const s=[];for(let i=0;i<n*2;i++){const a=i/n*Math.PI+Math.PI/2,q=i%2?r:1;s.push([Math.cos(a)*q,Math.sin(a)*q])}return s}
const VANE=curve([-.10,-1],[-.16,.2,-.03,1],[.13,.55,.15,-.1],[.14,-.6,.09,-1])
const PANEL=[[-.5,-1],[-.5,.70],[-.16,1],[.5,.84],[.5,-1]].reverse()
const CHEVRON=[[-1,.10],[0,-.62],[1,.10],[1,.55],[0,-.16],[-1,.55]]
const PLATE=[[-.72,1],[.72,1],[.86,.2],[0,-1],[-.86,.2]].reverse()
const forms=new Map()
const shape=q=>q instanceof T.Shape?q:new T.Shape(q.map(e=>new T.Vector2(...e)))
// A flat piece of metal of this outline, its back at z = 0, with a broken edge.
function cutout(name,outline,depth,edge){
 const key=name+depth+edge;if(forms.has(key))return forms.get(key)
 const g=new T.ExtrudeGeometry(shape(outline),{depth:Math.max(.001,depth-edge),bevelEnabled:edge>0,bevelSize:edge*.9,bevelThickness:edge,bevelOffset:-edge*.9,bevelSegments:1,curveSegments:9,steps:1});forms.set(key,g);return g
}
const solid=(key,make)=>{if(!forms.has(key))forms.set(key,make());return forms.get(key)}
const rod=(n=16)=>solid('rod'+n,()=>new T.CylinderGeometry(1,1,1,n)),cone=(n=16)=>solid('cone'+n,()=>new T.CylinderGeometry(.55,1,1,n)),ball=()=>solid('ball',()=>new T.SphereGeometry(1,16,10))
const hoop=(thin=.1,arc=TAU,n=40)=>solid('hoop'+thin+arc,()=>new T.TorusGeometry(1,thin,8,n,arc)),dome=()=>solid('dome',()=>new T.SphereGeometry(1,18,7,0,TAU,0,Math.PI/2).rotateX(Math.PI/2)),flatring=r=>solid('fr'+r,()=>{const s=new T.Shape();s.absarc(0,0,1,0,TAU);const h=new T.Path();h.absarc(0,0,r,0,TAU,true);s.holes.push(h);return new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelSize:.02,bevelThickness:.1,bevelSegments:1,curveSegments:28,steps:1})}),disc=(n=28)=>solid('disc'+n,()=>new T.CylinderGeometry(1,1,1,n).rotateX(Math.PI/2).translate(0,0,.5))

const m1=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),q0=new T.Vector3(),nm=new T.Matrix3()
class Smith{
 // `base` is the plate; `pal` its paints; `s` is -1 on the left side, where everything is mirrored.
 constructor(base,pal,s=1,shine=null){this.base=base;this.pal=shine?{...pal,10:shine}:pal;this.s=s;this.out={p:[],n:[],uv:[],c:[],i:[]};this.frames=[]}
 add(geo,slot,m,ao=1){
  const {p,n,uv,c,i}=this.out,a=geo.attributes,k=p.length/3,ink=new T.Color('#'+(this.pal[slot]??'c0a060')),flip=m.determinant()<0,light=slot===10?(gfx.on?.55:1.5):ao
  nm.getNormalMatrix(m)
  for(let e=0;e<a.position.count;e++){
   q0.fromBufferAttribute(a.position,e).applyMatrix4(m);p.push(q0.x,q0.y,q0.z);const [u,v]=place(slot,q0.x+q0.z*.7,q0.y,gfx.on);uv.push(u,v)
   q0.fromBufferAttribute(a.normal,e).applyMatrix3(nm).normalize();n.push(q0.x,q0.y,q0.z);c.push(ink.r*light,ink.g*light,ink.b*light)
  }
  const ix=geo.index?.array,N=ix?ix.length:a.position.count;for(let e=0;e<N;e+=3){const A=ix?ix[e]:e,B=ix?ix[e+1]:e+1,C=ix?ix[e+2]:e+2;flip?i.push(k+A,k+C,k+B):i.push(k+A,k+B,k+C)}
  return this
 }
 // The first plate a ray from o along d meets, on the right side; mirrored for the left one.
 hit(o,d){
  const s=this.s,a=this.base.attributes.position.array,ix=this.base.index.array,O=[o[0]*s,o[1],o[2]],l=Math.hypot(...d),D=[d[0]*s/l,d[1]/l,d[2]/l];let best=1e9,N=null
  for(let i=0;i<ix.length;i+=3){
   const p=ix[i]*3,q=ix[i+1]*3,r=ix[i+2]*3,ax=a[q]-a[p],ay=a[q+1]-a[p+1],az=a[q+2]-a[p+2],bx=a[r]-a[p],by=a[r+1]-a[p+1],bz=a[r+2]-a[p+2]
   const hx=D[1]*bz-D[2]*by,hy=D[2]*bx-D[0]*bz,hz=D[0]*by-D[1]*bx,A=ax*hx+ay*hy+az*hz;if(A>-1e-9&&A<1e-9)continue
   const sx=O[0]-a[p],sy=O[1]-a[p+1],sz=O[2]-a[p+2],u=(sx*hx+sy*hy+sz*hz)/A;if(u<0||u>1)continue
   const cx=sy*az-sz*ay,cy=sz*ax-sx*az,cz=sx*ay-sy*ax,v=(D[0]*cx+D[1]*cy+D[2]*cz)/A;if(v<0||u+v>1)continue
   const t=(bx*cx+by*cy+bz*cz)/A;if(t>0&&t<best){best=t;N=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx]}
  }
  if(!N)return null
  const e=Math.hypot(...N)*(N[0]*D[0]+N[1]*D[1]+N[2]*D[2]>0?-1:1)
  return {p:[(O[0]+D[0]*best)*s,O[1]+D[1]*best,O[2]+D[2]*best],n:[N[0]/e*s,N[1]/e,N[2]/e],d:[-d[0]/l,-d[1]/l,-d[2]/l]}
 }
 // A place on the armour: z leads out of the plate, y as near to `up` as it goes. `lean` 1 follows the plate,
 // 0 the ray that found it.
 on(o,d,{up=[0,1,0],lean=1,sink=.02}={}){
  const h=this.hit(o,d);if(!h)return null
  const z=h.n.map((e,i)=>h.d[i]+(e-h.d[i])*lean);return this.frame(h.p.map((e,i)=>e-h.d[i]*sink),z,up)
 }
 frame(p,z,up=[0,1,0]){const s=this.s;Z.set(z[0]*s,z[1],z[2]).normalize();Y.set(up[0]*s,up[1],up[2]);X.crossVectors(Y,Z);if(X.lengthSq()<1e-4)X.set(1,0,0);X.normalize();Y.crossVectors(Z,X);return new T.Matrix4().makeBasis(s<0?X.clone().negate():X,Y,Z).setPosition(p[0]*s,p[1],p[2])}
 // geometry, paint, frame, then place, size and turn within that frame
 put(geo,slot,f,x=0,y=0,z=0,w=1,h=w,d=1,rx=0,ry=0,rz=0,ao=1){if(!f)return this;m1.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'ZYX')),new T.Vector3(w,h,d));return this.add(geo,slot,f.clone().multiply(m1),ao)}
 cut(name,outline,slot,f,x,y,z,w,h,depth,rz=0,edge=.05,ao=1){return this.put(cutout(name,outline,1,edge),slot,f,x,y,z,w,h,depth,0,0,rz,ao)}
 rod(slot,f,x,y,z,r,l,way='y',n=16){return this.put(rod(n),slot,f,x,y,z,r,l,r,way==='z'?Math.PI/2:0,0,way==='x'?Math.PI/2:0)}
 // ---- pieces made of several ----
 // A medal: rim, dark ground, a sign, and a stone that glows.
 medal(f,r,sign,{gem=true,ground=5,rim=11,x=0,y=0,z=0,k=.62}={}){if(!f)return this;this.put(disc(),rim,f,x,y,z,r,r,.12*r).put(flatring(.82),rim,f,x,y,z+.08*r,r,r,.13*r).put(disc(),ground,f,x,y,z+.02*r,r*.84,r*.84,.13*r);if(sign)this.cut(...sign,rim,f,x,y,z+.12*r,r*k,r*k,.12*r,0,.06);if(gem)this.put(dome(),10,f,x,y,z+.15*r,r*.17,r*.17,r*.14);return this}
 // An insulator: a stack of skirts round a rod, a live tip on top. It stands along y.
 insulator(f,h,r,n=5){if(!f)return this;this.rod(14,f,0,h*.44,0,r*.42,h*.9);for(let i=0;i<n;i++)this.put(cone(18),i%2?13:9,f,0,h*(.10+.70*i/(n-1)),0,r*(1-.32*i/(n-1)),h*.075,r*(1-.32*i/(n-1)));this.rod(13,f,0,h*.90,0,r*.34,h*.10);return this.put(ball(),10,f,0,h*1.03,0,r*.40,r*.40,r*.40)}
 coil(f,r,n,step,{x=0,y=0,z=0,thin=.13,slot=12,glow=true}={}){if(!f)return this;for(let i=0;i<n;i++)this.put(hoop(thin),glow&&i%2?10:slot,f,x,y,z+i*step,r,r,r);return this}
}
const FRONT=[0,0,1],BACK=[0,0,-1],DOWN=[0,-1,0],INWARD=[-1,0,0]
// A piece that stands in the plane of travel: x of the outline points ahead, y up.
const edgeways=(k,p,up=[0,1,0],out=[1,0,0])=>k.frame(p,out,up)

// ---- 0: lightning and the things that catch it ----
const storm={
 head(k){const a=k.hit([0,9,-.55],DOWN),b=k.hit([0,9,.35],DOWN);if(a&&b){const f=edgeways(k,[0,(a.p[1]+b.p[1])/2-.10,-.10]);k.cut('comb',[[-.95,-.55],[-.80,.10],[-.30,.62],[.62,.95],[.95,.55],[.60,-.55]],11,f,0,.42,-.055,.95,.72,.11,0,.04).cut('comb2',[[-.70,-.5],[-.55,.08],[-.15,.42],[.60,.70],[.45,-.5]],10,f,.03,.40,-.075,.80,.58,.15,0,.03)}
  for(const s of [1,-1]){k.s=s;const f=k.on([5,1.35,.35],INWARD,{lean:0});if(f){k.put(disc(),13,f,0,0,0,.34,.34,.16).put(dome(),10,f,0,0,.15,.13,.13,.10).cut('bolt',BOLT,11,f,-.10,1.02,.05,.62,1.05,.10,-.42*0-.35)}}k.s=1},
 pauldron(k){for(const z of [-.62,.52]){const f=k.on([.62,9,z],DOWN,{lean:.55,up:[0,0,-1]});if(f)k.insulator(f.clone().multiply(m1.makeRotationX(Math.PI/2)),1.05,.30)}
  const f=k.on([9,.52,0],INWARD,{lean:1});k.cut('plate',PLATE,16,f,0,.02,.0,.92,.98,.09,0,.05).cut('bolt',BOLT,11,f,0,.02,.07,.62,.86,.13,0,.05).cut('bolt',BOLT,10,f,0,.02,.19,.26,.52,.05,0,.02)},
 canopy(k){k.medal(k.on([0,-1.02,-9],FRONT),.46,['star',star(8,.42)])},
 skirt(k){const f=k.on([.33,-1.05,-9],FRONT);k.cut('chev',CHEVRON,11,f,0,.30,0,.50,.42,.10).cut('chev',CHEVRON,11,f,0,-.05,0,.50,.42,.10).cut('bolt',BOLT,10,f,0,-.52,.02,.20,.34,.06,0,.02)},
 calf(k){const f=k.on([.02,.18,-9],FRONT,{lean:.4});k.cut('plate',PLATE,16,f,0,0,0,.62,.86,.12,0,.05).cut('bolt',BOLT,11,f,0,.02,.09,.40,.66,.12,0,.05);const e=k.on([9,.05,.25],INWARD,{lean:0});if(e)k.insulator(e.clone().multiply(m1.makeRotationX(Math.PI/2)),.62,.26,4)},
 elbow(k){const f=k.on([9,-1.0,0],INWARD);k.cut('bolt',BOLT,11,f,0,0,0,.42,.72,.11,0,.05)},
 shield(k){k.s=-1;const f=k.on([9,.4,0],INWARD,{lean:0});k.cut('bolt',BOLT,11,f,0,.2,0,1.05,3.3,.18,0,.05).cut('bolt',BOLT,10,f,0,.2,.15,.52,2.35,.09,0,.02);for(const y of [3.45,3.0])k.cut('chev',CHEVRON,16,f,0,y,.0,.95,.40,.14);for(const y of [-2.7,-3.1])k.cut('chev',CHEVRON,16,f,0,y,.0,.62,.34,.14);k.s=1},
 thorax(k){for(const s of [1,-1]){k.s=s;const f=k.on([1.62,2.95,-9],FRONT,{lean:.6});k.cut('chev',CHEVRON,11,f,0,0,0,.42,.40,.10)}k.s=1;const f=k.on([-1.55,9,1.35],DOWN,{lean:0,up:[0,0,-1]});if(f)k.insulator(f.clone().multiply(m1.makeRotationX(Math.PI/2)),1.75,.40,7)},
 rifle(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.45,1.02,-1.75],[1,0,0],[0,0,-1]);k.cut('bolt',BOLT,11,f,0,0,0,.42,1.15,.09,0,.04).cut('bolt',BOLT,10,f,0,0,.07,.18,.74,.05,0,.02)}k.s=1;k.coil(k.frame([0,.98,-4.55],FRONT),.31,6,.20,{thin:.15})},
 cannon(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.76,-1.78,-1.0],[1,0,0],[0,0,-1]);k.cut('bolt',BOLT,11,f,0,.2,0,.48,1.65,.13,0,.04).cut('bolt',BOLT,10,f,0,.2,.11,.22,1.05,.05,0,.02)}k.s=1},
 slide(k){k.coil(k.frame([.12,-1.82,-7.9],FRONT),.58,7,.30,{thin:.15})},
}
// ---- 1: iron out of the furnace ----
const blaze={
 head(k){const f=edgeways(k,[0,1.38,.05]);k.cut('tongue',TONGUE,11,f,-.62,.42,-.06,-.50,.62,.12,.35,.05).cut('tongue',TONGUE,11,f,-.10,.62,-.07,-.62,.86,.14,.55,.05).cut('tongue',TONGUE,11,f,.50,.56,-.06,-.54,.80,.12,.85,.05).cut('tongue',TONGUE,10,f,-.08,.48,-.10,-.34,.55,.20,.55,.03)
  for(const s of [1,-1]){k.s=s;const e=k.on([5,.95,.15],INWARD,{lean:0});k.cut('flame',FLAME,11,e,-.18,.42,0,-.52,.62,.12,-.55,.05)}k.s=1},
 pauldron(k){for(const [z,r,h,w] of [[-.95,.42,1.0,.55],[-.10,.06,1.25,.66],[.75,-.34,1.0,.55]]){const f=k.on([1.35,9,z],DOWN,{lean:0,up:[0,0,-1]});if(f){const e=k.frame([1.42,(k.hit([1.35,9,z],DOWN)?.p[1]??1.6)-.20,z],[1,.35,0]);k.cut('flame',FLAME,11,e,0,h*.72,-.05,w,h,.13,r,.05).cut('tongue',TONGUE,10,e,0,h*.55,-.09,w*.62,h*.62,.21,r,.03)}}
  const f=k.on([9,.15,-.1],INWARD);k.medal(f,.72,['flame',FLAME],{gem:false,k:.60})},
 canopy(k){k.medal(k.on([0,-.80,-9],FRONT),.36,['flame',FLAME],{gem:false,k:.62})},
 thorax(k){for(const s of [1,-1]){k.s=s
   for(const [x,z,h] of [[1.55,.75,1.35],[1.08,.95,1.7]]){const t=k.hit([x,12,z],DOWN);if(!t)continue;const e=k.frame([x,t.p[1]-.1,z],[0,0,-1],[.10*1,1,.34]);k.rod(3,e,0,h*.5,0,.235,h,'y',18).rod(13,e,0,h*.98,0,.285,.16,'y',18).rod(13,e,0,h*.34,0,.265,.10,'y',18).rod(11,e,0,h*.62,0,.265,.07,'y',18).put(disc(),10,e,0,h*1.06,0,.215,.215,.02,-Math.PI/2)}
   const f=k.on([.95,2.35,-9],FRONT,{lean:.7});k.cut('flame',FLAME,11,f,.10,.10,0,.42,.56,.10,-.25,.05)}k.s=1},
 skirt(k){const f=k.on([.30,-.95,-9],FRONT);k.cut('flame',FLAME,11,f,0,-.02,0,.46,.66,.11,0,.05).cut('tongue',TONGUE,10,f,0,-.10,.07,.28,.42,.08,0,.03)},
 calf(k){const f=k.on([.15,-2.6,-9],FRONT,{lean:.8});k.cut('flame',FLAME,11,f,0,.05,0,.86,1.35,.15,0,.05).cut('tongue',TONGUE,10,f,0,-.05,.11,.50,.92,.09,0,.03);const e=k.on([9,-2.4,-.1],INWARD,{lean:1});k.cut('flame',FLAME,11,e,0,0,0,.80,1.15,.14,0,.05)},
 elbow(k){const f=k.on([9,-.75,-.1],INWARD);k.cut('flame',FLAME,11,f,0,0,0,.52,.78,.12,Math.PI,.05)},
 blade(k){const L=[[1.55,.0],[2.5,-.02],[3.45,-.06],[4.4,-.16],[5.35,-.32],[6.3,-.52],[7.2,-.84],[8.05,-1.22]];for(const s of [1,-1])for(const [i,[y,x]] of L.entries()){const f=k.on([x,y,9*s],[0,0,-s],{lean:.4,sink:.01});if(!f)continue;const q=L[Math.min(L.length-1,i+1)],a=Math.atan2(L[Math.max(0,i-1)][1]-q[1],q[0]-L[Math.max(0,i-1)][0]);k.cut('tongue',TONGUE,i%2?13:11,f,0,0,0,.44-.028*i,.56-.02*i,.07,s*a,.04)}},
 rifle(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.43,1.0,-1.1],[1,0,0],[0,0,-1]);k.cut('flame',FLAME,11,f,0,0,0,.46,1.0,.11,0,.05).cut('tongue',TONGUE,10,f,0,-.05,.06,.28,.68,.08,0,.03)}k.s=1},
}
// ---- 2: the moon, and how it wanes ----
const phases=(k,f,r,step,n=7,dir=[0,1])=>{if(!f)return;for(let i=0;i<n;i++){const t=(i-(n-1)/2)*step,x=dir[0]*t,y=dir[1]*t,c=(i-(n-1)/2)/((n-1)/2),R=r*(1-.30*Math.abs(c));k.put(disc(),11,f,x,y,0,R*1.14,R*1.14,.06).put(disc(),5,f,x,y,.02,R,R,.055)
  if(Math.abs(c)<.05)k.put(disc(),10,f,x,y,.045,R*.88,R*.88,.05);else k.cut('moon'+i,crescent(.60+.34*Math.abs(c),.12+.30*Math.abs(c)+.12),10,f,x,y,.045,R*.86*(c>0?1:-1),R*.86,.05,0,.02)}}
const eclipse={
 head(k){k.s=-1;const f=k.on([5,1.05,.15],INWARD,{lean:0});k.put(disc(),11,f,0,0,0,.30,.30,.12).cut('moon',MOON,11,f,-.05,.55,.04,.72,.72,.10,Math.PI*.5+Math.PI,.04);k.s=1;const e=k.on([5,1.05,.05],INWARD,{lean:0});if(e){k.put(disc(),11,e,0,0,0,.36,.36,.14);for(let i=0;i<3;i++){const a=i/3*TAU+.5;k.put(dome(),10,e,Math.cos(a)*.17,Math.sin(a)*.17,.13,.105,.105,.09)}}},
 pauldron(k){const f=k.on([9,.05,0],INWARD);if(f){k.put(disc(36),11,f,0,0,0,.92,.92,.10).put(disc(36),5,f,0,0,.03,.84,.84,.10).put(hoop(.045,TAU,56),10,f,0,0,.13,.70,.70,.70).cut('moon',MOON,11,f,0,0,.10,.56,.56,.10,-.5,.04);for(let i=0;i<24;i++){const a=i/24*TAU;k.put(rod(6),11,f,Math.cos(a)*.80,Math.sin(a)*.80,.14,.012,i%6?.05:.10,.012,0,0,a-Math.PI/2)}}
  const t=k.on([.95,9,0],DOWN,{lean:.8,up:[1,0,0]});phases(k,t,.17,.44,5,[1,0])},
 canopy(k){const f=k.on([0,-.95,-9],FRONT);k.medal(f,.46,['moon',MOON],{gem:false,k:.62})},
 skirt(k){const f=k.on([.12,-.95,-9],FRONT);k.medal(f,.30,['moon',MOON],{gem:false,k:.62})},
 calf(k){const f=k.on([.1,-.05,-9],FRONT,{lean:.4});k.cut('moon',MOON,11,f,0,.10,0,.62,.62,.16,-Math.PI/2,.05);const e=k.on([.1,-2.9,-9],FRONT,{lean:.9});phases(k,e,.17,.42,5)},
 elbow(k){const f=k.on([9,-1.0,0],INWARD);k.cut('moon',MOON,11,f,0,0,0,.46,.46,.11,Math.PI/2,.05)},
 screen(k){for(const d of [1,-1]){k.s=1;const f=k.on([-d*9,.4,0],[d,0,0],{lean:0});if(!f)continue;const w=k.hit([-d*9,.4,0],[d,0,0]);if(d<0)continue
   k.put(hoop(.030,TAU,72),10,f,0,.5,.06,1.42,1.42,1.42).put(flatring(.93),11,f,0,.5,0,1.62,1.62,.10).put(disc(48),5,f,0,.5,.0,1.18,1.18,.10).cut('moon',MOON,11,f,0,.5,.07,1.06,1.06,.10,-.6,.03);for(let i=0;i<36;i++){const a=i/36*TAU;k.put(rod(6),11,f,Math.cos(a)*1.50,.5+Math.sin(a)*1.50,.09,.016,i%9?.07:.16,.016,0,0,a-Math.PI/2)}}},
 rail(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.44,1.08,-1.5],[1,0,0],[0,1,0]);phases(k,f,.24,.56,7,[1,0])}k.s=1;k.coil(k.frame([.05,1.27,-6.6],FRONT),.36,5,.26,{thin:.12,slot:11});for(const s of [1,-1]){k.s=s;const f=k.frame([.50,1.22,-4.9],[1,0,0],[0,1,0]);k.put(disc(36),11,f,0,0,0,.50,.50,.08).put(disc(36),5,f,0,0,.02,.44,.44,.08).cut('moon',MOON,10,f,0,0,.07,.38,.38,.06,-.5,.03)}k.s=1},
 barrel(k){k.coil(k.frame([-.54,0,-8.2],FRONT),.40,6,.30,{thin:.12,slot:11})},
 rifle(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.245,.86,-.70],[1,0,0]);k.put(disc(),5,f,0,0,0,.24,.24,.05).cut('moon',MOON,10,f,0,0,.03,.22,.22,.05,0,.02).put(flatring(.86),11,f,0,0,0,.29,.29,.07)}k.s=1},
}
// ---- 3: vanes that gather the light of the north ----
const fan=(k,f,n,from,to,long,short,w)=>{if(!f)return;for(let i=0;i<n;i++){const t=i/(n-1),a=from+(to-from)*t,l=long+(short-long)*t,x=-Math.sin(a),y=Math.cos(a),z=-.05-.11*i
  // a radiator: a framed panel, ribs across it, a bright line down the middle, a hinge at its foot
  k.cut('panel',PANEL,11,f,x*l*.55,y*l*.55,z,w,l*.45,.07,a,.02).cut('panel',PANEL,0,f,x*l*.55,y*l*.55,z-.015,w*.84,l*.425,.10,a,.02).cut('panel',PANEL,10,f,x*l*.56,y*l*.56,z-.03,w*.20,l*.385,.13,a,.02)
  for(let e=0;e<4;e++){const d=l*(.24+.15*e);for(const e of [-.02,.09])k.put(rod(6),16,f,x*d,y*d,z+e,.018,w*.80,.018,0,0,a+Math.PI/2)}
  k.put(rod(12),14,f,x*l*.09,y*l*.09,z+.05,.085,l*.10,.085,0,0,a)}
 k.put(disc(),11,f,0,0,-.05-.11*n,.42,.42,.30+.11*n).put(dome(),10,f,0,0,.24,.20,.20,.14)}
const aurora={
 head(k){for(const s of [1,-1]){k.s=s;const f=k.on([5,1.25,.35],INWARD,{lean:0});if(f)for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?10:11,f,-.12-.10*i,.42-.16*i,.02+.03*i,.85,.78-.14*i,.08,-.45-.30*i*-1,.04)}k.s=1;const g=k.on([0,1.95,-9],FRONT,{lean:.5});k.put(disc(),11,g,0,.05,0,.16,.16,.08).put(dome(),10,g,0,.05,.07,.10,.10,.08)},
 pauldron(k){const f=k.on([9,.60,.0],INWARD,{lean:0});if(f)for(let i=0;i<5;i++){const a=(i-2)*.36;k.cut('vane',VANE,i%2?11:15,f,-Math.sin(a)*.50,.30+Math.cos(a)*.62,.015*(5-Math.abs(i-2)),1.05,.62-.05*Math.abs(i-2),.08,a,.04)}k.put(disc(),11,f,0,-.06,0,.30,.30,.14).put(dome(),10,f,0,-.06,.13,.17,.17,.13)},
 canopy(k){k.medal(k.on([0,-1.02,-9],FRONT),.46,['star',star(6,.34)])},
 thorax(k){const t=k.hit([0,20,2.4],DOWN);if(t){const f=k.frame([0,t.p[1]-.06,2.4],[0,1,0],[0,0,-1]);k.put(hoop(.028,TAU,72),10,f,0,0,.02,1.95,1.95,1.95).put(flatring(.90),11,f,0,0,0,1.55,1.55,.08);for(let i=0;i<12;i++){const a=i/12*TAU;k.cut('vane',VANE,i%2?11:10,f,-Math.sin(a)*.78,Math.cos(a)*.78,.02,1.0,.50,.06,a,.04)}}
  for(const s of [1,-1]){k.s=s;const f=k.on([1.62,2.95,-9],FRONT,{lean:.6});k.cut('vane',VANE,11,f,0,.05,0,1.0,.52,.10,.5,.04).cut('vane',VANE,10,f,.16,-.05,0,.9,.44,.10,.9,.04)}k.s=1},
 vane(k){const f=k.frame([1.95,1.55,1.30],[0,.05,1],[.20,1,0]);fan(k,f,5,-.20,-1.86,4.6,2.7,.62)},
 skirt(k){const f=k.on([.33,-1.05,-9],FRONT);for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?10:11,f,(i-1)*.22,-.02,.0,1.0,.60-.10*Math.abs(i-1),.10,-(i-1)*.22,.04)},
 calf(k){const f=k.on([.02,.18,-9],FRONT,{lean:.4});for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?11:15,f,(i-1)*.26,.05,.02,1.25,.86-.16*Math.abs(i-1),.12,-(i-1)*.20,.04);k.put(dome(),10,f,0,-.55,.02,.15,.15,.14)},
 elbow(k){const f=k.on([9,-1.0,0],INWARD);for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?10:11,f,(i-1)*.18,0,0,.95,.62-.10*Math.abs(i-1),.10,-(i-1)*.20,.04)},
 shield(k){k.s=-1;const f=k.on([9,-1.6,0],INWARD,{lean:0});if(f){for(let i=0;i<7;i++){const a=(i-3)*.27,l=3.1-.42*Math.abs(i-3);k.cut('vane',VANE,i%2?10:11,f,-Math.sin(a)*l*.62,.2+Math.cos(a)*l*.62,.02+.012*(3-Math.abs(i-3)),2.0,l*.58,.10,a,.04)}k.put(disc(36),11,f,0,.05,0,.62,.62,.20).put(disc(36),5,f,0,.05,.06,.50,.50,.17).put(dome(),10,f,0,.05,.20,.32,.32,.20)}k.s=1},
 rifle(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.99,1.32,-3.75],[1,0,0],[0,0,-1]);for(let i=0;i<5;i++)k.cut('vane',VANE,i%2?10:11,f,(i-2)*.17,.05,.0,1.0,.52-.07*Math.abs(i-2),.10,-(i-2)*.16,.04);const g=k.frame([.45,1.02,-1.75],[1,0,0],[0,0,-1]);for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?10:11,g,(i-1)*.18,0,0,1.1,.85-.15*Math.abs(i-1),.09,-(i-1)*.14,.04)}k.s=1},
 pod(k){for(const s of [1,-1]){k.s=s;const f=k.frame([.94,1.45,-1.9],[1,0,0],[0,0,-1]);for(let i=0;i<5;i++)k.cut('vane',VANE,i%2?10:11,f,(i-2)*.24,.0,.0,1.0,1.10-.16*Math.abs(i-2),.10,-(i-2)*.14,.04)}k.s=1},
}
const LEDGER={'m0-storm':storm,'m1-blaze':blaze,'m2-eclipse':eclipse,'m3-aurora':aurora,'a0-storm':storm,'a1-blaze':blaze,'a2-eclipse':eclipse,'a3-aurora':aurora}
// `name` is the plate as the machine calls it, with R or L at the end where there are two.
export function trim(look,name,base){
 const book=LEDGER[look.id];if(!book||!base?.index?.count)return null
 const side=/[RL]$/.test(name)&&!book[name],key=side?name.slice(0,-1):name==='blade2'?'blade':name,f=book[key];if(!f)return null
 const k=new Smith(base,look.trim?{...look.pal,...look.trim}:look.pal,side&&name.endsWith('L')?-1:1,look.rare_.a.slice(1));f(k);return k.out.i.length?k.out:null
}
export {Smith,cutout,rod,cone,ball,hoop,dome,disc,flatring,star,VANE,TONGUE,FLAME,BOLT,MOON,CHEVRON}
