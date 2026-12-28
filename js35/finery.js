// The highest rank for the pilot: what is sewn, riveted and hung onto the suit, and what is built into the
// cockpit. Plain extra pieces on the joints they belong to; the suit and the cockpit underneath stay as they are.
import {T,gfx,TAU,group,mesh,flat,metal,v} from './parts.js'
import {Smith,disc,dome,rod,hoop,star,VANE,CHEVRON,cutout} from './crown.js'
const INK={11:'e2b152',13:'c98f34',16:'f2f4f8',5:'161a24',14:'9aa3b0',10:'7fd4ff',9:'b3202a'}
// Cord: three strands laid round each other along a line of points.
function cord(k,points,r,seg=points.length*7){
 const c=new T.CatmullRomCurve3(points.map(q=>v(...q))),N=c.computeFrenetFrames(seg,false)
 for(let s=0;s<3;s++){
  const L=[];for(let i=0;i<=seg;i++){const a=i*.62+s*TAU/3,p=c.getPointAt(i/seg);L.push(p.addScaledVector(N.normals[i],Math.cos(a)*r*.62).addScaledVector(N.binormals[i],Math.sin(a)*r*.62))}
  k.put(new T.TubeGeometry(new T.CatmullRomCurve3(L),seg*2,r*.62,5),s?11:13,new T.Matrix4())
 }
 return k
}
// Everything but what glows in one mesh, what glows in another.
function forge(k){
 const {p,n,uv,c,i,lit}=k.out,make=ix=>{if(!ix.length)return null;const to=new Map(),P=[],N=[],U=[],C=[],I=ix.map(e=>{let q=to.get(e);if(q===undefined){q=to.size;to.set(e,q);P.push(p[e*3],p[e*3+1],p[e*3+2]);N.push(n[e*3],n[e*3+1],n[e*3+2]);U.push(uv[e*2],uv[e*2+1]);C.push(c[e*3],c[e*3+1],c[e*3+2])}return q});const g=new T.BufferGeometry();for(const [a,d,s] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(a,new T.Float32BufferAttribute(d,s));g.setIndex(I);return g},a=[],b=[]
 for(let e=0;e<i.length;e+=3)(lit.has(i[e])?b:a).push(i[e],i[e+1],i[e+2]);return [make(a),make(b)]
}
class Tailor extends Smith{
 constructor(base,s=1){super(base,INK,s);this.out.lit=new Set()}
 on(o,d,q={}){return super.on(o,d,{sink:.0012,...q})}
 add(geo,slot,m,ao=1){const from=this.out.p.length/3;super.add(geo,slot,m,ao);if(slot===10)for(let e=from;e<this.out.p.length/3;e++){this.out.lit.add(e);for(let q=0;q<3;q++)this.out.c[e*3+q]=[.30,.72,1.0][q]}return this}
}
const F=[0,0,1],IN=[-1,0,0],DN=[0,-1,0]
// A shoulder board with a fringe of wire. It sits on the shoulder, clear of the arm that turns below it.
function board(k){
 const at=[.196,.556,.004],n=[.22,1,.02],g=k.frame(at,n,[1,0,0]);k.put(disc(36),11,g,0,0,-.006,.066,.066,.010).put(disc(36),16,g,0,0,-.003,.056,.056,.011).cut('star',star(8,.42),11,g,0,0,.007,.034,.034,.006,0,.06).put(dome(),10,g,0,0,.012,.010,.010,.007)
 k.put(cutout('strap',[[-.9,-1],[.9,-1],[.7,1],[-.7,1]],1,.05),16,g,0,-.070,-.005,.026,.052,.009).put(cutout('strap2',[[-1,-1],[1,-1],[.8,1],[-.8,1]],1,.05),11,g,0,-.070,-.0065,.030,.056,.008)
 for(let i=0;i<21;i++){const a=(i/20-.5)*Math.PI*1.3,c=Math.sin(a),s=Math.cos(a),q=k.frame([at[0]+s*.064-.014*s,at[1]-.014*s-.026,at[2]+c*.064],[s,-.1,c]);k.put(rod(7),i%2?11:13,q,0,0,0,.0052,.044,.0052)}
}
const SEWN={
 head(k){
  // a low comb from the brow to the nape, a bright line at its foot, a star over each ear
  const L=[];for(let i=0;i<=14;i++){const a=-.95+i/14*2.55,y=Math.cos(a),z=Math.sin(a),h=k.hit([0,.06+y*.6,z*.6],[0,-y,-z]);if(h)L.push([h.p[1],h.p[2]])}
  const H=i=>.004+.030*Math.sin(Math.PI*Math.min(1,(i+.6)/(L.length-1)*.86+.10))
  const fin=(w,up,slot)=>{for(let i=0;i<L.length-1;i++){const [y0,z0]=L[i],[y1,z1]=L[i+1],o=(y,z,h)=>{const l=Math.hypot(y-.05,z)||1;return [y+(y-.05)/l*h,z+z/l*h]},a=o(y0,z0,-.004),b=o(y1,z1,-.004),c=o(y0,z0,up(i)),d=o(y1,z1,up(i+1)),g=new T.BufferGeometry(),P=[],q=(...e)=>{for(const x of [e[0],e[1],e[2],e[0],e[2],e[3]])P.push(...x)},A=(p,x)=>[x,p[0],p[1]];q(A(a,w),A(b,w),A(d,w*.35),A(c,w*.35));q(A(a,-w),A(c,-w*.35),A(d,-w*.35),A(b,-w));q(A(c,-w*.35),A(c,w*.35),A(d,w*.35),A(d,-w*.35));g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.computeVertexNormals();k.put(g,slot,new T.Matrix4())}}
  if(L.length>3){fin(.0055,H,11);fin(.0125,()=>.0022,10)}
  for(const s of [1,-1]){k.s=s;const f=k.on([1,.075,.02],IN,{lean:0});k.put(disc(),11,f,0,0,0,.030,.030,.010).cut('star',star(8,.42),16,f,0,0,.009,.024,.024,.005,0,.06).put(dome(),10,f,0,0,.012,.0065,.0065,.005)}k.s=1},
 torso(k){
  // cords from the right shoulder to the breast, their tips, a star, bars, and light at the collar
  const on=(x,y,o=.012)=>{const h=k.hit([x,y,-1],F);return h?[x,y,h.p[2]-o]:[x,y,-.13]}
  for(const [i,low] of [.02,.055,.095].entries())cord(k,[on(.150,.470,.010),on(.150-.012*i,.395-low*.6,.018),on(.105-.012*i,.345-low,.020),on(.045-.006*i,.360-low*.55,.018),on(.012,.400,.012)],.0052)
  for(const [x,y] of [[.128,.36],[.150,.345]]){const p=on(x,y,.014),f=k.frame([x,y,p[2]],[0,0,-1]);k.rod(11,f,0,-.030,0,.0052,.060,'y',10).put(dome(),11,f,0,-.062,0,.0066,.0066,.0066);for(let i=0;i<4;i++)k.rod(13,f,0,-.010-i*.013,0,.0064,.003,'y',10)}
  const f=k.on([-.092,.335,-1],F,{lean:.5});k.cut('star',star(8,.40),11,f,0,0,0,.034,.034,.007,0,.06).cut('star',star(8,.40),16,f,0,0,.004,.025,.025,.006,.39,.06).put(dome(),10,f,0,0,.009,.0085,.0085,.006)
  const b=k.on([-.092,.405,-1],F,{lean:.5});for(let r=0;r<2;r++)for(let i=0;i<4-r;i++)k.cut('bar',[[-1,-1],[1,-1],[1,1],[-1,1]],[9,16,11,14,16,11,9][i+r*3],b,(i-(3-r)/2)*.0165,-r*.0092,0,.0074,.0040,.004,0,.08)
  const c=k.on([0,.125,-1],F,{lean:0});k.put(disc(),11,c,0,0,0,.028,.028,.008).put(disc(),5,c,0,0,.002,.023,.023,.008).cut('star',star(6,.36),11,c,0,0,.009,.017,.017,.004,0,.06)
  for(const s of [1,-1]){k.s=s;const L=[];for(let i=0;i<=6;i++){const y=.44-.040*i;const h=k.hit([.062+.004*i*i*.45,y,-1],F);if(h)L.push(v(.062+.004*i*i*.45,y,h.p[2]-.0015))}if(L.length>3){if(s<0)for(const q of L)q.x*=-1;k.s=1;k.put(new T.TubeGeometry(new T.CatmullRomCurve3(L),24,.0024,5),10,new T.Matrix4())}}k.s=1
  for(const s of [1,-1]){k.s=s;board(k)}k.s=1},
 fore(k){const f=k.frame([0,-.205,0],[0,-1,0],[0,0,-1]);k.put(hoop(.10,TAU,32),11,f,0,0,0,.056,.056,.056).put(hoop(.10,TAU,32),11,f,0,0,.030,.053,.053,.053).put(hoop(.045,TAU,32),10,f,0,0,.015,.0555,.0555,.0555);const e=k.on([1,-.12,0],IN);for(let i=0;i<3;i++)k.cut('chev',CHEVRON,11,e,0,.030-.020*i,0,.020,.016,.005,0,.08)},
 shin(k){const f=k.on([0,-.17,-1],F,{lean:.6});for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?11:16,f,(i-1)*.016,.0,.002,.075,.085-.018*Math.abs(i-1),.006,-(i-1)*.12,.06);k.put(dome(),10,f,0,-.082,.002,.010,.010,.008)},
 thigh(k){const f=k.on([.01,-.23,-1],F,{lean:.6});k.cut('chev',CHEVRON,11,f,0,.020,0,.040,.030,.005,0,.08).cut('chev',CHEVRON,16,f,0,-.008,0,.034,.026,.005,0,.08)},
 pack(k){const f=k.on([0,.055,1],[0,0,-1],{lean:0});k.put(disc(36),11,f,0,0,0,.062,.062,.010).put(disc(36),5,f,0,0,.003,.054,.054,.010).put(hoop(.05,TAU,40),10,f,0,0,.013,.044,.044,.044).cut('star',star(8,.42),11,f,0,0,.011,.036,.036,.007,0,.06);for(const s of [1,-1]){k.s=s;const e=k.on([.105,.05,1],[0,0,-1],{lean:0});for(let i=0;i<3;i++)k.cut('vane',VANE,i===1?10:11,e,(i-1)*.018,.012,.001,.08,.080-.014*Math.abs(i-1),.006,-(i-1)*.10,.06)}k.s=1},
}
const sewn=new Map();let gold=null,shine=null
const metalOf=()=>gold??=metal(0xffffff,{vertexColors:true,specular:0xfff0c0,shininess:80,pbr:{nrm:'steel',space:'object',scale:5,metal:.94,bump:.16,rough:.52,env:1.25}})
const lightOf=()=>shine??=flat(0xffffff,{vertexColors:true,glow:1.7})
// `shapes` are the pieces of the suit; what comes back lists, joint by joint, what goes onto them.
export function sew(shapes){
 if(sewn.size)return sewn
 for(const name of Object.keys(shapes)){const side=/[RL]$/.test(name),f=SEWN[side?name.slice(0,-1):name];if(!f)continue;const k=new Tailor(shapes[name],name.endsWith('L')?-1:1);f(k);sewn.set(name,forge(k))}
 return sewn
}
export function pin(parent,pair){const o=group(parent);if(pair[0])mesh(o,pair[0],metalOf(),0,0,0);if(pair[1])mesh(o,pair[1],lightOf(),0,0,0);return o}

