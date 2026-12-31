// A machine is some forty rigid plates, each an object with a place of its own. Drawn one by one, a
// dozen machines and their shadows would be most of the work of a frame. Here the plates are joined
// into one buffer, every corner carries the number of its plate, and the places travel along as a
// short list. One machine is then one drawing, with the same picture.
import {T} from './parts.js'
export const MOST=62
let serial=0
const no=g=>g.userData.no??=++serial
const near=(a,b)=>Math.abs(a-b)<.002
// The outline of a mesh for its shadow: points that share a place are joined, and every loose piece
// smaller than `least` metres is left out. A third of the work for the same shadow.
export function outline(P,I,least=1.2){
 const n=P.length/3,N=(I?I.length:n)/3|0,bits=Math.max(4,Math.ceil(Math.log2(n*2))),mask=(1<<bits)-1,slot=new Int32Array(1<<bits).fill(-1),id=new Int32Array(n),X=new Float32Array(n*3);let m=0
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let h=(Math.imul(Math.round(x*400),73856093)^Math.imul(Math.round(y*400),19349663)^Math.imul(Math.round(z*400),83492791))&mask,e
  while((e=slot[h])>=0&&!(near(X[e*3],x)&&near(X[e*3+1],y)&&near(X[e*3+2],z)))h=h+1&mask
  if(e<0){e=slot[h]=m++;X[e*3]=x;X[e*3+1]=y;X[e*3+2]=z}id[i]=e}
 const at=k=>id[I?I[k]:k]
 let keep=null
 if(least>0){
  const up=new Int32Array(m);for(let i=0;i<m;i++)up[i]=i
  const top=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a}
  for(let i=0;i<N;i++){const a=top(at(i*3));up[top(at(i*3+1))]=a;up[top(at(i*3+2))]=a}
  const box=new Float32Array(m*6);for(let i=0;i<m;i++){box[i*6]=box[i*6+1]=box[i*6+2]=1e9;box[i*6+3]=box[i*6+4]=box[i*6+5]=-1e9}
  for(let i=0;i<m;i++){const r=top(i)*6;for(let k=0;k<3;k++){const q=X[i*3+k];if(q<box[r+k])box[r+k]=q;if(q>box[r+k+3])box[r+k+3]=q}}
  keep=k=>{const r=top(k)*6;return Math.hypot(box[r+3]-box[r],box[r+4]-box[r+1],box[r+5]-box[r+2])>least}
 }
 const out=[];for(let i=0;i<N;i++){const a=at(i*3),b=at(i*3+1),c=at(i*3+2);if(a!==b&&b!==c&&a!==c&&(!keep||keep(a)))out.push(a,b,c)}
 return {p:X.slice(0,m*3),i:out}
}
const indexed=(g,ix,n)=>g.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(ix):new Uint32Array(ix),1))
const store=new Map()
// For the shadow: places and plate numbers only. Seen from close by the shadow is cast by the fine
// armour without its bolts, otherwise by the light version.
function shell(list,solid){
 const pick=list.map(g=>(solid?g.userData.mid:g.userData.low)||g.userData.form||g),key='s'+pick.map(no).join();if(store.has(key))return store.get(key)
 const parts=pick.map(g=>g.userData.shell??=outline(g.attributes.position.array,g.index?.array,g.userData.low?1.2:0))
 let n=0,m=0;for(const q of parts){n+=q.p.length/3;m+=q.i.length}
 const p=new Float32Array(n*4),ix=n<65536?new Uint16Array(m):new Uint32Array(m),g=new T.BufferGeometry(),from=g.userData.from=[];let a=0,b=0
 for(const [k,q] of parts.entries()){from.push(a);const e=q.p.length/3;for(let i=0;i<e;i++){const o=(a+i)*4;p[o]=q.p[3*i];p[o+1]=q.p[3*i+1];p[o+2]=q.p[3*i+2];p[o+3]=k}for(const i of q.i)ix[b++]=a+i;a+=e}
 g.setAttribute('place',new T.BufferAttribute(p,4));g.setIndex(new T.BufferAttribute(ix,1));store.set(key,g);return g
}
// For the picture: everything, in stretches of one material each.
function body(list,kinds,count){
 const key='b'+list.map(no).join()+'/'+kinds.join('');if(store.has(key))return store.get(key)
 let n=0,m=0;for(const g of list){n+=g.attributes.position.count;m+=g.index.count}
 const out={position:new Float32Array(n*3),normal:new Float32Array(n*3),uv:new Float32Array(n*2),color:new Float32Array(n*3)},part=new Float32Array(n),ix=new Uint32Array(m),g=new T.BufferGeometry();let a=0,b=0
 for(let q=0;q<count;q++){
  const from=b
  for(const [k,s] of list.entries())if(kinds[k]===q){
   const c=s.attributes.position.count,to=new Int32Array(c).fill(-1),first=a
   for(const i of s.index.array){if(to[i]<0)to[i]=a++;ix[b++]=to[i]}
   for(const name in out){const from_=s.attributes[name].array,w=s.attributes[name].itemSize,o=out[name];for(let i=0;i<c;i++)if(to[i]>=0)for(let e=0;e<w;e++)o[to[i]*w+e]=from_[i*w+e]}
   part.fill(k,first,a)
  }
  if(b>from)g.addGroup(from,b-from,q)
 }
 // Only the corners that are still used are kept.
 for(const name in out){const w=name==='uv'?2:3;g.setAttribute(name,new T.BufferAttribute(out[name].slice(0,a*w),w))}
 g.setAttribute('part',new T.BufferAttribute(part.slice(0,a),1));g.setIndex(new T.BufferAttribute(a<65536?Uint16Array.from(ix):ix,1));store.set(key,g);return g
}
// The city is cut into tiles so that only what is in view gets drawn, and every tile and finish used to be
// an order of its own. Now all tiles of one finish lie in one buffer, and a single order names the
// stretches that are in view.
let turn=null
export function arm(gl){
 const many=gl.getExtension('WEBGL_multi_draw'),draw=gl.drawElements.bind(gl)
 gl.drawElements=(mode,count,type,at)=>{
  const q=turn;if(!q)return draw(mode,count,type,at)
  turn=null;if(many){if(q.n)many.multiDrawElementsWEBGL(mode,q.counts,0,type,q.starts,0,q.n)}else for(let i=0;i<q.n;i++)draw(mode,q.counts[i],type,q.starts[i])
 }
}
const view=new T.Frustum(),seen=new T.Matrix4()
export function crowd(list,mat){
 let n=0,m=0;for(const {o} of list){n+=o.geometry.attributes.position.count;m+=o.geometry.index.count}
 const g=new T.BufferGeometry(),ix=new Uint32Array(m),out={};let a=0,b=0
 for(const name of ['position','normal','color','uv'])out[name]=new Float32Array(n*(name==='uv'?2:3))
 const parts=list.map(({o,cell})=>{
  const s=o.geometry,c=s.attributes.position.count,i=s.index.array,from=b;if(!s.boundingSphere)s.computeBoundingSphere();for(const name in out)out[name].set(s.attributes[name].array,a*(name==='uv'?2:3))
  for(let k=0;k<i.length;k++)ix[b++]=i[k]+a
  a+=c;return {cell,ball:s.boundingSphere,start:from*4,count:i.length}
 })
 for(const name in out)g.setAttribute(name,new T.BufferAttribute(out[name],name==='uv'?2:3));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();g.userData.own=true
 const o=new T.Mesh(g,mat),q={starts:new Int32Array(parts.length),counts:new Int32Array(parts.length),n:0};let drawn=0
 o.matrixAutoUpdate=o.frustumCulled=false;o.userData.scenery=o.userData.settled=true
 o.onBeforeRender=(r,scene,cam)=>{
  view.setFromProjectionMatrix(seen.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));q.n=drawn=0
  for(const e of parts)if(e.cell.node.visible&&view.intersectsSphere(e.ball)){q.starts[q.n]=e.start;q.counts[q.n++]=e.count;drawn+=e.count}
  turn=q
 }
 o.onAfterRender=r=>{turn=null;r.info.render.triangles-=(m-drawn)/3}
 return o
}
const cast=bone=>new T.ShaderMaterial({defines:{G_RIG:MOST},uniforms:{gBone:bone},colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.6,polygonOffsetUnits:2,
 vertexShader:'uniform vec4 gBone[G_RIG*3];attribute vec4 place;void main(){int k=int(place.w+.5)*3;vec4 p=vec4(place.xyz,1.);gl_Position=projectionMatrix*viewMatrix*vec4(dot(gBone[k],p),dot(gBone[k+1],p),dot(gBone[k+2],p),1.);}',fragmentShader:'void main(){}'})
