// Draws the surveyed fields. The boxes that stop a shell are the boxes on
// the screen. Only wires, foliage, signs and water are added here.
import {T,gfx,v,group,mesh,face,flat,metal,seed,sheet,clamp,mix} from './parts.js'
import {G} from './gfx.js'
import {outline,crowd} from './rig.js'
import {tower,motor} from './dress.js'
import {zoneModel,vaultModel} from './beacon.js'
import {turn,world as place,noise} from './terrain.js'
const half=Math.PI/2,ink=0x26323b
const metres={cement:9,panel:8,pavement:12,pavers:5,gravel:7,asphalt:11,worn:20,balcony:19.6,brick:20,glazing:21,steel:4,light:4}
const lift={panel:1.55,pavement:1.2,cement:1.22}
const cube=new T.BoxGeometry(),card=new T.PlaneGeometry()
const shade=new T.Color(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),N=new T.Matrix3(),V=v()
// Once a mesh lies on the graphics card its copy in memory is only a burden.
function lighten(g){if(!gfx.on)return;g.boundingSphere||g.computeBoundingSphere();const gone=function(){this.array=null};for(const a of [...Object.values(g.attributes),g.index])a?.onUpload(gone)}
class Bin{
 constructor(){this.n=0;this.m=0;this.cap=256;this.icap=512;this.p=new Float32Array(768);this.q=new Float32Array(768);this.c=new Float32Array(768);this.u=new Float32Array(512);this.i=new Uint32Array(512)}
 room(n,m){
  if(this.n+n>this.cap){while(this.n+n>this.cap)this.cap*=2;for(const [k,s] of [['p',3],['q',3],['c',3],['u',2]]){const a=new Float32Array(this.cap*s);a.set(this[k]);this[k]=a}}
  if(this.m+m>this.icap){while(this.m+m>this.icap)this.icap*=2;const a=new Uint32Array(this.icap);a.set(this.i);this.i=a}
 }
 quad(a,b,c,d,nx,ny,nz,r,g,bl,u0,v0,u1,v1){
  this.room(4,6)
  const {p,q,c:col,u,i}=this;let n=this.n,k=n*3,t=n*2,m=this.m
  for(const e of [a,b,c,d]){p[k]=e[0];p[k+1]=e[1];p[k+2]=e[2];q[k]=nx;q[k+1]=ny;q[k+2]=nz;col[k]=r;col[k+1]=g;col[k+2]=bl;k+=3}
  u[t]=u0;u[t+1]=v0;u[t+2]=u1;u[t+3]=v0;u[t+4]=u1;u[t+5]=v1;u[t+6]=u0;u[t+7]=v1
  i[m]=n;i[m+1]=n+1;i[m+2]=n+2;i[m+3]=n;i[m+4]=n+2;i[m+5]=n+3
  this.n+=4;this.m+=6
 }
 join(o){
  this.room(o.n,o.m);const n=this.n;this.p.set(o.p.subarray(0,o.n*3),n*3);this.q.set(o.q.subarray(0,o.n*3),n*3);this.c.set(o.c.subarray(0,o.n*3),n*3);this.u.set(o.u.subarray(0,o.n*2),n*2)
  for(let k=0;k<o.m;k++)this.i[this.m+k]=o.i[k]+n
  this.n+=o.n;this.m+=o.m
 }
 geometry(){
  const g=new T.BufferGeometry(),n=this.n
  g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,n*3),3));g.setAttribute('normal',new T.BufferAttribute(this.q.slice(0,n*3),3))
  g.setAttribute('color',new T.BufferAttribute(this.c.slice(0,n*3),3));g.setAttribute('uv',new T.BufferAttribute(this.u.slice(0,n*2),2))
  g.setIndex(new T.BufferAttribute(this.i.slice(0,this.m),1));g.userData.own=true // not shared with anything
  return g
 }
}
// Geometry sorted into square tiles, then by finish. Far tiles are skipped.
class Tiles{
 constructor(size,reach){this.size=size;this.reach=reach;this.map=new Map();this.y=0}
 // What stands in a house one can enter goes apart (@): it is lit by the lamps in there.
 bin(x,z,key,pad=0){
  if(this.within?.(x,z,pad))key+='@'
  const id=Math.floor(x/this.size)*1000+Math.floor(z/this.size)
  let t=this.map.get(id)
  if(!t)this.map.set(id,t=new Map())
  let b=t.get(key)
  if(!b)t.set(key,b=new Bin())
  return b
 }
 raise(y){this.y=y;return this}
 plane(...a){const [c,x,y,z,w,h,rx=0,ry=0,rz=0,key='steel',u=1,t=1]=a;this.add(card,c,x,y,z,w,h,1,rx,ry,rz,key,u,t)}
 box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,key='steel',u=1,t=1){this.add(cube,c,x,y,z,w,h,d,rx,ry,rz,key,u,t)}
 add(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,key='steel',u=1,t=1,bin=null){
  const b=bin||this.bin(x,z,key),a=shape.attributes,n=a.position.count,ix=shape.index?.array
  b.room(n,ix?ix.length:n)
  y+=this.y;shade.set(color).multiplyScalar(lift[key]||1)
  M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d));N.getNormalMatrix(M)
  const P=a.position.array,A=a.normal.array,U=a.uv?.array,m=M.elements,k=N.elements
  let i=b.n*3,j=b.n*2
  for(let q=0;q<n;q++){
   const X=P[3*q],Y=P[3*q+1],Z=P[3*q+2],e=A[3*q],f=A[3*q+1],g=A[3*q+2]
   b.p[i]=m[0]*X+m[4]*Y+m[8]*Z+m[12];b.p[i+1]=m[1]*X+m[5]*Y+m[9]*Z+m[13];b.p[i+2]=m[2]*X+m[6]*Y+m[10]*Z+m[14]
   const nx=k[0]*e+k[3]*f+k[6]*g,ny=k[1]*e+k[4]*f+k[7]*g,nz=k[2]*e+k[5]*f+k[8]*g,l=1/(Math.hypot(nx,ny,nz)||1)
   b.q[i]=nx*l;b.q[i+1]=ny*l;b.q[i+2]=nz*l
   b.c[i]=shade.r;b.c[i+1]=shade.g;b.c[i+2]=shade.b
   b.u[j]=U?U[2*q]*u:0;b.u[j+1]=U?U[2*q+1]*t:0;i+=3;j+=2
  }
  if(ix)for(const q of ix)b.i[b.m++]=b.n+q
  else for(let q=0;q<n;q++)b.i[b.m++]=b.n+q
  b.n+=n
 }
 // A surveyed box, with texture laid out in metres on every face.
 slab(o,buried=false,bin=null){
  const {x,z,w,d,y0,y1,c,s,k=0,key='steel',color=0xffffff}=o,b=bin||this.bin(x,z,key),S=metres[key]||8,a=w/2,e=d/2
  shade.set(color).multiplyScalar(lift[key]||1);const {r,g,b:bl}=shade
  const at=(l,m,y)=>[x+l*c+m*s,y+k*m,z+m*c-l*s],h=y1-y0
  const A=at(-a,-e,y0),B=at(a,-e,y0),C=at(a,e,y0),D=at(-a,e,y0),F=at(-a,-e,y1),G=at(a,-e,y1),H=at(a,e,y1),I=at(-a,e,y1)
  const one=(p,q,u,t,n,L)=>b.quad(p,q,u,t,n[0],n[1],n[2],r,g,bl,0,y0/S,L/S,y1/S)
  one(D,C,H,I,[s,0,c],w);one(B,A,F,G,[-s,0,-c],w);one(C,B,G,H,[c,0,-s],d);one(A,D,I,F,[-c,0,s],d)
  const t=1/Math.hypot(1,k)
  b.quad(I,H,G,F,-k*s*t,t,-k*c*t,r,g,bl,-a/S,-e/S,a/S,e/S)
  if(!buried)b.quad(A,B,C,D,k*s*t,-t,k*c*t,r,g,bl,-a/S,-e/S,a/S,e/S)
 }
 // A square member between two points.
 beam(a,b,r,color,key='steel'){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1,bin=this.bin((a[0]+b[0])/2,(a[2]+b[2])/2,key)
  let ux=-dz,uy=0,uz=dx,l=Math.hypot(ux,uz)
  if(l<L*.02){ux=1;uz=0;l=1}
  ux/=l;uz/=l
  const wx=(dy*uz-dz*uy)/L,wy=(dz*ux-dx*uz)/L,wz=(dx*uy-dy*ux)/L
  shade.set(color)
  const pt=(p,i,j)=>[p[0]+(ux*i+wx*j)*r*.5,p[1]+(uy*i+wy*j)*r*.5,p[2]+(uz*i+wz*j)*r*.5]
  for(const [i,j,m,n] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){
   const nx=ux*(i+m)/2+wx*(j+n)/2,ny=uy*(i+m)/2+wy*(j+n)/2,nz=uz*(i+m)/2+wz*(j+n)/2
   bin.quad(pt(a,i,j),pt(a,m,n),pt(b,m,n),pt(b,i,j),nx,ny,nz,shade.r,shade.g,shade.b,0,0,1,L/4)
  }
 }
 // A finish with only a handful of faces per tile is not worth a drawing of its own in each of them:
 // such tiles are put together until every drawing carries a fair load.
 settle(least){
  const keys=new Map();for(const [id,t] of this.map)for(const [key,b] of t)if(b.n)keys.has(key)?keys.get(key).push([id,b]):keys.set(key,[[id,b]])
  for(const [key,all] of keys){
   let total=0;for(const [,b] of all)total+=b.m/3
   let step=1,groups=new Map(all.map(e=>[e[0],[e]]));while(groups.size>1&&total/groups.size<least&&step<16){step*=2;groups=new Map();for(const e of all){const X=Math.round(e[0]/1000),Z=e[0]-X*1000,k=Math.floor(X/step)+'/'+Math.floor(Z/step);groups.has(k)?groups.get(k).push(e):groups.set(k,[e])}}
   if(step===1)continue
   for(const g of groups.values()){const [id,first]=g[0];for(const [other,b] of g.slice(1)){first.join(b);this.map.get(other).delete(key)}}
  }
  for(const [id,t] of this.map)if(!t.size)this.map.delete(id)
 }
 finish(root,mats,list,extra={}){
  if(gfx.on&&this.size<1e5)this.settle(1400)
  for(const t of this.map.values()){
   const node=group(root),box=new T.Box3()
   for(const [key,b] of t){
    if(!b.n)continue
    const o=mesh(node,b.geometry(),mats[key]||mats[key.endsWith('@')?'steel@':'steel'],0,0,0)
    o.matrixAutoUpdate=false;o.userData.scenery=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox)
   }
   const c=box.getCenter(v()),r=box.getSize(v()).length()/2
   list.push({node,x:c.x,y:c.y,z:c.z,r,reach:this.reach,...extra})
  }
  this.map.clear()
 }
}
// The shadow of everything that stands still. Shadows know no paint, so all finishes of a place are
// joined into one mesh, sorted into its own tiles. Rooms come and go with their house.
function silhouettes(cells,halls){
 const near=[],far=[],dark=o=>{const m=o.material;return o.isMesh&&m.isMeshStandardMaterial&&!m.transparent&&o.userData.shadow!==false&&!o.userData.floor}
 const put=(p,ix,out,node=null)=>{if(!ix.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(p.length/3<65536?new Uint16Array(ix):new Uint32Array(ix),1));g.computeBoundingSphere();const o=new T.Mesh(g);o.matrixAutoUpdate=false;o.layers.set(3);out.push({mesh:o,node})}
 const gather=list=>{
  let n=0,m=0;for(const o of list){n+=o.geometry.attributes.position.count;m+=o.geometry.index?.count??o.geometry.attributes.position.count}
  const p=new Float32Array(n*3),i=new Uint32Array(m);let a=0,b=0
  for(const o of list){o.userData.settled=true;const g=o.geometry,q=g.attributes.position,x=g.index?.array,k=x?x.length:q.count;p.set(q.array,a*3);for(let e=0;e<k;e++)i[b++]=(x?x[e]:e)+a;a+=q.count}
  return [p,i]
 }
 // Cut a joined mesh into square tiles by the middle of each face.
 const cut=({p,i},size,out)=>{
  const bins=new Map();for(let k=0;k<i.length;k+=3){const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3,id=Math.floor((p[a]+p[b]+p[c])/3/size)+'/'+Math.floor((p[a+2]+p[b+2]+p[c+2])/3/size);let e=bins.get(id);if(!e)bins.set(id,e=[]);e.push(k)}
  const mark=new Int32Array(p.length/3).fill(-1),own=new Int32Array(p.length/3);let turn_=0
  for(const e of bins.values()){const P=[],I=[];for(const k of e)for(let j=0;j<3;j++){const q=i[k+j];if(mark[q]!==turn_){mark[q]=turn_;own[q]=P.length/3;P.push(p[3*q],p[3*q+1],p[3*q+2])}I.push(own[q])}turn_++;put(new Float32Array(P),I,out)}
 }
 const flat_=(list,wide)=>list.flatMap(q=>q.node.children.filter(dark)).filter(o=>!wide||!(o.geometry.boundingSphere?.radius<5))
 const main=cells.filter(q=>!q.small),all=flat_(cells),rest=flat_(main,true)
 if(all.length)cut(outline(...gather(all),0),100,near)
 // From far away a box of light has a metre to the texel: nothing smaller is worth drawing there.
 if(rest.length)cut(outline(...gather([...rest,...halls.flatMap(h=>h.dim.children.length?h.dim.children.filter(dark):h.node.children.filter(dark))]),4.5),520,far)
 for(const h of halls)for(const node of [h.node,h.dim]){const l=node.children.filter(dark);if(l.length){const o=outline(...gather(l),0);put(o.p,o.i,near,node)}}
 return {near,far}
}
const srgb=(r,g,b)=>[r**2.2,g**2.2,b**2.2]
// ------------------------------------------------------------- materials
function finishes(world,images,map){
 const m={...world.mats},keys=['glazing','balcony','brick','worn','asphalt','pavers','gravel','cement']
 for(const [i,key] of keys.entries()){
  const src=images?.[i>>2]
  if(!src?.width){m[key]=world.mats[i===0?'glass':'pavement'];continue}
  const {g,map:t}=sheet(512,512,true),w=src.width/2,h=src.height/2
  g.drawImage(src,(i%2)*w+2,((i>>1)%2)*h+2,w-4,h-4,0,0,512,512);t.anisotropy=4
  const kind=['glass','facade','facade','stone','road','stone','stone','cement'][i],ground=i>=4&&i<7
  m[key]=gfx.on?metal(0xffffff,{map:t,vertexColors:true,pbr:{nrm:kind,pic:true,metal:i===0?.34:.02,bump:[1,1,1,1,1,1.1,1.5,.8][i],defines:{G_LAND:1,...(ground?{G_WET:'.60',G_GRAIN:'.3'}:{G_WALL:1,...(i?{G_GRAIN:'.14'}:{})}),...(map.index===2?{G_FROST:1}:{})}}})
   :new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:i===0?.31:.85,metalness:i===0?.28:.03,envMapIntensity:i===0?.85:.16})
 }
 const frost=map.index===2?{G_FROST:1}:{}
 m.steel=metal(0xffffff,{vertexColors:true,specular:0x20282c,shininess:20,pbr:{nrm:'steel',space:'world',scale:.25,metal:.22,defines:{G_LAND:1,...frost}}});m.light=flat(0xffffff,{vertexColors:true,glow:5})
 m.leaf=metal(0xffffff,{vertexColors:true,specular:0x050505,shininess:4,pbr:{nrm:'leaf',space:'world',scale:.42,metal:0,defines:{G_LEAF:1,...(map.index===2?{G_FROST:1}:{})}}})
 const r=seed(5501+map.index)
 const grain=(base,fn)=>{
  const {g,map:t}=sheet(512,512,true)
  g.fillStyle=base;g.fillRect(0,0,512,512)
  const dot=(x,y,q,c)=>{for(const a of [-512,0,512])for(const b of [-512,0,512]){if(x+a+q<0||x+a-q>512||y+b+q<0||y+b-q>512)continue;const s=g.createRadialGradient(x+a,y+b,0,x+a,y+b,q);s.addColorStop(0,c);s.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=s;g.fillRect(x+a-q,y+b-q,2*q,2*q)}}
  fn(g,dot)
  const im=g.getImageData(0,0,512,512),d=im.data
  for(let i=0;i<d.length;i+=4){const n=(r()-.5)*26;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
  g.putImageData(im,0,0);t.anisotropy=4;return t
 }
 const plate=()=>{const {g,map:t}=sheet(128,128,true);g.fillStyle='#e8eef0';g.fillRect(0,0,128,128);g.fillStyle='#8d9aa0';g.fillRect(0,0,128,3);g.fillRect(0,0,3,128);g.fillStyle='#ffffff';g.fillRect(3,3,125,2);for(const x of [12,64,116])for(const y of [12,64,116]){g.fillStyle='#7d898e';g.fillRect(x,y,3,3)}t.anisotropy=8;return t}
 const snow=map.index===2
 const soil=grain(snow?'#e9edf2':'#c9c7c1',(g,dot)=>{
  for(let i=0;i<170;i++)dot(r()*512,r()*512,30+r()*90,r()<.5?snow?'rgba(255,255,255,.3)':'rgba(238,232,218,.12)':snow?'rgba(150,170,196,.09)':'rgba(80,76,70,.09)')
  if(!snow)for(let i=0;i<3600;i++){const q=.6+r()*2.1;g.fillStyle=r()<.5?'rgba(60,58,54,.5)':'rgba(248,244,232,.5)';g.fillRect(r()*512,r()*512,q,q*.8)}
  else for(let i=0;i<70;i++){let x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);for(let k=0;k<8;k++)g.lineTo(x+=10+r()*9,y+=(r()-.5)*5);g.strokeStyle='rgba(140,160,190,.18)';g.lineWidth=1+r()*2;g.stroke()}
 })
 const rock=grain('#a5a39f',(g,dot)=>{
  for(let i=0;i<90;i++)dot(r()*512,r()*512,16+r()*60,r()<.5?'rgba(222,216,206,.28)':'rgba(40,42,46,.34)')
  for(let j=0;j<46;j++){const y=r()*512,h=1+r()*5;g.fillStyle=r()<.6?'rgba(38,38,42,.32)':'rgba(235,230,220,.2)';for(let x=0;x<512;x+=16)g.fillRect(x,y+Math.sin((x+j*37)*Math.PI/128)*5,16.5,h)}
  for(let j=0;j<60;j++){let x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++)g.lineTo(x+=(r()-.5)*16,y+=6+r()*14);g.strokeStyle='rgba(28,28,32,.5)';g.lineWidth=.7+r()*1.6;g.stroke()}
 })
 m.soil=metal(0xffffff,{map:soil,vertexColors:true,specular:snow?0x1c242c:0x0c0d0e,shininess:snow?16:6,pbr:{nrm:snow?'snow':'soil',metal:0,defines:{G_LAND:1,...(snow?{G_GRAIN:'.12'}:{G_WET:map.index===1?'.57':'.66',G_GRAIN:'.42',G_TURF:1})}}})
 m.rock=metal(0xffffff,{map:rock,vertexColors:true,specular:0x141618,shininess:10,pbr:{nrm:'rock',metal:0,defines:{G_LAND:1,G_GRAIN:'.3',...frost}}})
 // Carriageways: U runs from kerb to kerb and V along 24 m of road.
 const lane=(paint)=>{
  const {g,map:t}=sheet(512,512,true),p=m.asphalt.map?.image
  t.wrapS=T.ClampToEdgeWrapping
  g.fillStyle='#4b4e52';g.fillRect(0,0,512,512)
  if(p?.width)g.drawImage(p,0,0,512,512,0,0,512,512)
  paint(g);t.anisotropy=8
  return metal(0xffffff,{map:t,vertexColors:true,specular:0x14181c,shininess:22,pbr:{nrm:'road',pic:true,metal:0,defines:{G_LAND:1,G_GRAIN:'.34',G_WET:snow?'.62':'.545'}},polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})
 }
 const line=(g,x,w,c,on=512,off=0)=>{g.fillStyle=c;for(let y=0;y<512;y+=on+off)g.fillRect(x-w/2,y,w,on)}
 m.road=lane(g=>{g.fillStyle='#22282d55';g.fillRect(0,0,512,512);for(const x of [118,198,314,394]){const s=g.createLinearGradient(x-26,0,x+26,0);s.addColorStop(0,'#0d101300');s.addColorStop(.5,'#0d101344');s.addColorStop(1,'#0d101300');g.fillStyle=s;g.fillRect(x-26,0,52,512)}line(g,30,8,'#dedbccaa');line(g,482,8,'#dedbccaa');line(g,256,8,'#e9c765b0',96,160)})
 m.avenue=lane(g=>{g.fillStyle='#22282d55';g.fillRect(0,0,512,512);line(g,18,6,'#dedbccaa');line(g,494,6,'#dedbccaa');line(g,250,5,'#e9b54fc0');line(g,262,5,'#e9b54fc0');for(const x of [134,378])line(g,x,5,'#e8e6dab0',96,160)})
 m.sunken=lane(g=>{g.fillStyle='#56604e99';g.fillRect(0,0,512,512);line(g,256,7,'#c4bf9a55',96,160);for(let i=0;i<70;i++){const x=r()*512,y=r()*512,q=30+r()*70,c=g.createRadialGradient(x,y,0,x,y,q);c.addColorStop(0,i%2?'#7c805f44':'#2c3a3544');c.addColorStop(1,'#5a605000');g.fillStyle=c;g.fillRect(x-q,y-q,2*q,2*q)}})
 m.snow=lane(g=>{g.fillStyle='#b9c4cf';g.fillRect(0,0,512,512);for(const x of [96,176,336,416]){const s=g.createLinearGradient(x-34,0,x+34,0);s.addColorStop(0,'#5c656e00');s.addColorStop(.5,'#59616bcc');s.addColorStop(1,'#5c656e00');g.fillStyle=s;g.fillRect(x-34,0,68,512)}for(let i=0;i<260;i++){g.fillStyle=i%2?'#eef4faaa':'#4a525a55';g.fillRect(r()*512,r()*512,2+r()*26,1+r()*5)}for(const x of [0,488]){const s=g.createLinearGradient(x,0,x+24,0);s.addColorStop(x?1:0,'#eef3f8');s.addColorStop(x?0:1,'#eef3f800');g.fillStyle=s;g.fillRect(x,0,24,512)}})
 m.walk=metal(0xffffff,{map:m.pavers.map||null,vertexColors:true,specular:0x101214,shininess:8,pbr:{nrm:'stone',pic:true,metal:0,defines:{G_LAND:1,G_GRAIN:'.16',G_WET:'.59'}},polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 m.reflector=metal(0xffffff,{map:plate(),vertexColors:true,specular:0x3a464c,shininess:36,pbr:{nrm:'plate',pic:true,metal:.85,rough:1.15,defines:{G_LAND:1}},side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
 // City, ground and trees stand outside of the houses one can walk into, whose rooms have finishes of their
 // own (indoors), and only one map has a sea to dive into. The rest of the code stays out of these.
 for(const k in m){const o=m[k];if(gfx.on&&m[k]!==world.mats[k]&&o.isMeshStandardMaterial){o.defines.G_OPEN=1;if(!((map.sea??-1e9)>-1e3))o.defines.G_DRY=1}}
 return m
}
// The same finishes for whatever lies inside a house: these ask for the lamps under the ceiling.
function indoors(mats){
 const m={...mats};if(!gfx.on)return m
 for(const k in m){const o=m[k];if(!o.defines?.G_OPEN)continue;const q=m[k]=o.clone();q.defines={...o.defines};delete q.defines.G_OPEN}
 return m
}
// --------------------------------------------------------------- ground
const paints=[
 (x,z,h,m,n)=>{
  if(m>.95)return h<0?srgb(.33,.38,.36):srgb(.56,.53,.48)
  if(h<-1.5){const d=clamp((-h-2)/22),k=.5+.5*n;return srgb(mix(.60,.30,d)+k*.06,mix(.60,.40,d)+k*.07,mix(.47,.36,d)+k*.03)}
  const az=Math.abs(z),bank=clamp((h-7.5)/7)+clamp((az-520)/90),sand=clamp((4.7-h)/3)+(Math.hypot(x,z)<150||Math.hypot(x-470,z)<200?.4:0),k=n*.5+.5
  const g=[.60+.05*k,.59+.05*k,.55+.04*k],e=[.40+.1*k,.44+.08*k,.28+.05*k],s=[.72,.66,.52]
  const a=clamp(bank+(x>300&&az<200?.55:0)),b=clamp(sand)*(1-a)
  return srgb(...[0,1,2].map(i=>g[i]*(1-a-b)+e[i]*a+s[i]*b))
 },
 (x,z,h,m,n)=>{
  if(m>.9)return h<-1?srgb(.55,.54,.5):srgb(.50,.46,.38)
  if(h<-5)return srgb(.50+.05*n,.49+.05*n,.44+.04*n)
  const k=.5+.5*n,wild=clamp((Math.max(Math.abs(x)-396,Math.abs(z)-446))/40)+(h>9?.75:0)+clamp((k-.6)*5)*.55,a=clamp(wild)
  return srgb(mix(.60+.06*k,.40+.08*k,a),mix(.59+.05*k,.44+.06*k,a),mix(.555+.05*k,.27+.05*k,a))
 },
 (x,z,h,m,n)=>{
  if(m>.82)return srgb(.47+.06*n,.48+.06*n,.52+.06*n)
  const k=.5+.5*n,works=clamp((185-Math.hypot((x+345)*1.25,z))/70),w=clamp((m-.46)/.32)*.6
  return srgb(mix(mix(.90+.05*k,.50,w),.60+.06*k,works*.75),mix(mix(.94+.04*k,.52,w),.60+.05*k,works*.75),mix(mix(1,.57,w),.60+.05*k,works*.75))
 }
]
function ground(root,map,mats,list,soft,within){
 const s=map.site,paint=paints[map.index],n=noise(7),step=soft?2:1,size=soft?24:gfx.on?34:20
 const col=new Float32Array(s.H.length*3),nor=new Float32Array(s.H.length*3),W=s.W
 for(let j=0;j<=s.nz;j++)for(let i=0;i<=s.nx;i++){
  const k=j*W+i,x=-s.x+i*s.cx,z=-s.z+j*s.cz
  const gx=(s.H[j*W+Math.min(s.nx,i+1)]-s.H[j*W+Math.max(0,i-1)])/(s.cx*2),gz=(s.H[Math.min(s.nz,j+1)*W+i]-s.H[Math.max(0,j-1)*W+i])/(s.cz*2),l=1/Math.hypot(gx,1,gz)
  nor[3*k]=-gx*l;nor[3*k+1]=l;nor[3*k+2]=-gz*l
  const c=paint(x,z,s.H[k],Math.hypot(gx,gz),n(x*.03,z*.03,3)),t=.94+.12*n(x*.11,z*.11,2)
  col[3*k]=c[0]*t;col[3*k+1]=c[1]*t;col[3*k+2]=c[2]*t
 }
 for(let J=0;J<s.nz;J+=size)for(let I=0;I<s.nx;I+=size){
  const node=group(root);let top=-1e9
  for(const kind of [0,1,2]){ // soil, cliff, and soil that is the floor of a room
   const steep=kind===1?1:0
   const b=new Bin(),used=new Map()
   const vert=(i,j)=>{
    const key=j*W+i
    if(used.has(key))return used.get(key)
    b.room(1,0)
    const q=b.n++,x=-s.x+i*s.cx,z=-s.z+j*s.cz,h=s.H[key]
    top=Math.max(top,h)
    b.p.set([x,h,z],q*3);b.q.set(nor.subarray(3*key,3*key+3),q*3);b.c.set(col.subarray(3*key,3*key+3),q*3)
    // Cliffs take their texture from the side so strata stay horizontal.
    b.u.set(steep?[(Math.abs(nor[3*key])>Math.abs(nor[3*key+2])?z:x)/17,h/17]:[x/13,z/13],q*2)
    used.set(key,q);return q
   }
   for(let j=J;j<Math.min(s.nz,J+size);j+=step)for(let i=I;i<Math.min(s.nx,I+size);i+=step){
    const u=Math.min(s.nx,i+step),w=Math.min(s.nz,j+step),h=[s.H[j*W+i],s.H[j*W+u],s.H[w*W+i],s.H[w*W+u]]
    let is=(Math.max(...h)-Math.min(...h))/(s.cx*step)>.86?1:0
    if(!is){const q=within(-s.x+(i+u)/2*s.cx,-s.z+(j+w)/2*s.cz,s.cx*step*.7);if(q&&Math.max(...h)>q.y-.05)is=2}
    if(is!==kind)continue
    const a=vert(i,j),c=vert(u,j),d=vert(i,w),e=vert(u,w)
    b.room(0,6);b.i.set([a,d,c,c,d,e],b.m);b.m+=6
   }
   if(!b.m)continue
   const o=mesh(node,b.geometry(),steep?mats.rock:kind?mats['soil@']:mats.soil,0,0,0)
   o.matrixAutoUpdate=false;o.userData.scenery=true
  }
  const x=-s.x+(I+size/2)*s.cx,z=-s.z+(J+size/2)*s.cz
  list.push({node,x,y:0,z,r:size*s.cx*.75+40,reach:1e4})
 }
}
// Painted shadows and grime, laid over dry ground as one transparent sheet.
function stains(root,map,soft){
 const s=map.site,S=soft?1024:2048,{g,map:t}=sheet(S,S),r=seed(313)
 g.translate(S/2,S/2);g.scale(S/(2*s.x),S/(2*s.z))
 const poly=(p,c)=>{g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath();g.fillStyle=c;g.fill()}
 const hull=p=>{p=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=q=>{const o=[];for(const e of q){while(o.length>1&&(o.at(-1)[0]-o.at(-2)[0])*(e[1]-o.at(-2)[1])-(o.at(-1)[1]-o.at(-2)[1])*(e[0]-o.at(-2)[0])<=0)o.pop();o.push(e)}o.pop();return o};return [...half(p),...half(p.reverse())]}
 const cast=(q,h,a)=>{
  const foot=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=place(q,i*q.w/2,j*q.d/2);return [p.x,p.z]})
  poly(hull([...foot,...foot.map(([x,z])=>[x-h*.768,z+h*.49])]),a)
  g.save();g.translate(q.x,q.z);g.rotate(-q.yaw)
  for(let i=0;i<5;i++){g.fillStyle='rgba(12,18,26,.09)';g.fillRect(-q.w/2-i*.9,-q.d/2-i*.9,q.w+i*1.8,q.d+i*1.8)}
  g.restore()
 }
 const dark=map.index===2?'rgba(46,66,98,.36)':'rgba(16,22,32,.42)'
 if(!gfx.on)for(const q of map.boxes)if(!q.wet&&(q.y??0)>-3)cast(q,Math.min(60,q.h*(q.kind==='rubble'||q.kind==='wreckage'?.35:1)),q.open&&q.kind!=='shed'?'rgba(16,22,32,.3)':dark)
 if(!gfx.on)for(const q of map.decks){for(const e of [0,2])poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=place(q,i*(q.w/2-e),j*q.d/2);return [p.x-18,p.z+12]}),'rgba(16,22,32,.2)')}
 for(let i=0;i<900;i++){const x=(r()*2-1)*s.x,z=(r()*2-1)*s.z,q=2+r()*11,c=g.createRadialGradient(x,z,0,x,z,q);c.addColorStop(0,map.index===2?'rgba(88,104,128,.12)':'rgba(34,30,24,.2)');c.addColorStop(1,'rgba(30,28,24,0)');g.fillStyle=c;g.fillRect(x-q,z-q,2*q,2*q)}
 t.anisotropy=4
 const p=[],u=[],ix=[],W=s.W,id=new Map(),vert=(i,j)=>{const k=j*W+i;if(!id.has(k)){id.set(k,p.length/3);const x=-s.x+i*s.cx,z=-s.z+j*s.cz;p.push(x,s.H[k]+.045,z);u.push(.5+x/(2*s.x),.5-z/(2*s.z))}return id.get(k)}
 for(let j=0;j<s.nz;j++)for(let i=0;i<s.nx;i++){
  if(Math.max(s.H[j*W+i],s.H[j*W+i+1],s.H[(j+1)*W+i],s.H[(j+1)*W+i+1])<s.sea-1.5)continue
  const a=vert(i,j),c=vert(i+1,j),d=vert(i,j+1),e=vert(i+1,j+1);ix.push(a,d,c,c,d,e)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(ix)
 const o=mesh(root,geo,flat(0xffffff,{map:t,transparent:true,opacity:soft?.98:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),0,0,0)
 o.renderOrder=-3;o.userData.scenery=true;o.matrixAutoUpdate=false
}
function ribbon(tiles,map,points,width,key,lift,tone=0xffffff){
 const s=map.site,line=[];let run=0
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(d/3.6))
  for(let k=i>1?1:0;k<=n;k++)line.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n})
 }
 shade.set(tone);const {r,g,b:bl}=shade,across=Math.max(2,Math.round(width/4))
 let last=null
 line.forEach((p,i)=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l
  if(i)run+=Math.hypot(p.x-line[i-1].x,p.z-line[i-1].z)
  const row=[]
  for(let k=0;k<=across;k++){const t=(k/across-.5)*width,x=p.x+nx*t,z=p.z+nz*t;row.push([x,s.at(x,z)+lift,z])}
  if(last){
   const bin=tiles.bin(p.x,p.z,key,width/2+4),full=key==='walk'?width/5:1,len=key==='walk'?5:24
   for(let k=0;k<across;k++)bin.quad(last.row[k+1],row[k+1],row[k],last.row[k],0,1,0,r,g,bl,0,0,0,0)
   // Overwrite the texture coordinates of the strip just added.
   for(let k=0;k<across;k++){
    const q=(bin.n-4*(across-k))*2,u0=k/across*full,u1=(k+1)/across*full,v0=last.run/len,v1=run/len
    bin.u.set([u1,v0,u1,v1,u0,v1,u0,v0],q)
   }
  }
  last={row,run}
 })
}
// ---------------------------------------------------------------- water
function water(root,map,soft){
 const {g,map:t}=sheet(512,512,true),r=seed(4825)
 g.fillStyle='#b9c6c9';g.fillRect(0,0,512,512)
 for(let i=0;i<5200;i++){const x=r()*512,y=r()*512,w=4+r()*30,h=.6+r()*1.7;g.fillStyle=i%6===0?'rgba(255,255,255,.55)':i%2?'rgba(226,244,246,.22)':'rgba(66,96,106,.26)';g.fillRect(x,y,w,h);if(x+w>512)g.fillRect(x-512,y,w,h)}
 t.anisotropy=4;t.repeat.set(1,1)
 const s=map.site,p=[],c=[],u=[],ix=[],nor=[],step=soft?4:1,W=s.W,size=soft?3:4,id=new Map()
 const vert=(i,j)=>{
  const k=j*W+i
  if(!id.has(k)){
   id.set(k,p.length/3);const x=-s.x+i*s.cx,z=-s.z+j*s.cz,d=s.sea-s.H[k],a=clamp(d/15)
   p.push(x,s.sea,z);nor.push(0,1,0);u.push(x/34,z/34)
   const q=srgb(mix(.56,.10,a**.6),mix(.80,.36,a**.7),mix(.78,.44,a**.7));c.push(...q);if(size===4)c.push(d<=0?0:mix(.34,.9,clamp(d/11)))
  }
  return id.get(k)
 }
 for(let j=0;j<s.nz;j+=step)for(let i=0;i<s.nx;i+=step){
  const a=Math.min(s.nx,i+step),b=Math.min(s.nz,j+step)
  if(Math.min(s.H[j*W+i],s.H[j*W+a],s.H[b*W+i],s.H[b*W+a])>s.sea+.4)continue
  const q=vert(i,j),e=vert(a,j),f=vert(i,b),h=vert(a,b);ix.push(q,f,e,e,f,h)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setAttribute('color',new T.Float32BufferAttribute(c,size));geo.setIndex(ix)
 const sea={nrm:'water',space:'water',metal:0,own:false,defines:{G_WATER:1,G_SOLID:1}}
 const mat=metal(0xffffff,{map:gfx.on?null:t,vertexColors:true,transparent:true,opacity:soft?.72:1,specular:0x7f9ea6,shininess:70,side:T.DoubleSide,depthWrite:gfx.on,pbr:sea})
 const o=mesh(root,geo,mat,0,0,0);o.renderOrder=-2;o.userData.scenery=true;o.matrixAutoUpdate=false
 // Open sea beyond the survey, east and west.
 const far=metal(gfx.on?0x2b6470:0xffffff,gfx.on?{pbr:sea}:{map:t,color:0x2b6470,specular:0xbfdce6,shininess:70})
 for(const k of [-1,1]){
  const q=new T.PlaneGeometry(1500,3000,8,16),a=q.attributes.uv
  for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*44,a.getY(i)*88)
  const e=mesh(root,q,far,k*(s.x+750),s.sea-.02,0);e.rotation.x=-half;e.userData.scenery=true;e.userData.shadow=false
 }
 return (time,under)=>{
  t.offset.set(time*.011,time*.017)
  if(gfx.on)return
  mat.opacity=soft?.72:under?.62:1;mat.color.setHex(under?0xbfeef0:0xffffff)
 }
}
// Hills beyond the boundary, so the field never ends in a straight edge.
function horizon(root,map,mats){
 const s=map.site,n=noise(211+map.index),rows=[0,46,110,200,330,520],snow=map.index===2,sea=map.index===0
 const rim=[],push=(x,z,nx,nz)=>rim.push({x,z,nx,nz})
 const X=s.x,Z=s.z,e=30
 for(let x=-X;x<X;x+=e)push(x,-Z,0,-1);for(let z=-Z;z<Z;z+=e)push(X,z,1,0)
 for(let x=X;x>-X;x-=e)push(x,Z,0,1);for(let z=Z;z>-Z;z-=e)push(-X,z,-1,0)
 const b=new Bin(),L=rim.length
 for(const [j,d] of rows.entries())rim.forEach((q,i)=>{
  const k=clamp(Math.min(X-Math.abs(q.x),Z-Math.abs(q.z))===0?1:0)
  // Fan the corners outwards.
  const ax=Math.max(0,Math.abs(q.x)-X+120)/120*Math.sign(q.x),az=Math.max(0,Math.abs(q.z)-Z+120)/120*Math.sign(q.z)
  const dx=q.nx||ax,dz=q.nz||az,l=Math.hypot(dx,dz)||1,x=q.x+dx/l*d*(l>1?1.3:1),z=q.z+dz/l*d*(l>1?1.3:1)
  const edge=s.at(q.x,q.z),wet=sea&&edge<2
  const peak=snow?170:sea?70:64,shore=sea&&!q.nz?clamp((Math.abs(q.z)-300)/260):1,h=wet?edge-6-d*.05:mix(-8,edge+Math.sin(Math.min(1,d/330)*half)*peak*(.62+.75*n(x*.006,z*.006,3))-(j===5?60:0),shore<1?Math.max(shore,1-d/160):1)
  b.room(1,0);const t=b.n++
  const m=snow?(n(x*.02,z*.02,2)>.12?[.42,.45,.52]:[.86,.91,.98]):[.36+.07*n(x*.02,z*.02),.42+.06*n(x*.03,z*.03),.27]
  b.p.set([x,h,z],t*3);b.c.set(srgb(...m),t*3);b.u.set([(x+z*.3)/22,h/22+z/40],t*2)
 })
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<L;i++){const a=j*L+i,c=j*L+(i+1)%L,d=a+L,e2=c+L;b.room(0,6);b.i.set([a,c,d,c,e2,d],b.m);b.m+=6}
 const geo=b.geometry();geo.computeVertexNormals()
 const N2=geo.attributes.normal;let up=0;for(let i=0;i<N2.count;i++)up+=N2.getY(i)
 if(up<0){const q=geo.index.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t}geo.computeVertexNormals()}
 const o=mesh(root,geo,mats.soil,0,0,0);o.userData.scenery=true;o.matrixAutoUpdate=false
}
// ------------------------------------------------------------- features
function truck(t,o){
 const q=turn({x:o.x,z:o.z},o.yaw),c=[0xb8592f,0x5d7480,0xa9a390][o.tone||0]
 const put=(lx,lz,w,d,y0,y1,color,key='steel')=>t.slab(turn({...place(q,lx,lz),w,d,y0:o.y+y0,y1:o.y+y1,color,key},o.yaw))
 put(0,1.6,2.7,7,.9,3.6,c,'panel');put(0,-3.6,2.5,2.2,.7,3,0xc9c8bd);put(0,-4.5,2.3,.5,1.7,2.7,0x1c2a33)
 put(0,0,2.2,10,.55,.95,0x20282d);for(const a of [-1,1])for(const b of [-3.6,2.6,4])put(a*1.2,b,.4,1,0,1,0x14191c)
}
function features(tiles,near,glow,map,soft){
 const S=map.site,geo={drum:new T.CylinderGeometry(1,1,1,14),cone:new T.CylinderGeometry(.12,1,1,14),ball:new T.SphereGeometry(1,20,10,0,Math.PI*2,0,half)}
 tiles.raise(0)
 for(const o of map.deco){
  if(o.kind==='strut')tiles.beam(o.a,o.b,o.r*(o.far?1:1.6),o.color)
  else if(o.kind==='cable')for(let i=1;i<o.points.length;i++)tiles.beam(o.points[i-1],o.points[i],o.r*1.7,o.color)
  else if(o.kind==='lamp'){tiles.add(cube,0xff4a28,o.x,o.y,o.z,1.1,1.3,1.1,0,0,0,'light');glow.push([o.x,o.y,o.z,9,0xff5a30])}
  else if(o.kind==='truck')truck(near,o)
  else if(o.kind==='train'){
   const q=turn({x:o.x,z:o.z},o.yaw),put=(lx,lz,w,d,y0,y1,color,key='steel')=>tiles.slab(turn({...place(q,lx,lz),w,d,y0:o.y+y0,y1:o.y+y1,color,key},o.yaw))
   put(0,0,2.9,o.l,.9,4,0xb9b7a8,'panel');put(0,0,2.96,o.l+.06,1.2,1.7,0x3f7d6a);put(0,0,2.98,o.l-1,2.3,3.3,0x1b2830);put(0,0,2.6,o.l-.4,4,4.2,0x7f8886);put(0,0,2,o.l-3,.2,.9,0x20282d)
  }else if(o.kind==='beacon'){tiles.add(geo.drum,0xfff2c2,o.x,o.y,o.z,1.9,3.4,1.9,0,0,0,'light');glow.push([o.x,o.y,o.z,34,0xffe6a8])}
  else if(o.kind==='cone')tiles.add(geo.cone,o.color,o.x,o.y+o.h/2,o.z,o.r,o.h,o.r)
  else if(o.kind==='derrick'){
   for(let k=0;k<6;k++){const a=o.y+o.h*k/6,b=o.y+o.h*(k+1)/6,p=5*(1-k/7.4),q=5*(1-(k+1)/7.4)
    for(const [i,j,m,n] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){tiles.beam([o.x+i*p,a,o.z+j*p],[o.x+i*q,b,o.z+j*q],.6,o.color);tiles.beam([o.x+i*p,a,o.z+j*p],[o.x+m*q,b,o.z+n*q],.3,o.color);tiles.beam([o.x+i*q,b,o.z+j*q],[o.x+m*q,b,o.z+n*q],.34,o.color)}}
  }else if(o.kind==='stack'){
   for(let k=0;k<5;k++){const a=o.h*k/5,r=o.r*(1-.06*k);tiles.add(geo.drum,k%2?0xb0523a:0xd8d3c6,o.x,o.y+a+o.h/10,o.z,r+1.1,o.h/5,r+1.1,0,0,0,k%2?'steel':'cement',4,2)}
   tiles.add(geo.drum,ink,o.x,o.y+o.h+.3,o.z,o.r*.72,.7,o.r*.72);glow.push([o.x+o.r,o.y+o.h-2,o.z,7,0xff5a30])
  }else if(o.kind==='dome'){
   tiles.add(geo.ball,0xd5dde0,o.x,o.y,o.z,o.r,o.r*1.02,o.r,0,.3,0,'steel',8,3);tiles.add(geo.drum,0x8f9a9d,o.x,o.y+.4,o.z,o.r*1.03,.9,o.r*1.03)
   for(let k=0;k<6;k++){const a=k*Math.PI/6;let p=null;for(let i=0;i<=8;i++){const e=i/8*Math.PI,q=[o.x+Math.cos(e)*Math.cos(a)*o.r*1.004,o.y+Math.sin(e)*o.r*1.024,o.z+Math.cos(e)*Math.sin(a)*o.r*1.004];if(p)tiles.beam(p,q,.22,0x9aa6a9);p=q}}
  }else if(o.kind==='pylon')pylon(tiles,glow,o)
  else if(o.kind==='dish'){
   const R=soft?7:22,A=soft?48:120
   for(let i=0;i<R;i++)for(let j=0;j<A;j++){
    const r0=o.r0+(o.r1-o.r0)*i/R,r1=o.r0+(o.r1-o.r0)*(i+1)/R,a=j*2*Math.PI/A,b=(j+1)*2*Math.PI/A
    const P=(r,q)=>{const x=o.x+Math.cos(q)*r,z=o.z+Math.sin(q)*r;return [x,S.at(x,z)+.12,z]}
    const e=S.slope(o.x+Math.cos(a)*r0,o.z+Math.sin(a)*r0),l=1/Math.hypot(e.x,1,e.z),t=(i*13+j*7)%97===0?.5:.76+.035*((i*5+j*3)%4)/3
    const c=srgb(t,t*1.03,t*1.05)
    tiles.bin(o.x+Math.cos(a)*r0,o.z+Math.sin(a)*r0,'reflector').quad(P(r0,a),P(r0,b),P(r1,b),P(r1,a),-e.x*l,l,-e.z*l,c[0],c[1],c[2],0,0,1,1)
   }
   for(let j=0;j<72;j++){const a=j*2*Math.PI/72,b=(j+1)*2*Math.PI/72,P=(r,q,h)=>{const x=o.x+Math.cos(q)*r,z=o.z+Math.sin(q)*r;return [x,S.at(x,z)+h,z]}
    if(Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))<.12)continue
    near.beam(P(96,a,1.1),P(96,b,1.1),.16,0xd6dcdc);near.beam(P(96,a,0),P(96,a,1.1),.16,0xd6dcdc)
    if(j%6===0)tiles.add(cube,0x7dffd0,...P(97.5,a,.5),.7,1,.7,0,0,0,'light')}
  }
 }
 for(const g of Object.values(geo))g.dispose()
}
function pylon(t,glow,o){
 const [w,H,e,m]=o.reach,R=h=>w*(1-h/H)**e+m,c=0x3f5b60,c2=0x5d767a
 for(let h=0;h<o.top;h+=6){
  const p=R(h),q=R(h+6),y=o.y+h,k=h+6,leg=Math.max(.8,2.6-h*.014),red=(h/24|0)%3===2?0xa8502f:c
  for(const [i,j,a,b] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){
   t.beam([o.x+i*p,y,o.z+j*p],[o.x+i*q,y+6,o.z+j*q],leg,red)
   if(h<30){ // Arched skirts between the feet.
    const s=(1-h/36)*.62;t.beam([o.x+i*p,y,o.z+j*p],[o.x+mix(i*q,a*q,.5-s*.72),y+6,o.z+mix(j*q,b*q,.5-s*.72)],leg*.42,c2)
    t.beam([o.x+a*p,y,o.z+b*p],[o.x+mix(a*q,i*q,.5-s*.72),y+6,o.z+mix(b*q,j*q,.5-s*.72)],leg*.42,c2)
   }else if(h!==84&&h!==42){t.beam([o.x+i*p,y,o.z+j*p],[o.x+a*q,y+6,o.z+b*q],leg*.36,c2);t.beam([o.x+a*p,y,o.z+b*p],[o.x+i*q,y+6,o.z+j*q],leg*.36,c2)}
   if(h>=24)t.beam([o.x+i*q,y+6,o.z+j*q],[o.x+a*q,y+6,o.z+b*q],leg*.4,c2)
  }
 }
 // The mast snapped in the shelling and hangs from its last stays.
 const y=o.y+o.top,z=o.z
 t.beam([o.x,y,z],[o.x+2,y+14,z+1],1.7,0xb8592f);t.beam([o.x+2,y+14,z+1],[o.x+15,y+7,z+9],1.3,0xb8592f);t.beam([o.x+15,y+7,z+9],[o.x+20,y-12,z+13],.8,0xd8d3c6)
 for(const a of [0,2.1,4.2])t.beam([o.x+Math.cos(a)*3,y-2,z+Math.sin(a)*3],[o.x+2,y+13,z+1],.24,c2)
 glow.push([o.x+2,y+14.6,z+1,10,0xff5a30])
 for(const s of [-1,1])for(const r of [62,70,104,112])t.add(cube,0xd6d6cb,o.x+s*(R(r)+1.4),o.y+r,o.z+(r%4?3:-3),1,3.6,3.2,0,.4*s)
}
const lump=new T.DodecahedronGeometry(1,0)
function rubble(t,q,r,panel){
 const n=Math.round(10+q.w*q.d*.09)
 for(let i=0;i<n;i++){
  const a=(r()-.5),b=(r()-.5),k=1-Math.max(Math.abs(a),Math.abs(b))*1.5,p=place(q,a*q.w*.98,b*q.d*.98),big=1.1+r()*Math.min(3.4,q.h*.55)
  const y=q.y+Math.max(.1,k*q.h*(.3+r()*.62))
  if(i%3===0)t.box(panel?0xc8ced0:[0xa9a59b,0x98948b,0xb4ad9e][i%9/3|0],p.x,y,p.z,big*1.9,.55,big*1.5,(r()-.5)*1.1,r()*6,(r()-.5)*1.1,panel?'panel':'cement',.35,.3)
  else t.add(lump,panel?0x8f989b:[0x9c978d,0x86837c,0xaca596][i%3],p.x,y-.2,p.z,big*.9,big*.62,big*.8,r()*3,r()*6,r()*3,'cement',.4,.4)
  if(i%4===0){const u=place(q,a*q.w*.9+1,b*q.d*.9);t.beam([p.x,y,p.z],[u.x+(r()-.5)*2,y+1.4+r()*2.2,u.z+(r()-.5)*2],.13,0x7a4a31)}
 }
 t.slab({...q,w:q.w*.86,d:q.d*.84,y0:q.y-1.5,y1:q.y+q.h*.34,key:'gravel',color:0xb0aaa0},true)
}
// Two-storey houses with tiled gables, the filling of any provincial town.
function home(t,q,n){
 const wall=[0xd8cfb9,0xc9c4b4,0xb9ab90,0xe0dccf,0xa89a86][n%5],roof=[0x3b4650,0x5a3a32,0x4a5560,0x354049][n%4],e=4.6,S=q.y,h=q.h
 t.slab({...q,y0:S-6,y1:S+e+1.4,key:'cement',color:wall},true)
 const W=q.w/2+.7,D=q.d/2+.8,y0=S+e+1.1,y1=S+h+1.7,b=t.bin(q.x,q.z,'steel'),P=(x,y,z)=>{const o=place(q,x,z);return [o.x,y,o.z]}
 shade.set(roof);const c=[shade.r,shade.g,shade.b],l=Math.hypot(y1-y0,W)
 for(const s of [-1,1]){const nx=s*(y1-y0)/l;b.quad(...(s>0?[P(W,y0,D),P(W,y0,-D),P(0,y1,-D),P(0,y1,D)]:[P(-W,y0,-D),P(-W,y0,D),P(0,y1,D),P(0,y1,-D)]),nx*q.c,W/l,-nx*q.s,...c,0,0,1,1)}
 shade.set(wall);for(const s of [-1,1])b.quad(...(s>0?[P(-W+.7,y0,D-.8),P(W-.7,y0,D-.8),P(0,y1-.5,D-.8),P(0,y1-.5,D-.8)]:[P(W-.7,y0,-D+.8),P(-W+.7,y0,-D+.8),P(0,y1-.5,-D+.8),P(0,y1-.5,-D+.8)]),q.s*s,0,q.c*s,shade.r,shade.g,shade.b,0,0,1,1)
 t.slab({...q,w:.5,d:q.d+1.9,y0:y1-.15,y1:y1+.2,color:0x2c343b})
 for(const s of [-1,1])for(const [lx,ly,w] of [[-q.w*.24,1,1.9],[q.w*.24,1,1.9],[-q.w*.24,3.9,1.7],[q.w*.24,3.9,1.7]]){t.slab({...q,...place(q,lx,s*(q.d/2+.02)),w,d:.1,y0:S+ly,y1:S+ly+1.3,color:(n+ly|0)%3?0x26323b:0x5a5f5c});t.slab({...q,...place(q,lx,s*(q.d/2+.12)),w:w+.3,d:.1,y0:S+ly-.12,y1:S+ly,color:0x7a8487})}
 t.slab({...q,...place(q,0,q.d/2+.9),w:q.w*.8,d:1.8,y0:S+2.7,y1:S+2.9,color:roof})
 if(n%3===0){for(const s of [-1,1])t.slab({...q,...place(q,s*(q.w/2+2.2),0),w:.2,d:q.d+3,y0:S-1,y1:S+1.5,key:'cement',color:0x9d9c95})}
}
// Utility poles and their wires follow one side of the streets.
function poles(t,map){
 const S=map.site
 for(const [n,q] of map.roads.entries()){
  if(q.kind!=='road'||q.width>18)continue
  let run=0,last=null
  for(let i=1;i<q.points.length;i++){
   const a=q.points[i-1],b=q.points[i],L=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/L,dz=(b.z-a.z)/L
   for(let u=(34-run%34)%34;u<L;u+=34){
    const side=n%2?1:-1,x=a.x+dx*u-dz*side*(q.width/2+2.1),z=a.z+dz*u+dx*side*(q.width/2+2.1),y=S.at(x,z)
    if(y<Math.max(S.sea,-2)+1||map.lanes.some(l=>Math.abs(l.x-x)<90&&S.over(l,x,z,.6))||!S.vacant(x,y,z,.6,11)){last=null;continue}
    t.beam([x,y-1,z],[x,y+11.4,z],.4,0x8f8f88,'cement');const arm=h=>[-1.3,0,1.3].map(k=>[x-dz*k,y+h,z+dx*k])
    for(const h of [10.7,9.3])t.beam([x-dz*1.5,y+h,z+dx*1.5],[x+dz*1.5,y+h,z-dx*1.5],.16,0x59636a)
    if((u*3|0)%2)t.add(lump,0x707b80,x+dx*.6,y+8.2,z+dz*.6,.55,.8,.55)
    const now=[...arm(10.85),...arm(9.45)]
    if(last&&Math.hypot(last[0][0]-now[0][0],last[0][2]-now[0][2])<58)for(let w=0;w<6;w+=1){const e=last[w],f=now[w],m=[(e[0]+f[0])/2,(e[1]+f[1])/2-.9,(e[2]+f[2])/2];t.beam(e,m,.055,0x20262a);t.beam(m,f,.055,0x20262a)}
    last=now
   }
   run+=L
  }
 }
}
function scrub(t,map,soft){
 const S=map.site,r=seed(77),want=soft?0:map.index===1?620:map.index===0?420:0
 let n=0
 for(let i=0;i<want*8&&n<want;i++){
  const x=(r()*2-1)*(S.x-30),z=(r()*2-1)*(S.z-30),y=S.at(x,z)
  if(map.index===0&&n<260?!(y<-9&&y>-27&&Math.abs(x+365)<250):y<Math.max(S.sea+2,-20))continue
  if(map.zones.some(o=>Math.hypot(o.x-x,o.z-z)<34)||map.lanes.some(o=>Math.abs(o.x-x)<90&&S.over(o,x,z,.4))||!S.vacant(x,y,z,.8,3))continue
  n++
  if(map.index===0&&y<-2)for(let k=0;k<4;k++){const h=3+r()*8,a=r()*6;t.beam([x+Math.cos(a)*1.2,y-.4,z+Math.sin(a)*1.2],[x+Math.cos(a)*(1.6+r()),y+h,z+Math.sin(a)*(1.6+r())],.34,[0x4c6b3c,0x5d7440,0x39583f][k%3],'leaf')}
  else for(let k=0;k<9;k++){const a=r()*6.3,h=.5+r()*1.3,q=.2+r()*1.5,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;t.beam([X,y-.1,Z],[X+(r()-.5)*.9,y+h,Z+(r()-.5)*.9],.17,[0x66703f,0x7d7d4c,0x54633a][k%3],'leaf')}
 }
}
const cabin=(t,q,n)=>{
 const o={...q,y0:0,y1:q.h,key:'panel',color:[0xb9c2c2,0xa8b4b8,0xc4bfb0,0x9fadb0][n%4]}
 t.raise(q.y);t.slab({...o,y0:q.y-8,y1:q.y+q.h});t.raise(0)
 t.slab({...o,w:q.w+.12,d:q.d+.12,y0:q.y+q.h*.52,y1:q.y+q.h*.68,key:'steel',color:0x20303a});t.slab({...o,w:q.w+.16,d:q.d+.16,y0:q.y+.2,y1:q.y+1.1,key:'steel',color:0xb8592f})
 t.slab({...o,w:q.w+1.6,d:q.d+1.6,y0:q.y+q.h,y1:q.y+q.h+.9,key:'steel',color:0xf0f5fa})
 const p=place(q,q.w*.22,0);t.slab({...o,...p,w:3,d:3,y0:q.y+q.h,y1:q.y+q.h+2.6,key:'panel',color:0x8b979b})
}
function forest(tiles,map,soft){
 if(!map.forest)return
 const S=map.site,r=seed(8821),cone=new T.ConeGeometry(1,1,6),n=noise(19),snow=map.index===2,want=soft?160:snow?1150:900
 const stand=map.trees=[]
 let count=0
 for(let i=0;i<want*9&&count<want;i++){
  const x=(r()*2-1)*(S.x-6),z=(r()*2-1)*(S.z-6),h=S.at(x,z),g=S.slope(x,z).m
  if(h<S.sea+3||g>1.05||!map.forest(x,z,h,g)||n(x*.018,z*.018,2)<-.12)continue
  const q=turn({x,z,w:5,d:5},0)
  if(map.keep.some(o=>Math.abs(o.x-x)<o.w+o.d&&S.over(o,x,z,3))||map.lanes.some(o=>Math.abs(o.x-x)<90&&S.over(o,x,z,4))||!S.vacant(x,h,z,3,12))continue
  const t=7+r()*8,w=1.9+r()*1.3,c=[0x3d5240,0x46583a,0x35493c][i%3];count++;stand.push({x,z,y:h+t*1.1,r:w*1.25})
  tiles.add(cube,0x4b3d31,x,h+t*.16,z,.5,t*.34,.5,0,0,0,'leaf')
  tiles.add(cone,c,x,h+t*.42,z,w*1.25,t*.5,w*1.25,0,r()*3,0,'leaf');tiles.add(cone,c,x,h+t*.7,z,w*.92,t*.46,w*.92,0,r()*3,0,'leaf')
  if(snow){tiles.add(cone,0xe9f1f8,x,h+t*.53,z,w*.98,t*.3,w*.98,0,r()*3,0,'leaf');tiles.add(cone,0xf2f7fb,x,h+t*.82,z,w*.6,t*.26,w*.6,0,r()*3,0,'leaf')}
 }
 cone.dispose()
}
function signs(root,map,list){
 for(const q of map.signs){
  const W=Math.max(192,Math.min(640,Math.round(96*q.w/q.h))),{g,map:t}=sheet(W,96)
  g.fillStyle=q.bg||'#1f3a44';g.fillRect(0,0,W,96);g.strokeStyle='#f3efdf66';g.lineWidth=3;g.strokeRect(5,5,W-10,86)
  g.fillStyle='#f7f3e4';g.textAlign='center';g.textBaseline='middle';g.font='bold 62px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';g.fillText(q.text,W/2,51,W-34)
  const node=group(root),o=face(node,gfx.on?metal(0xffffff,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.5,pbr:{nrm:'steel',space:'world',scale:.3,tint:.4}}):flat(0xffffff,{map:t}),q.x+Math.sin(q.yaw)*.12,q.y,q.z+Math.cos(q.yaw)*.12,q.w,q.h);o.rotation.y=q.yaw;o.userData.scenery=true
  list.push({node,x:q.x,y:q.y,z:q.z,r:q.w/2,reach:q.reach||520})
 }
}
export function scenery(scene,world,map,soft=false,images=null){
 const root=group(scene),mats=finishes(world,images,map),cells=[],S=map.site,r=seed(1732+map.index)
 const main=new Tiles(250,2.1/map.fog),near=new Tiles(110,soft?120:230),lamps=[]
 const inner=indoors(mats),town={...mats},houses=gfx.on?map.boxes.filter(q=>q.kind==='house'||q.kind==='vault'):[];for(const k in inner)town[k+'@']=inner[k]
 const within=(x,z,pad=0)=>houses.find(h=>{const X=x-h.x,Z=z-h.z;return Math.abs(X*h.c-Z*h.s)<h.w/2+.6+pad&&Math.abs(Z*h.c+X*h.s)<h.d/2+.6+pad})
 main.within=near.within=within
 ground(root,map,town,cells,soft,within);horizon(root,map,mats);stains(root,map,soft)
 // Roads. Each strip sits a little higher than the last so that crossings
 // resolve the same way from every distance.
 for(const [i,q] of map.roads.entries()){
  if(q.kind==='road')ribbon(main,map,q.points,q.width+6,'walk',.055+i*.004,0xc4c2ba)
 }
 for(const [i,q] of map.roads.entries())ribbon(main,map,q.points,q.width,q.kind==='road'?q.width>=18?'avenue':'road':q.kind,.13+i*.007)
 if(map.index===1){
  // Paved square beneath the transmission tower and in front of the station.
  for(const [x,z,a,b,w] of [[0,0,-58,58,112],[-300,0,-62,62,86]])ribbon(main,map,[{x,z:z+a},{x,z:z+b}],w,'walk',.05,0xcfcabd)
 }
 const rooms=new Map()
 for(const q of map.parts){
  if(q.near&&(q.near.kind==='house'||q.near.kind==='vault')){
   if(!rooms.has(q.near))rooms.set(q.near,new Tiles(1e6,0))
   rooms.get(q.near).slab(q,false)
  }else main.slab(q,q.y0<S.at(q.x,q.z)-.1)
 }
 for(const [n,q] of map.boxes.entries()){
  if(q.drawn||q.kind==='house'||q.kind==='shed'||q.kind==='vault')continue
  if(q.kind==='lab'){cabin(main,q,n);continue}
  if(q.kind==='rock'){
   const g=new T.DodecahedronGeometry(1,1),p=g.attributes.position,k=seed(n*17+3)
   const f=new Map();for(let i=0;i<p.count;i++){const id=[p.getX(i),p.getY(i),p.getZ(i)].map(e=>e.toFixed(2)).join();if(!f.has(id))f.set(id,.84+k()*.32);const e=f.get(id);p.setXYZ(i,p.getX(i)*e,p.getY(i)*e,p.getZ(i)*e)}
   g.computeVertexNormals();main.raise(0);main.add(g,0x858a94,q.x,q.y+q.h*.36,q.z,q.w*.66,q.h*.72,q.d*.66,0,q.yaw,0,'rock',.6,.6)
   main.add(g,0xf0f5fa,q.x,q.y+q.h*.6,q.z,q.w*.54,q.h*.51,q.d*.54,0,q.yaw,0,'soil',.5,.5);g.dispose();continue
  }
  main.raise(q.y)
  if(q.kind==='rubble'||q.kind==='wreckage'){main.raise(0);rubble(main,q,r,q.kind==='wreckage')}
  else if(q.kind==='home'){main.raise(0);home(main,q,n)}
  else if(q.kind==='cargo'){for(let j=0;j<Math.max(1,Math.round(q.h/3));j++)main.slab({...q,y0:q.y+j*2.95-(j?0:.6),y1:q.y+j*2.95+2.9,key:'panel',color:[0x844030,0x626c68,0x37596c,0xb07a35][(j+n)%4]})}
  else{
   main.slab({...q,w:q.w+.3,d:q.d+.3,y0:q.y-9,y1:q.y+.4,key:'cement',color:0x8d8f8a},true)
   tower(main,q,n,r,soft)
   if(map.index===2)main.slab({...q,w:q.w-.6,d:q.d-.6,y0:q.y+q.h,y1:q.y+q.h+.55,key:'steel',color:0xeaf1f7},true)
   if(q.wet){main.slab({...q,w:q.w+.5,d:q.d+.5,y0:q.y,y1:q.y+Math.min(q.h,17),key:'cement',color:0x5c6f5f},true)}
  }
 }
 main.raise(0)
 const tyre=new T.CylinderGeometry(1,1,1,8)
 if(!soft)for(const q of map.props){
  if(q.kind==='truck'){truck(near,q);continue}
  const o=turn({x:q.x,z:q.z,tone:q.tone},q.yaw)
  near.raise(q.y+.12);motor(near,o,tyre);near.raise(0)
 }
 tyre.dispose()
 features(main,near,lamps,map,soft);forest(main,map,soft);scrub(near,map,soft);if(!soft)poles(near,map)
 main.finish(root,town,cells);near.finish(root,town,cells,{small:true})
 const halls=[]
 for(const [q,t] of rooms){
  const list=[],node=group(root);t.finish(node,inner,list)
  // Seen from afar the rooms are one unlit core behind the window frames.
  if(q.kind==='vault'){halls.push({q,node,dim:group(root)});continue} // no windows to see through
  const core=new Tiles(1e6,0),dim=group(root)
  if(!q.open)core.slab({...q,w:q.w-1.1,d:q.d-1.1,y0:q.y+.05,y1:q.y+q.h-.4,key:'steel',color:0x1c242a})
  for(let f=0;f<q.floors;f++)core.slab({...q,w:q.w-.8,d:q.d-.8,y0:q.y+(f+1)*q.fh-.3,y1:q.y+(f+1)*q.fh,key:'cement',color:0x7f807a})
  core.finish(dim,mats,[]);halls.push({q,node,dim})
 }
 signs(root,map,cells)
 const sprite=[],halo=sheet(64,64);{const g=halo.g.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#ffffff');g.addColorStop(.3,'#ffffff88');g.addColorStop(1,'#ffffff00');halo.g.fillStyle=g;halo.g.fillRect(0,0,64,64)}
 for(const [x,y,z,size,color] of lamps){const o=new T.Sprite(new T.SpriteMaterial({map:halo.map,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));o.position.set(x,y,z);o.scale.setScalar(size);root.add(o);sprite.push(o)}
 const sea=S.sea>-1e3?water(root,map,soft):null
 // A veil of haze joins the painted horizon to the fogged ground.
 const veil=gfx.on?group(root):(()=>{
  const {g,map:t}=sheet(4,128),c=new T.Color(map.haze).getStyle().replace('rgb(','').replace(')',''),f=g.createLinearGradient(0,128,0,0)
  for(const [p,a] of [[0,1],[.4,1],[.52,.86],[.68,.42],[.84,.12],[1,0]])f.addColorStop(p,'rgba('+c+','+a+')')
  g.fillStyle=f;g.fillRect(0,0,4,128)
  const o=mesh(root,new T.CylinderGeometry(1800,1800,800,48,1,true),flat(0xffffff,{map:t,transparent:true,opacity:soft?.98:1,depthWrite:false,fog:false,side:T.BackSide}),0,0,0)
  o.renderOrder=-9;o.frustumCulled=false;o.userData.scenery=true;return o
 })()
 const marks=map.raid?map.vaults.map(q=>vaultModel(root,q)):map.zones.map(z=>zoneModel(root,z))
 // One marker per intelligence console, lit while it is ready.
 const posts=map.relays.map(q=>{const o=mesh(root,new T.OctahedronGeometry(.34),flat(0x7dffd0),q.x,q.y+1.9,q.z);o.visible=false;return o})
 const still=gfx.on?silhouettes(cells,halls):null
 if(gfx.on){
  const kinds=new Map();for(const cell of cells)for(const o of cell.node.children)if(o.isMesh&&o.geometry.userData.own&&!o.material.transparent&&!o.userData.floor){const k=o.material;kinds.has(k)?kinds.get(k).push({o,cell}):kinds.set(k,[{o,cell}])}
  for(const [mat,list] of kinds){if(list.length<2)continue;const o=crowd(list,mat);root.add(o);lighten(o.geometry);for(const e of list){e.o.removeFromParent();e.o.geometry.dispose()}}
 }
 if(still){for(const e of [...still.near,...still.far])lighten(e.mesh.geometry);for(const e of [...cells,...halls,...halls.map(h=>({node:h.dim}))])for(const o of e.node.children)if(o.isMesh&&o.geometry.userData.own)lighten(o.geometry)}
 return {root,still,hall:null,dispose(){
  if(still)for(const e of [...still.near,...still.far])e.mesh.geometry.dispose()
  const shared=new Set(Object.values(world.mats)),materials=new Set([...Object.values(mats),...Object.values(inner)])
  root.traverse(o=>{if(!o.isMesh&&!o.isSprite)return;materials.add(o.material);if(o.isMesh&&o.geometry!==card)o.geometry.dispose()})
  root.removeFromParent()
  for(const m of materials)if(!shared.has(m)){if(!m.map?.isRenderTargetTexture)m.map?.dispose();m.dispose()}
 },update(battle,cam,lean=false){
  const p=cam.position,t=battle.time
  for(const q of cells){const d=Math.hypot(q.x-p.x,q.z-p.z)-q.r;q.node.visible=d<(lean&&q.reach<5e3?q.reach*.62:q.reach)}
  let nearest=36
  this.hall=null;const seen=[]
  for(const {q,node,dim} of halls){
   const X=p.x-q.x,Z=p.z-q.z,a=Math.max(0,Math.abs(X*q.c-Z*q.s)-q.w/2),b=Math.max(0,Math.abs(Z*q.c+X*q.s)-q.d/2)
   const d=Math.hypot(a,b);node.visible=d<(soft?26:62)&&p.y<q.top+40;dim.visible=!node.visible
   if(gfx.on&&node.visible&&q.kind!=='vault')seen.push([d,q])
   if(d<nearest&&node.visible){nearest=d;this.hall=q}
  }
  if(gfx.on){
   seen.sort((a,b)=>a[0]-b[0]);const rest=seen.filter(e=>e[1]!==this.hall)
   for(let i=0;i<3;i++){const q=rest[i]?.[1];if(q){G.gDimA.value[i].set(q.x,q.z,q.w/2-.35,q.d/2-.35);G.gDimB.value[i].set(q.c,q.s,q.y-.3,q.open?-1e9:q.y+q.floors*q.fh)}else G.gDimB.value[i].w=-1e9}
  }
  for(const [i,o] of posts.entries()){const q=battle.relays[i],d=o.position.distanceToSquared(p);o.visible=d<70**2&&q.ready<=t;if(o.visible){o.rotation.y=t*2;o.position.y=q.y+1.9+Math.sin(t*3)*.08}}
  for(const [i,mark] of marks.entries())mark(battle.zones[i],t,battle.side,cam,map.raid?battle:battle.hunt)
  for(const [i,o] of sprite.entries())o.material.opacity=lamps[i][4]===0xff5a30?.35+.65*Math.max(0,Math.sin(t*2.6+i)):.85
  const under=!!sea&&p.y<S.sea
  sea?.(t,under)
  world.sky.position.copy(p);world.sky.visible=veil.visible=!under;world.sky.scale.setScalar(2.3);veil.position.set(p.x,p.y-20,p.z)
  return under
 }}
}