// ---- the cockpit: inlaid light, a crest, and a small moon that hangs over the projector ----
export function salon(rig){
 const root=group(rig),k=new Tailor(new T.BufferGeometry()),w=(a,b,r,slot=10)=>{const p=v(...a),q=v(...b),d=q.clone().sub(p),l=d.length();const m=new T.Matrix4().compose(p.add(q).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(v(0,1,0),d.divideScalar(l)),v(r,l,r));k.add(rod(8),slot,m)}
 const lit=k.out;k.add=Smith.prototype.add.bind(k);const mark=(slot,f)=>{const from=lit.p.length/3;f();if(slot===10)for(let e=from;e<lit.p.length/3;e++){lit.lit.add(e);for(let q=0;q<3;q++)lit.c[e*3+q]=[1,.66,.26][q]}}
 for(const s of [1,-1]){
  mark(10,()=>{w([.17*s,-.158,-1.075],[.475*s,-.200,-1.075],.0020);w([.505*s,-.29,-.955],[.505*s,-.665,-.900],.0020);w([.70*s,-.765,-1.215],[1.50*s,-.765,-.42],.0030);w([1.475*s,-.765,-.36],[1.475*s,-.765,.80],.0030);w([.86*s,-.785,-1.0],[.86*s,-.785,-.99],.001)
   w([.665*s,-.70,-1.232],[.665*s,.74,-1.232],.0022);w([1.480*s,-.70,-.44],[1.480*s,.74,-.44],.0022)})
  mark(11,()=>{w([.165*s,-.150,-1.066],[.48*s,-.194,-1.066],.0040,11);w([.685*s,-.70,-1.226],[.685*s,.74,-1.226],.0040,11);w([1.468*s,-.70,-.462],[1.468*s,.74,-.462],.0040,11)
   for(const y of [-.62,-.30,.02,.34,.66]){for(const [x,z] of [[.676,-1.228],[1.474,-.452]]){const f=k.frame([x*s,y,z],[-x*s,0,-z]);k.put(disc(16),11,f,0,0,.0,.014,.014,.010)}}})
 }
 // a crest on the frame over the glass
 {const f=k.frame([0,.728,-.950],[0,-.18,1]);mark(11,()=>{k.put(disc(36),11,f,0,0,0,.050,.050,.012).put(disc(36),5,f,0,0,.004,.043,.043,.012).cut('star',star(8,.42),11,f,0,0,.016,.034,.034,.007,0,.06);for(const s of [1,-1])for(let i=0;i<5;i++)k.cut('vane',VANE,i%2?13:11,f,s*(.070+.030*i),.006-.004*i,.0,.060,.050-.006*i,.007,-s*(1.05+.09*i),.06)});mark(10,()=>k.put(hoop(.03,TAU,40),10,f,0,0,.017,.038,.038,.038))}
 // the plinth of the projector
 {const f=k.frame([.644,-.388,-.655],[0,1,0],[0,0,-1]);mark(11,()=>k.put(disc(32),11,f,0,0,0,.052,.052,.012).put(disc(32),5,f,0,0,.003,.044,.044,.012));mark(10,()=>k.put(hoop(.05,TAU,36),10,f,0,0,.016,.036,.036,.036))}
 const [a,b]=forge(k),light=flat(0xffffff,{vertexColors:true,glow:1.5});mesh(root,a,metal(0xffffff,{vertexColors:true,specular:0xfff0c0,shininess:80,pbr:{nrm:'steel',space:'object',scale:5,metal:.94,bump:.16,rough:.5,env:1.5,defines:{G_CABIN:'.0'}}}),0,0,0);mesh(root,b,light,0,0,0)
 // the moon: a net of light, a ring that carries its phases
 const holo=group(root,.644,-.268,-.655),net=(q,o)=>flat(q,{glow:1.2,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),ball=group(holo),lines=[]
 for(let i=0;i<6;i++){const g=new T.TorusGeometry(.062,.00045,4,40);g.rotateY(i*Math.PI/6);lines.push(g)}for(const y of [-.6,-.3,0,.3,.6]){const g=new T.TorusGeometry(.062*Math.sqrt(1-y*y),.00045,4,40);g.rotateX(Math.PI/2);g.translate(0,.062*y,0);lines.push(g)}
 const join=L=>{const g=new T.BufferGeometry(),p=[],n=[],u=[],ix=[];for(const q of L){const at=p.length/3;p.push(...q.attributes.position.array);n.push(...q.attributes.normal.array);u.push(...q.attributes.uv.array);for(const i of q.index.array)ix.push(i+at)}for(const [e,d,s] of [['position',p,3],['normal',n,3],['uv',u,2]])g.setAttribute(e,new T.Float32BufferAttribute(d,s));g.setIndex(ix);return g}
 mesh(ball,join(lines),net(0xffb858,.55),0,0,0);mesh(ball,new T.SphereGeometry(.0605,28,18,0,Math.PI),net(0xffd9a0,.16),0,0,0)
 const ring=group(holo),beads=[new T.TorusGeometry(.090,.0006,4,56).rotateX(Math.PI/2)];for(let i=0;i<8;i++){const g=new T.SphereGeometry(.0038+.0034*Math.abs(Math.cos(i*Math.PI/8)),10,7);g.translate(Math.cos(i*TAU/8)*.090,0,Math.sin(i*TAU/8)*.090);beads.push(g)}mesh(ring,join(beads),net(0xffe2b0,.8),0,0,0);ring.rotation.set(.34,0,.12)
 const beam=new T.Mesh(new T.CylinderGeometry(.070,.030,.075,28,1,true),net(0xffa840,.10));beam.position.y=-.078;holo.add(beam)
 return {root,step(t){ball.rotation.y=t*.35;ring.rotation.y=-t*.22;const k=.80+.20*Math.sin(t*1.4);light.color.setRGB(k,k,k);holo.position.y=-.268+.004*Math.sin(t*1.1)}}
}