const plain=T.Material.prototype
function bound(shader,renderer){plain.onBeforeCompile.call(this,shader,renderer);shader.uniforms.gBone=this.userData.bone;shader.uniforms.gWas=this.userData.was}
const empty=new T.BufferGeometry()
export class Rig{
 constructor(root,hips,scene){
  this.root=root;this.hips=hips;this.at=-9;this.n=0;this.geos=[];this.mats=[];this.kinds=[];this.used=[];this.skins=new Map();this.stale=true
  this.bone=new Float32Array(MOST*12);this.was=new Float32Array(MOST*12);this.ub={value:this.bone};this.uw={value:this.was}
  this.ball=new T.Sphere(new T.Vector3(),19);this.dots=new Float32Array(MOST*4)
  const hold=(mat)=>{const o=new T.Mesh(empty,mat);o.matrixAutoUpdate=false;o.boundingSphere=this.ball;o.userData.rig=true;return o}
  this.body=hold([]);this.body.visible=false;scene.add(this.body)
  const mat=cast(this.ub);this.fine=hold(mat);this.light=hold(mat);this.fine.layers.set(3);this.light.layers.set(3)
  this.casts=false;this.whole=false
 }
 // Read off where every plate stands. `join` asks for the picture to be drawn in one go as well;
 // that is done only for the light version, which is what most machines wear most of the time.
 sync(frame,cut,join){
  const {root,hips,bone,was}=this;this.body.visible=this.casts=this.whole=false;hips.visible=true
  if(!root.visible)return
  const fresh=cut||this.at!==frame-1;this.at=frame;was.set(bone);this.n=0;this.clear=false
  this.walk(hips,true,fresh)
  if(this.n!==this.geos.length){this.geos.length=this.mats.length=this.n;this.stale=true}
  if(this.n>MOST||!this.n){this.over=true;return}
  this.measure()
  if(this.stale)this.dress()
  if(this.cloth)this.flow()
  if(this.clear)return
  this.casts=true
  if(join&&!this.near){this.whole=this.body.visible=true;hips.visible=false}
 }
 // The smallest ball round everything that is shown, so that a machine beside the view is not drawn.
 measure(){
  const d=this.dots,n=this.n*4,c=this.ball.center;let a=1e9,b=1e9,e=1e9,f=-1e9,g=-1e9,h=-1e9,r=0
  for(let i=0;i<n;i+=4)if(d[i+3]>=0){const x=d[i],y=d[i+1],z=d[i+2],q=d[i+3];a=Math.min(a,x-q);b=Math.min(b,y-q);e=Math.min(e,z-q);f=Math.max(f,x+q);g=Math.max(g,y+q);h=Math.max(h,z+q)}
  c.set((a+f)/2,(b+g)/2,(e+h)/2)
  for(let i=0;i<n;i+=4)if(d[i+3]>=0)r=Math.max(r,Math.hypot(d[i]-c.x,d[i+1]-c.y,d[i+2]-c.z)+d[i+3])
  this.ball.radius=r
 }
 walk(o,on,fresh){
  const m=o.material
  if(o.isMesh&&m.defines?.G_SUIT){
   const k=this.n++,g=o.geometry
   if(this.geos[k]!==g||this.mats[k]!==m){this.geos[k]=g;this.mats[k]=m;this.stale=true}
   if(m.transparent)this.clear=true
   if(k<MOST){
    const b=this.bone,i=k*12
    if(on){
     const e=o.matrixWorld.elements,had=b[i]||b[i+1]||b[i+2]
     b[i]=e[0];b[i+1]=e[4];b[i+2]=e[8];b[i+3]=e[12];b[i+4]=e[1];b[i+5]=e[5];b[i+6]=e[9];b[i+7]=e[13];b[i+8]=e[2];b[i+9]=e[6];b[i+10]=e[10];b[i+11]=e[14]
     if(fresh||!had)this.was.set(b.subarray(i,i+12),i)
     if(!g.boundingSphere)g.computeBoundingSphere()
     const s=g.boundingSphere,x=s.center.x,y=s.center.y,z=s.center.z,d=this.dots,j=k*4
     d[j]=e[0]*x+e[4]*y+e[8]*z+e[12];d[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];d[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];d[j+3]=s.radius
    }else{this.dots[k*4+3]=-1;if(b[i]||b[i+1]||b[i+2]||b[i+3])b.fill(0,i,i+12)}
   }
  }
  const c=o.children;for(let i=0;i<c.length;i++)this.walk(c[i],on&&c[i].visible,fresh)
 }
 // A change of class or of detail: other buffers, or the same ones another machine already wears.
 dress(){
  this.stale=false;this.cloth=this.geos.map((g,k)=>g.userData.drape?[k,g,-1]:null).filter(Boolean);if(!this.cloth.length)this.cloth=null;const list=this.geos,used=this.used;used.length=0;for(let i=0;i<this.n;i++){let k=used.indexOf(this.mats[i]);if(k<0)k=used.push(this.mats[i])-1;this.kinds[i]=k}this.kinds.length=this.n
  this.near=list.some(g=>g.userData.low&&!g.userData.whole);const own=list.some(g=>g.userData.low);this.light.geometry=shell(list,false);this.fine.geometry=own?shell(list,true):this.light.geometry
  if(this.near)return
  this.body.geometry=body(list,this.kinds,used.length);this.body.material=used.map(m=>{
   let c=this.skins.get(m);if(!c){c=m.clone();c.color=m.color;c.emissive=m.emissive;c.defines={...m.defines,G_RIG:MOST};c.userData={bone:this.ub,was:this.uw,coat:m.userData.coat};c.onBeforeCompile=bound;this.skins.set(m,c)}return c})
 }
 // Cloth moves within its plate: its shadow is given the new corners.
 flow(){
  for(const q of this.cloth){
   const [k,g]=q;if(q[2]===g.userData.flow)continue;q[2]=g.userData.flow;const p=g.userData.shell.p
   for(const s of new Set([this.light.geometry,this.fine.geometry])){const at=s.attributes.place,o=s.userData.from[k]*4,d=at.array;for(let i=0,j=o;i<p.length;i+=3,j+=4){d[j]=p[i];d[j+1]=p[i+1];d[j+2]=p[i+2]}at.setUsage(T.DynamicDrawUsage);at.clearUpdateRanges();at.addUpdateRange(o,p.length/3*4);at.needsUpdate=true}
  }
 }
 drop(){this.body.removeFromParent();this.body.visible=this.casts=false}
}
