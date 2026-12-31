import {atlas,coating,decode} from './finish.js'
import {FIT,FIT7,gripRig,barrelPoint,cutPose,dualCut,throwAt} from './grip.js'
import {suits,roleOf,TOSS} from './roles.js'
import * as T from '../vendor/three.core.min.js'
import {finish as enamel,average,livery} from './skins.js'
import {trim} from './crown.js'
import {charge,rack as spares} from './charge.js'
import {drape} from './drape.js'
export {T}
// Where the sensor charges ride on the pelvis, and where the drum lies in the left hand.
const CLIP=[-.55,-.28,1.95],HOLD=[.1,-.9,-.35]
export const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,x)=>a+(b-a)*x,ease=x=>(x=clamp(x),x*x*(3-2*x)),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0)
export function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
export function mesh(p,geo,mat,x,y,z,w=1,h=1,d=1){let g=new T.Mesh(geo,mat);p.add(g);g.position.set(x,y,z);g.scale.set(w,h,d);return g}
export function box(p,mat,x,y,z,w,h,d){return mesh(p,cube,mat,x,y,z,w,h,d)}
export function face(p,mat,x,y,z,w,h){return mesh(p,plane,mat,x,y,z,w,h)}
// With a graphics card every surface is physically based (surfaces.js); without one the old
// lamps-and-gloss materials stay. `pbr` picks the finish, `glow` how bright a lamp or flame is.
export const gfx={on:false,make:null}
export const flat=(color,{glow=0,...params}={})=>{
 const m=new T.MeshBasicMaterial({color,...params}),add=params.blending===T.AdditiveBlending
 if(gfx.on&&(glow||add))m.defines={...(glow||add?{G_GLOW:(glow||2.6).toFixed(2)}:{}),...(add?{G_ADD:1}:{})}
 return m
}
export const metal=(color,{pbr=null,...params}={})=>gfx.on?gfx.make(color,params,pbr):new T.MeshPhongMaterial({color,shininess:24,specular:0x242931,...params})
export function sheet(w,h,repeat=false){
 let c=document.createElement('canvas');c.width=w;c.height=h
 let g=c.getContext('2d',{willReadFrequently:true}),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
 return {c,g,map}
}
export function radial(rgba='255,255,255'){
 let {g,map}=sheet(128,128);let gr=g.createRadialGradient(64,64,1,64,64,64)
 for(let [x,a] of [[0,1],[.15,.89],[.43,.47],[.7,.15],[1,0]])gr.addColorStop(x,'rgba('+rgba+','+a+')')
 g.fillStyle=gr;g.fillRect(0,0,128,128);return map
}
import {sample} from './forms.js'
export function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
// One static geometry per finish keeps hangar fixtures and city detail affordable.
export class Batch{
 constructor(){this.bins=new Map()}
 add(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,key='steel',u=1,t=1){
  if(!this.bins.has(key))this.bins.set(key,{p:[],n:[],c:[],uv:[],ind:[],src:[]})
  const {p,n,c,uv,ind}=this.bins.get(key),col=new T.Color(color)
  const m=new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),v(w,h,d))
  const norm=new T.Matrix3().getNormalMatrix(m),i0=p.length/3,a=shape.attributes,vec=v()
  for(let i=0;i<a.position.count;i++){
    vec.fromBufferAttribute(a.position,i).applyMatrix4(m);p.push(vec.x,vec.y,vec.z)
    vec.fromBufferAttribute(a.normal,i).applyNormalMatrix(norm);n.push(vec.x,vec.y,vec.z)
    c.push(col.r,col.g,col.b);uv.push(a.uv.getX(i)*u,a.uv.getY(i)*t)
  }
  for(let i of shape.index.array)ind.push(i0+i)
  if(this.names){let k=this.names.indexOf(color);if(k<0)k=this.names.push(color)-1;const s=this.bins.get(key).src;for(let i=0;i<a.position.count;i++)s.push(k)}
 }
 box(...args){this.add(cube,...args)}
 plane(color,x,y,z,w,h,rx=0,ry=0,rz=0,key='steel',u=1,t=1){this.add(plane,color,x,y,z,w,h,1,rx,ry,rz,key,u,t)}
 finish(root,materials={}){
  for(let [k,b] of this.bins){
    let geo=new T.BufferGeometry()
    for(let [key,a,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(a,size))
    geo.setIndex(b.ind)
    let mat=materials[k]||(k=='light'?flat(0xffffff,{vertexColors:true,glow:4}):metal(0xffffff,{vertexColors:true,pbr:{space:'object',scale:.25,metal:.3}}))
    if(this.names)geo.userData={src:Uint16Array.from(b.src),list:this.names}
    const ob=mesh(root,geo,mat,0,0,0);ob.matrixAutoUpdate=false;ob.userData.bin=k
  }
  this.bins.clear()
 }
}
// Mesh buffers travel as base64 text, a form every host will serve.
// Large files can be sent for ahead of time, so that they are there when a sortie begins.
const early=new Map(),bring=name=>fetch(name+'.b64.txt?v=41').then(r=>r.text())
// A file that changes gets a new name, so no phone puts an old shape under new motions.
const NAME={ordis:'ordis4',kagenui:'kagenui3'}
export function foresee(names){for(const n of names.map(q=>NAME[q]||q))if(!early.has(n)){const p=bring(n);p.catch(()=>early.delete(n));early.set(n,p)}}
export async function binary(name){
 const sent=early.get(name);early.delete(name)
 const text=atob((await (sent?sent.catch(()=>bring(name)):bring(name))).trim()),out=new Uint8Array(text.length)
 for(let i=0;i<out.length;i++)out[i]=text.charCodeAt(i)
 return out.buffer
}
export async function loadModel(only=null,name=null){
 // The metadata and vertex buffer must always come from the same release.
 const read=async id=>{const name=NAME[id]||id;return Promise.all([fetch(name+'.json?v=41').then(r=>r.json()),binary(name)])}
 // IS-07 brings a gun of its own: it rides on the back and is carried under the right forearm.
 const [gear,rig,...packs]=await Promise.all([read('gun7c'),read('rig4'),...suits.map((q,i)=>only===null||only===i||!i?read(only===i&&name||q.id+'c'):null)])
 // The long-range suit may bring its own rack, holsters and hinged parts.
 const caped=packs[2]?.[0].cape!==false
 const [info,bin]=rig,finish=atlas(seed(417)),skins=decode(info,bin),base=new Uint8Array(bin)
 const cannon=decode(...gear),part=Object.fromEntries(gear[0].bones.map((q,i)=>[q.name,i])),pod=info.bones.findIndex(b=>b.name==='pod')
 const capeIndex=info.bones.findIndex(b=>b.name==='vaneR')
 // A machine with a frame of its own (`frame`) brings its joints along: hips, knees, shoulders and elbows stand
 // where its armour wants them. Everything it does not name keeps its place on the bone above.
 const kitOf=(role,[spec,buf],own=null)=>({role,spec,buf,own,lengths:spec.frame?new Map(spec.bones.map(b=>[b.name,b.pivot])):null})
 const stock=packs.map((q,i)=>q&&kitOf(i,q))
 // A skin of the highest rank may bring a whole machine: body, weapons and shield. It is fetched when somebody wears
 // it; until it is there the machine keeps its own shape. The battle never knows: joints for the eye only.
 const kits=new Map(),coming=new Map()
 const fetchKit=id=>{
  if(kits.has(id))return Promise.resolve(kits.get(id))
  if(!coming.has(id))coming.set(id,read(id).then(q=>{const k=kitOf(q[0].role,q,id);kits.set(id,k);return k}).catch(e=>{coming.delete(id);throw e}))
  return coming.get(id)
 }
 // Share the common drives and hands between classes. Store replacement
 // geometry only for rebuilt assemblies. Cache the two LODs once per class.
 // Shadows of anything but the nearest machine are cut from the light mesh.
 const tie=sides=>{for(const side of sides)for(const pair of side)if(pair?.[1]){for(const k of [0,2,3])if(pair[k]){pair[k].userData.low=pair[1];pair[k].userData.mid=pair[3]||pair[0]}if(pair[3])pair[3].userData.whole=true}return sides}
 tie(skins);tie(cannon)
 const blank=(()=>{const g=new T.BufferGeometry(),a=(n,k)=>new T.BufferAttribute(new Float32Array(n*k),k);for(const [n,k] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(n,a(3,k));g.setIndex([0,1,2]);g.userData.no??=0;return [g,g,g,g]})()
 function chassis(kit){
  if(kit.side)return kit.side
  const {role,spec,buf}=kit,own=spec.bones.filter(q=>!q.joint),parts=tie(decode({...spec,bones:own},buf))
  if(kit.own)parts[1]=parts[0] // as with every other skin, a foe wears it in the same paint
  const colors=(spec.loan||spec.palette).map(col=>new T.Color('#'+col))
  const ids=new Map(own.map((q,i)=>[q.name,i]))
  const guns=ids.has('cannon')?ids:null;kit.gear=guns?spec:gear[0]
  const paint_=(side,hostile)=>side.map((pair,i)=>{
   const index=ids.get(info.bones[i].name)
   if(i===pod&&!role)return guns?parts[hostile][ids.get('cannon')]:cannon[hostile][part.cannon]
   if(index!==undefined)return parts[hostile][index]
   if(hostile)return pair
   let paint=null
   return pair.map((g,k)=>{
    const copy=new T.BufferGeometry()
    copy.index=g.index;copy.attributes={...g.attributes}
    if(k>1){copy.attributes.color=paint;return copy}
    const [start,count]=info.bones[i][k?'far':'near'],d=new Float32Array(count*3)
    for(let n=0,j=start*12;n<count;n++,j+=12){
      const id=base[j+9],col=colors[id],a=id===10?1.5:base[j+10]/236
      d[3*n]=a*col.r;d[3*n+1]=a*col.g;d[3*n+2]=a*col.b
    }
    copy.setAttribute('color',new T.BufferAttribute(d,3));if(!k)paint=copy.attributes.color
    return copy
   })
  })
  const side=kit.side=[paint_(skins[0],0)];side[1]=kit.own?side[0]:paint_(skins[1],1)
  tie(side)
  side.has=name=>ids.has(name)
  side.more=(hostile,name)=>parts[hostile][ids.get(name)]||blank
  // The gun on the back and what moves on it: IS-07 has one of its own, a body may bring another.
  side.gun=(hostile,name)=>guns?parts[hostile][ids.get(name)]||blank:cannon[hostile][part[name]]
  return side
 }
 // The same plates in other paint. Places, normals and faces stay shared; only the colours are new.
 const WEAPON=new Set(['rifle','pod','rail','blade','blade2','barrel']),painted=new WeakMap()
 function tint(pair,look,name,label=name){
  let m=painted.get(pair);if(!m)painted.set(pair,m=new Map())
  const each=typeof look.pal==='function',key=look.id+(each?'/'+name:'');if(m.has(key))return m.get(key)
  const pal=each?look.pal(name):look.pal,ink=[],soft=!gfx.on&&look.coat?average(look.coat):null
  for(const k in pal){const c=ink[k]=new T.Color('#'+pal[k]);if(soft&&(WEAPON.has(name)&&!look.some?+k!==10:[0,1,6,7,8,15].includes(+k)))c.multiply(soft)}
  const coat=g=>{const at=g.attributes.color,slot=g.attributes.position.slot,d=Float32Array.from(at.array);if(slot)for(let i=0,j=0;j<d.length;i++,j+=3){const id=slot[2*i],c=ink[id];if(!c)continue;const a=id===10?1.5:slot[2*i+1]/236;d[j]=c.r*a;d[j+1]=c.g*a;d[j+2]=c.b*a}return new T.BufferAttribute(d,3)}
  const near=coat(pair[0]),crown=look.rare_?trim(look,label,pair[0]):null,sets=new Map()
  // Ornaments become part of the plate: its corners first, theirs after.
  const joined=(g,color)=>{
   const at=g.attributes.position,key=g===pair[1]?1:0;if(sets.has(key))return sets.get(key)
   const both=(a,b)=>{const d=new Float32Array(a.length+b.length);d.set(a);d.set(b,a.length);return d}
   const q={position:new T.BufferAttribute(both(at.array,crown.p),3),normal:new T.BufferAttribute(both(g.attributes.normal.array,crown.n),3),uv:new T.BufferAttribute(both(g.attributes.uv.array,crown.uv),2),color:new T.BufferAttribute(both(color.array,crown.c),3)};sets.set(key,q);return q}
  const out=pair.map((g,i)=>{
   const o=new T.BufferGeometry();if(!g.boundingSphere)g.computeBoundingSphere()
   const paint=i===1?coat(g):near
   if(crown){
    o.attributes=joined(g,paint);const n=g.attributes.position.count,ix=g.index.array,all=n+crown.p.length/3,d=new (all<65536?Uint16Array:Uint32Array)(ix.length+crown.i.length);d.set(ix);for(let e=0;e<crown.i.length;e++)d[ix.length+e]=crown.i[e]+n
    o.setIndex(new T.BufferAttribute(d,1));o.computeBoundingSphere();o.userData={...g.userData};delete o.userData.shell;delete o.userData.no;return o
   }
   o.index=g.index;o.attributes={...g.attributes,color:paint};o.boundingSphere=g.boundingSphere;o.userData={...g.userData,form:g};delete o.userData.shell;delete o.userData.no;return o})
  if(crown)for(const o of out)if(o){if(o.userData.low)o.userData.low=out[1];if(o.userData.mid)o.userData.mid=out[3]||out[0]}
  m.set(key,out);return out
 }

 const glow=radial()
 const shadow=flat(0x000813,{map:glow,transparent:true,opacity:.88,depthWrite:false})
 // Kneeling, measured on each machine's own armour: a = height of the rear ankle with the toes on
 // the ground, k = height of the knee joint with the plate on the ground, p = heel lift, z = hips back,
 // d = knee behind the hip, f = how far the other foot steps out.
 const KNEEL=[{a:3.17,k:1.12,p:.9,z:1.2,d:.4,f:5.3},{a:2.72,k:1.85,p:.9,z:1.2,d:.4},{a:2.38,k:1.895,p:.9,z:1.2,d:.4},{a:2.58,k:1.615,p:.9,z:1.2,d:.4}]
 const TAKEN=.42,ahead=v(0,0,-1) // when the hand has the bar
 const REST=[0,0,0,0,0,0,0,0],SCAN=[[0,0],[2.2,0],[2.5,-1],[3.3,-1],[3.8,.9],[4.7,.9],[5.2,0],[8,0]]
 function assemble(parent,hostile=false,parked=false){
  const root=group(parent),j={},plumes=[],mat=coating(finish,hostile)
  let level=0,role=0,kit=stock[0],side=chassis(kit)[+hostile],out=null,secondary,folded,twinBlade=null,lens=null
  info.bones.forEach((b,i)=>{const o=mesh(j[b.parent]||root,side[i][0],mat,0,0,0);o.userData.origin=v();j[b.name]=o})
  let femur=0,tibia=0,legReach=0,hipX=0,hipUp=0,arms=null
  function joints(){
   const own=kit.lengths,at=Object.fromEntries(info.bones.map(b=>[b.name,b.pivot]))
   for(const b of info.bones){
    const o=j[b.name],q=own?.get(b.name),up_=b.parent&&j[b.parent].userData.origin
    if(q)o.userData.origin.set(...q);else{o.userData.origin.set(...b.pivot);if(b.parent)o.userData.origin.sub(delta.set(...at[b.parent])).add(up_)}
    o.position.copy(o.userData.origin);if(b.parent)o.position.sub(up_)
   }
   femur=j.calfR.position.length();tibia=j.footR.position.length();legReach=femur+tibia;hipX=j.thighR.position.x;hipUp=j.thighR.position.y
   arms?.kit(kit.own?kit.spec:null,kit.gear);arms?.measure()
  }
  const delta=v();joints();arms=gripRig(j,info,gear[0])
  // The knee of 07 is a joint of its own between thigh and shin: it turns half as far as the shin.
  const caps=['R','L'].map(k=>{const o=mesh(j['thigh'+k],chassis(stock[0]).more(+hostile,'knee'+k)[0],mat,0,0,0);o.position.copy(j['calf'+k].position);return o})
  // What this one wears: a look for the machine and one for its weapons, and a finish for each.
  let plate=null,arsenal=null;const coats=[mat],lacquer=[null,null]
  // A body that came with its skin is painted already, and so are the weapons made for it.
  const worn=(pair,name,label)=>{const q=pair&&!kit.own&&(WEAPON.has(name)?arsenal:plate);return q&&!q.body?tint(pair,q,name,label):pair}
  const line=()=>chassis(kit)[+hostile].map((pair,i)=>worn(pair,info.bones[i].name,i===pod&&role===0?'cannon':undefined)),more=name=>worn(chassis(kit).more(+hostile,name),name)
  function lacquered(i,look){
   if(!look||look.body&&!kit.own)return null
   if(!gfx.on||!mat.defines?.G_SUIT)return mat
   let m=lacquer[i];const c=enamel(look,!!i&&!look.some),way=look.rare_?.way
   if(!m){m=lacquer[i]=mat.clone();m.color=mat.color;m.defines={...mat.defines,G_SKIN:1,G_CHIP:'mod(gCoatP.w,2.)'};m.userData={coat:c};m.transparent=mat.transparent;m.depthWrite=mat.depthWrite;m.opacity=mat.opacity;coats.push(m)}
   if(m.defines.G_RARE!==way||!m.defines.G_SOFT!==!look.body){m.defines={...m.defines,...livery(look)};if(!way)delete m.defines.G_RARE;if(look.body)m.defines.G_SOFT=1;else delete m.defines.G_SOFT;m.needsUpdate=true}
   m.userData.coat.map.value=c.map.value;for(const k of ['look','rareA','rareB'])m.userData.coat[k].value.copy(c[k].value)
   m.emissive=i&&!role&&!hostile&&(kit.own||!look.eye)?lamp:look.eye&&!hostile?new T.Color(look.eye):mat.emissive
   return m
  }
  function finishes(){
   const body=lacquered(0,plate)||mat,guns=lacquered(1,kit.own?plate:arsenal)
   info.bones.forEach(b=>{j[b.name].material=WEAPON.has(b.name)?guns||(role?mat:b.name==='pod'?iron:tool):body});for(const o of flags)o.material=body
   for(const [o] of Object.values(gun))o.material=guns||iron
   for(const o of caps)o.material=body
   for(const o of [secondary,folded,twinBlade])if(o)o.material=guns||mat
   for(const [k,o] of Object.entries(extra))o.material=k==='screen'||k.startsWith('drape')?body:guns||mat
   for(const [o] of kept)o.material=guns||mat
   if(lens)lens.material=body
  }
  const extra={},hinged=[],kept=[],flags=[],lamp=new T.Color('#'+(kit.spec.lamp||kit.spec.glow));if(!hostile)mat.emissive.set('#'+kit.spec.glow)
  // Sights the rifle comes off the rack, and pistols leave the thighs.
  let draw=0,packed=1,clock=null
  const into=new T.Matrix4(),handP=v(),handQ=new T.Quaternion(),handS=v(),limbDir=v()
  const trigger=j.rail.position.clone(),gripOffset=v(),clothAnchor=j.vaneR.position.clone(),finHome=j.vaneL.position.clone()
  const pin=v(1,1.31,-.24)
  // The cannon of IS-07: the body is the third weapon slot, the rest moves on it. `rest` is the same gun on the back.
  j.pod.geometry=side[pod][0]
  // Oiled steel, not paint: far fewer bright chips. It darkens and flashes with the rest of the machine.
  const iron=mat.clone();iron.color=mat.color;iron.emissive=hostile?mat.emissive:lamp;if(mat.defines?.G_SUIT)iron.defines={...mat.defines,G_CHIP:'.2'};j.pod.material=iron
  // The visor of IS-07 glows in a colour of its own; the sights and the blade in its hands keep theirs.
  const tool=hostile?mat:mat.clone();if(!hostile){tool.color=mat.color;tool.emissive=lamp;tool.userData={...mat.userData}}
  for(const n of ['rifle','rail','blade'])j[n].material=tool
  const gun={},own7=k=>worn(chassis(kit).gun(+hostile,k),'pod',k)[level]
  for(const [id,name,par] of [['slide','slide',j.pod],['bar','grip',j.pod],['rest','cannon',j.thorax],['mount','mount',j.thorax],['link','link',j.thorax]])gun[id]=[mesh(par,cannon[+hostile][part[name]][0],iron,0,0,0),name]
  gun.restSlide=[mesh(gun.rest[0],own7('slide'),iron,0,0,0),'slide'];gun.restBar=[mesh(gun.rest[0],own7('grip'),iron,0,0,0),'grip']
  let haul=0,haulAt=null,hip=null,hand=null;const casting={p:[0,0,0],r:[0,0,0]}
  let cloth,rest,clothTime
  function stream(time,power,drift){
   // Never write into the mesh shared by the other combatants. The weave
   // and its stitched emblem receive the same delayed travelling wave.
   if(!caped||hostile||parked)return
   if(!cloth){
    // Keep the player's insignia even on the light rig. Distant suits
    // still use their shared low-detail geometry.
    const original=side[capeIndex][0]
    rest=original.attributes.position.array
    cloth=original.clone()
    cloth.attributes.position.setUsage(T.DynamicDrawUsage)
    cloth.computeBoundingSphere();cloth.boundingSphere.radius+=2.6
   }
   j.vaneR.geometry=cloth
   const frame=Math.floor(time*(level?16:35))
   if(clothTime===frame)return
   clothTime=frame
   const dst=cloth.attributes.position.array
   for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],k=clamp((1.3-y)*.101),w=k*k
    const a=time*5.1-k*9.2+x*.743
    dst[i]=x+w*(.194*Math.cos(a*.83)-drift*1.29)
    dst[i+1]=y+w*(power*.47+.116*Math.sin(a+.7))
    dst[i+2]=rest[i+2]+w*((.29+power*.43)*Math.sin(a)+.14*Math.cos(2.21*a))
   }
   cloth.attributes.position.needsUpdate=true
  }
  const kitNow=()=>plate?.body&&plate.role===role&&kits.get(plate.body)||stock[role]
  function equip(next){
   next=roleOf(next)
   if(next===role)return
   role=next;kit=kitNow();refit()
  }
  // Everything that depends on which body this is.
  function refit(){
   const own=kit.spec,rack=role===2?own.rack:null,kin=role===1?own:{};chassis(kit)
   side=line();joints();seats()
   info.bones.forEach((b,i)=>{j[b.name].geometry=side[i][level]})
   clothAnchor.copy(j.vaneR.position);finHome.copy(j.vaneL.position);for(const [i,o] of caps.entries()){o.visible=chassis(kit).has('kneeR');o.position.copy(j[i?'calfL':'calfR'].position)}
   j.rail.position.copy(trigger)
   for(const [o] of Object.values(gun))o.visible=role===0
   if(role===2&&!secondary){
    secondary=mesh(j.handL,j.rifle.geometry,mat,.115,.037,-.579)
    folded=mesh(j.thorax,j.rail.geometry,mat,-2.166,5.29,4.41)
    folded.rotation.set(-1.394,0,.176,'YXZ')
    folded.scale.set(.94,.94,.57)
    if(rack){
     folded.scale.setScalar(1)
     const put=(id,name,parent)=>{const o=extra[id]=mesh(parent,more(name)[level],mat,0,0,0);hinged.push([o,name]);return o}
     put('screen','screen',j.thorax)
     put('barrel','barrel',j.rail)
     put('tucked','barrel',folded).rotation.y=-Math.PI
     for(const key of Object.keys(rack.holsters))extra['holster'+key]=mesh(j['thigh'+key],j.rifle.geometry,mat,0,0,0)
     extra.folded=folded
     // The sensor charges: spares on the back of the hip, one for the hand.
     hip=spares(j.pelvis,...CLIP)
     hand=charge(j.handL,...HOLD);hand.rotation.set(0,0,Math.PI/2);hand.set(false,hostile,true);hand.visible=false
    }
    extra.secondary=secondary
   }
   if(rack&&extra.barrel){
    folded.position.fromArray(rack.p);folded.quaternion.fromArray(rack.q)
    extra.screen.position.fromArray(rack.screen);extra.barrel.position.fromArray(rack.hinge);extra.tucked.position.fromArray(rack.hinge)
    for(const [key,q] of Object.entries(rack.holsters)){const o=extra['holster'+key];o.position.fromArray(q.p);o.quaternion.fromArray(q.q);o.userData.rest=[v(...q.p),o.quaternion.clone()]}
    hip.position.set(...own.clip||CLIP)
   }
   if(role===1&&kin.dual&&!twinBlade)twinBlade=j.blade2=mesh(j.handL,more(chassis(kit).has('blade2')?'blade2':'blade')[level],mat,.115,.037,-.579)
   if(role===1&&kin.stow)for(const [i,[name,q]] of Object.entries(kin.stow).entries()){
    if(!kept[i]){kept.push([mesh(j[q.bone],j[name].geometry,mat,0,0,0),q.slot,name]);extra['kept_'+name]=kept[i][0]}
    kept[i][0].position.fromArray(q.p);kept[i][0].quaternion.fromArray(q.q)
   }
   const eye1=role===1&&chassis(kit).has('eye1')
   if(eye1&&!lens)lens=mesh(j.head,more('eye1')[level],mat,0,0,0)
   if(lens)lens.visible=eye1
   if(twinBlade)twinBlade.visible=role===1
   if(secondary){
    secondary.visible=folded.visible=false
    for(const o of Object.values(extra))o.visible=role===2&&o!==secondary&&o!==folded
   }
   for(const [o] of kept)o.visible=role===1
   // Only the long-range machine carries sensor charges: they do not stay behind on the next one.
   if(hip){hip.visible=role===2;hand.visible=false}
   for(const o of flags)o.visible=false
   for(const q of own.drapes||[]){
    let o=flags.find(e=>e.userData.kit===kit&&e.userData.name===q.name)
    if(!o){o=mesh(j[q.on],more(q.name)[level],mat,...q.at);Object.assign(o.userData,{kit,name:q.name,drape:drape(q,more(q.name))});flags.push(o);extra['drape_'+kit.own+q.name]=o}
    o.visible=true
   }
   // Wings: a pack on the back and three blades a side that turn on its shoulders.
   if(own.wings)for(const name of ['pack','wr1','wr2','wr3','wl1','wl2','wl3']){
    let o=flags.find(e=>e.userData.kit===kit&&e.userData.name===name)
    if(!o){o=mesh(j.thorax,more(name)[level],mat,0,0,0);Object.assign(o.userData,{kit,name,blade:name==='pack'?null:[name[1]==='r'?1:-1,+name[2]-1]});flags.push(o);extra['drape_'+kit.own+name]=o}
    o.visible=true
   }
   if(gun.mount){gun.mount[0].position.set(...kit.gear.mountAt||[0,0,0]);for(const o of [gun.slide[0],gun.restSlide[0]])o.position.set(...kit.gear.seat||[0,0,0])}
   refresh();finishes()
   if(!hostile){mat.emissive.set('#'+(own.glow||'ff220a'));lamp.set('#'+(own.lamp||own.glow||'ff220a'))}
  }
  function detail(low){
   // Every plate comes in four versions: 0 the full mesh, 2 the same without waste, 3 for the middle
   // distance, 1 (or `true`) the light one.
   const next=low===true?1:low||0
   if(level===next)return
   level=next;refresh()
  }
  // Another look: other colours on the same plates. Nothing else about the machine changes.
  function wear(body,guns){
   if(body===plate&&guns===arsenal)return
   plate=body||null;arsenal=guns||null
   const id=plate?.body
   if(id&&plate.role===role&&!kits.has(id))fetchKit(id).then(()=>{if(plate?.body===id&&kitNow()!==kit){kit=kitNow();refit();out.changed?.()}}).catch(()=>{})
   if(kitNow()!==kit){kit=kitNow();refit();out?.changed?.();return}
   side=line();refresh();finishes()
  }
  function refresh(){
   info.bones.forEach((b,i)=>{j[b.name].geometry=side[i][level]})
   if(chassis(kit).has('kneeR'))for(const [i,o] of caps.entries())o.geometry=more(i?'kneeL':'kneeR')[level]
   if(twinBlade&&role===1)twinBlade.geometry=more(chassis(kit).has('blade2')?'blade2':'blade')[level]
   if(lens?.visible)lens.geometry=more('eye1')[level]
   for(const o of flags)if(o.visible){o.geometry=more(o.userData.name)[level];o.userData.drape?.reset()}
   if(role===1)for(const [o,,name] of kept)o.geometry=name==='blade2'?twinBlade.geometry:j[name].geometry
   if(secondary&&role===2)dress()
   for(const [o,name] of Object.values(gun))o.geometry=own7(name)
  }
  function dress(){
   secondary.geometry=j.rifle.geometry;folded.geometry=j.rail.geometry
   for(const [o,name] of hinged)o.geometry=more(name)[level]
   for(const key of ['R','L'])if(extra['holster'+key])extra['holster'+key].geometry=j.rifle.geometry
  }
  // A pistol travels between the closed hand and its clamp on the thigh.
  function holster(key,k,gun){
   const o=extra['holster'+key],[p,q]=o.userData.rest
   o.visible=k>0
   if(k<=0)return
   if(k>=1){o.position.copy(p);o.quaternion.copy(q);return}
   gun.updateWorldMatrix(true,false);o.parent.updateWorldMatrix(true,false)
   into.copy(o.parent.matrixWorld).invert().multiply(gun.matrixWorld).decompose(handP,handQ,handS)
   const e=k*k*(3-2*k)
   o.position.lerpVectors(handP,p,e);o.position.x+=(key==='R'?1:-1)*1.1*e*(1-e);o.quaternion.copy(handQ).slerp(q,e)
  }
  const shade=face(parent,shadow,0,.08,0,17,12);shade.rotation.x=-Math.PI/2
  const jetGeo=new T.CylinderGeometry(.063,1,1,12,1,true).translate(0,.5,0)
  if(!parked&&!hostile)for(let s of [-1,1]){
    const key=s<0?'L':'R'
    for(let type=0;type<3;type++){
      // The shaft of each plume follows an actual nozzle. Throat, core, outer envelope.
      let jet=type===0?group(j['nozzle'+key],0,0,.821):type===1?group(j.thorax,1.05*s,.762,1.963):group(j['calf'+key],0,-3.879,1.065)
      const width=[.375,.31,.271][type]
      for(let k of [0,1])mesh(jet,jetGeo,flat(k?0xbaffff:0x2193ff,{transparent:true,opacity:k?.89:.49,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),0,0,0,width*(k?.61:1),k?.574:1,width*(k?.61:1))
      const rim=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x36cfff,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
      rim.scale.setScalar(width*5.2);jet.add(rim)
      jet.visible=false;plumes.push({jet,s,type,key,rim})
    }
  }
  function seats(){const own=kit.spec.jets;for(const {jet,s,type} of plumes)own?jet.position.set(own[type][0]*s,own[type][1],own[type][2]):type===0?jet.position.set(0,0,role?.821:.70):type===1?jet.position.set(1.05*s,.762,1.963):jet.position.set(0,role?-3.879:-4.05,role?1.065:.86)}
  seats()
  const hit=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  if(!parked)root.add(hit)
  const ankle=new T.Quaternion(),footQ=new T.Quaternion(),angles=new T.Euler(),down=v(0,1,0),axis=v()
  const hipInverse=new T.Quaternion(),leg=v()
  // Where the last picture had the ankles, left and right: place, pitch, yaw and roll, seen from the machine.
  const soles=[[0,1.04,0,0,0,0],[0,1.04,0,0,0,0]]
  const feet=[]
  if(!parked&&!hostile)for(let sign of [-1,1]){
    let o=face(root,shadow,0,.112,0,3.66,4.71)
    o.rotation.x=-Math.PI/2;feet.push(o)
  }
  // How far the wings are open, 0 to 1: they follow what the machine does, quick to open and slow to close.
  // The blades turn on one axle, the first leading, and the open fan is swept back.
  let fan=0,fanAt=null;const blade=new T.Quaternion(),turnX=new T.Quaternion(),turnZ=new T.Quaternion(),X=v(1,0,0),Yup=v(0,1,0),Z=v(0,0,1),DEG=Math.PI/180
  function spread(W,to,now,{time,push,flight,slide,bend,ram,kneel,lift}){
   const gap=fanAt===null?9:time-fanAt,h=clamp(gap,0,.1);fanAt=time;if(gap<0||gap>.6)now=true // another scene
   if(now||parked)fan=parked&&!now?0:to;else fan+=clamp(to-fan,-h/.55,h/(lift>0?.11:.20))
   for(const o of flags)if(o.visible&&o.userData.blade){
    const [side,i]=o.userData.blade,k=ease(clamp(fan*1.3-.15*i)),live=.012*Math.sin(time*1.3+i*.9)*(1-k)+(push*.030*Math.sin(time*31+i*2.1+side)+flight*.035*Math.sin(time*2.3+i*.8))*k
    const a=(W.fold[i]+(W.open[i]-W.fold[i])*k+[14,15,17][i]*kneel+[36,48,62][i]*lift)*DEG+live+side*slide*.16*k-.10*bend-.10*ram*k
    o.position.set(side*W.at[0],W.at[1],W.at[2]+W.step*i)
    blade.setFromAxisAngle(Yup,-side*(W.yaw[0]+(W.yaw[1]-W.yaw[0])*k)*DEG).multiply(turnX.setFromAxisAngle(X,-(W.tilt[0]+(W.tilt[1]-W.tilt[0])*k)*DEG)).multiply(turnZ.setFromAxisAngle(Z,side*a))
    o.quaternion.copy(blade)
   }
  }
  function pose({cycle=0,walk=0,open=0,run=0,stride=1,strafe=0,air=0,jet=false,aim=0,attack=0,weapon=0,guard=0,recoil=0,look=0,pitch=0,crouch=0,time=0,drive:a=null,cloaked=false,leftShot=false,snipe,stance,form=null,joined=false,probe=false,carry=null,headcam=false,tread=null,toss=0,charges=3,wings=null}={}){
    const own=kit.spec,rack=own.rack,kin=own,FT=arms.fit(role),plain=role===0||role===3,stored=role===2&&!!rack,fit=role===1&&!!kin.fit,waist=role===0&&kit.gear.hold==='hip'
    let heavy=stored&&weapon===2,drawn=0,put=1,hauled=0
    if(role===0){
     // Half a second to bring the gun round from the back, a little less to put it away.
     const h=haulAt===null?0:clamp(time-haulAt,0,.1)
     if(carry!==null)hauled=carry
     else if(probe)hauled=+(weapon===1)
     else{
      haulAt=time
      if(weapon===3&&attack>0)haul=0
      haul=clamp(haul+(weapon===1?h/.52:-h/.4))
      if(weapon!==1&&haul>.42)weapon=1
      hauled=haul
     }
    }
    const cannoneer=role===0&&weapon===1,ram=cannoneer?recoil:0
    if(stored&&probe){drawn=heavy?1:0;put=weapon===0?0:1}
    else if(stored){
     // A caller that simulates the draw passes stance. Otherwise keep time here.
     const h=clock===null?0:clamp(time-clock,0,.1)
     clock=time
     if(!heavy)draw=Math.max(0,draw-h/.3)
     else draw=stance??clamp(draw+((snipe??(aim>.5&&!jet&&air<.3))?packed<1?0:h/.62:-h/.78))
     // The rifle goes back on its rack before the pistols come out.
     if(weapon===0&&draw>.28){weapon=2;heavy=true}
     drawn=heavy?draw:0
     put=packed=clamp(packed+(weapon===0?-h:h)/.26)
    }
    if(heavy)aim=ease(clamp((drawn-.5)/.5))
    if(cannoneer)aim*=ease(clamp((hauled-.6)/.4))
    // Bracing against the way, or striding sideways past its own knee, the machine holds the gun up.
    else if(!heavy&&!headcam)aim=Math.max(aim,.95*Math.min(1,Math.max(a?.retro||0,a?.squat||0)),tread?.85*tread.w*ease(-1.25*tread.hip):0)
    const dual=fit&&kin.dual?twinBlade:null,kata=form&&weapon===3&&attack>0&&attack<1?sample(form,attack*form.dur,joined):null,calm=kata?1-.8*kata.w:1,cut=(dual?dualCut:cutPose)(weapon===3&&!kata?attack:0)
    const [kTurn,kHip,kLean,kRoll,kSink,kX,kZ,kSpin]=kata?kata.B:REST,step6=kata?kata.F:REST,cs=Math.cos(kSpin),sn=Math.sin(kSpin),twin=role===2&&weapon===0
    const phase=cycle*TAU,wave=Math.sin(phase),bounce=Math.cos(phase*2),swing_=Math.cos(phase)*clamp(a?.gaitF??stride,-1,1)
    const push=a?.power??run,burn=Math.max(a?.thrust??+jet,step6[6]),flight=a?.hover??air
    const fore=a?.fore??stride,side=a?.side??strafe,turn=a?.turn||0
    const surge=push*fore*calm,slide=push*side*calm,brake=a?.brake||0,bank=a?.bank||0
    const stopF=brake*(a?.brakeF||0),stopX=brake*(a?.brakeX||0)
    const coast=(a?.glide||0)*(1-push),lift=Math.max(flight,push*.89,coast*.81)
    // Reverse thrust after a boost, and how the body answers to being pushed.
    const retro=(a?.retro||0)*(kata?1-kata.w:1)*(headcam?.22:1),rF=retro*(a?.brakeF||0),rX=retro*(a?.brakeX||0),loose=headcam?0:1-Math.max(push,retro),af=(a?.af||0)*loose,ax=(a?.ax||0)*loose
    // The planner's feet count while the machine stands on them; cuts and kneeling bring their own steps.
    const led=tread?tread.w*(1-clamp(crouch*6))*(kata?1-kata.w:1):0,turned=led*(tread?.hip||0)
    // The legs reach for the ground just before it comes.
    const down_=tread&&!kata?(tread.reach||0)*(1-led)*(1-push):0
    const bend=a?.bend||0,twist=a?.twist||0,roll=a?.roll||0,brace=a?.brace||0
    const unload=clamp(a?.leg||0,-1,1),shoulderHit=clamp(a?.shoulder||0,-1,1)
    const compress=clamp(a?.sink||0,-.16,1.48),shock=Math.abs(bend)+Math.abs(roll)
    const gait=walk*(1-lift)*(1-crouch)*(1-(1-calm)*.9),idle=1-Math.max(gait,lift,crouch)
    // Down on one knee: the left foot steps out, the right one steps back, then the hips come down between them.
    const K=own.kneel||KNEEL[role]||KNEEL[0],hipY=K.k+femur-.06-hipUp,kneel=ease((crouch-.1)/.9),stepL=ease(crouch/.5),stepR=ease((crouch-.2)/.6),heel=K.p*stepR
    const rest={y:1.04*Math.cos(heel)+(K.a-1.04*Math.cos(K.p))/Math.sin(K.p)*Math.sin(heel),z:K.z+K.d+Math.sqrt(tibia**2-(K.a-K.k)**2)}
    const breath=Math.sin(time*1.85)*idle
    const dip=.337+.005*breath+(cannoneer?.34*aim*(1-crouch)+.22*ram:0)+gait*(.393+.137*bounce)+flight*.48+push*.894+kneel*(9.873-hipY)+compress+guard*.26+brake*.309+retro*1.35+(headcam?.3:1.15)*(a?.squat||0)
    const shiftX=-wave*gait*.31+slide*.751-.379*stopX-.883*roll-bank*.41-.71*unload-.5*rX-.16*ax
    const turn7=waist&&cannoneer?ease(clamp((hauled-.35)/.5)):0,shiftZ=.039-gait*.024-.61*surge+.431*stopF+.8*bend+K.z*kneel+.75*rF+.17*af
    const yaw=-.105*swing_*gait+.017*idle+.138*slide+twist*.22-.116*surge
    const hipRoll=-slide*(plain?.118+.347*(1-FT.ws):.118)+.107*stopX+roll*.24-.042*wave*gait+.092*bank-.156*unload
    const cast=stored&&toss>0?throwAt(toss,casting):null,give=headcam?.45:1
    j.pelvis.position.set(shiftX-.388*cut.turn,j.pelvis.userData.origin.y-dip-.53*cut.weight-(cast?cast.dip*give:0),
                         shiftZ+.32*cut.draw-.92*cut.follow-.412*cut.drive)
    j.pelvis.position.x+=kX*cs+kZ*sn;j.pelvis.position.z+=-kX*sn+kZ*cs;j.pelvis.position.y-=kSink
    j.pelvis.rotation.set(-.084*surge+.064*stopF+.17*bend+.35*kLean+.13*rF-.03*af,yaw+.318*cut.turn+kHip+kSpin+turned-turn7*(.17+.08*aim),hipRoll+.35*kRoll+.09*rX,'YXZ')
    const pitchBody=.047+(cannoneer?.13*ram:0)-.094*aim-.394*surge-.102*push-.114*gait+.277*stopF+(role===2&&weapon===2?.174:.071)*recoil+.78*bend-.143*compress-.069*guard+.002*breath+.128*cut.draw-.293*cut.follow-.124*cut.drive+.47*rF-.115*af-.018*Math.cos(phase*2-.9)*gait
    const rollBody=-.347*slide*(plain?FT.ws:1)+.227*stopX+.232*bank+.786*roll-.068*gait*strafe+.052*wave*gait-.225*cut.turn+.208*unload+.31*rX+.10*ax
    const yawBody=.165*gait*swing_+cut.turn+.779*twist+.194*turn-.037*idle+.216*slide+.142*guard
      -(weapon===3||twin?0:waist&&cannoneer?turn7*(.06+.04*aim+.05*ram):cannoneer?.10+.14*aim+.10*ram:((heavy?.85:.457+(plain?FT.ty:0))*aim)*(1-guard*.88))
    j.thorax.rotation.set(pitchBody+.65*kLean+(cast?cast.lean*give:0),yawBody+kTurn-turned+(cast?cast.twist*give:0),rollBody+.65*kRoll,'YXZ')
    j.canopy.rotation.x=(own.hatch??1.77)*open
    j.head.rotation.set(-.09*idle+pitch*.598-.785*pitchBody-.395*bend+.026*Math.sin(phase*2)*gait-.72*kLean,look-.62*kTurn-.55*kHip+.243*turn+turn7*(.18+.08*aim)-yawBody*(heavy?.754+.2*aim:waist&&cannoneer?.95:.754)-.34*twist-.139*slide+.009*idle*Math.sin(time*.82),-.601*rollBody-.222*roll+.001*breath,'YXZ')
    j.blade.visible=weapon===3;j.rifle.visible=weapon===0;j.pod.visible=weapon===1;j.rail.visible=weapon===2
    // First where both feet belong, then how low the hips have to hang for the legs to get there.
    for(let sign of [-1,1]){
      const index=sign<0?0:1
      const step=(cycle+(sign>0?.5:0))%1
      const swing=step<.5?0:Math.sin((step-.5)*TAU)
      const reach=(step<.5?step*4-1:Math.cos((step-.5)*TAU))*2.08*gait
      const lat=a?.gaitX??strafe,travel=a?.gaitF??stride
      // Plant in the chassis frame first. Compensate every hip displacement and bank
      // before solving the exact two-link chain, retaining a level sole at contact.
      // Standing ankle span is 39% of the head-to-sole height. Narrow it
      // continuously as weight moves into the stride or the landing squat.
      const stance=1.426+(cannoneer?.42*(1-gait)*(1-lift):0)+1.895*idle+.073*guard+lift*.419-.517*Math.abs(unload)
      const lead=(sign>0?-1:1)
      const first=a?.lead===sign
      const x=sign*Math.max(1.057,stance-sign*reach*lat*.519)-.945*slide+.468*stopX+rX*(first?2.9:1.7)
      const z=-.248*sign*idle+reach*travel+push*(1.36*fore+1.546*lead)+flight*(1.131*lead+.652)+coast*.677*(1-retro)-stopF*1.18-rF*(first?4.1:1.7)+(sign>0?stepR*rest.z:stepL*(K.z-(K.f||4.33)))
      const y=1.04+1.217*swing*gait+lift*(sign>0?.791:1.31)+flight*(sign>0?1.26:.47)+.72*push*(1-flight)*(1-retro)+retro*(first?-.25:.35)+(sign>0?rest.y-1.04+1.1*Math.sin(Math.PI*stepR):.9*Math.sin(Math.PI*stepL))
      const o=sign>0?0:3,fx=x+step6[o],fz=z+step6[o+1]
      let X=fx*cs+fz*sn,Zz=-fx*sn+fz*cs,Y=y+step6[o+2]
      let tip=(sign>0?-heel:0)-.237*swing*gait-.523*lift*(1-retro)-.119*surge-.191*flight+.31*rF,toe=kSpin-sign*(.118+.276*idle-.06*gait)-.161*slide,tilt=sign*.129*lift+.2*rX
      if(down_>0){X=mix(X,sign*2.5,down_);Y=mix(Y,1.1,down_);Zz=mix(Zz,-.3*sign-.5,down_);tip=mix(tip,.05,down_);toe=mix(toe,-sign*.2,down_);tilt=mix(tilt,0,down_)}
      if(led>0){const q=tread.feet[index].local;X=mix(X,q[0],led);Y=mix(Y,q[1],led);Zz=mix(Zz,q[2],led);tip=mix(tip,q[3],led);toe=mix(toe,q[4],led);tilt=mix(tilt,q[5],led)}
      {const q=soles[index];q[0]=X;q[1]=Y;q[2]=Zz;q[3]=tip;q[4]=toe;q[5]=tilt}
    }
    const firm=headcam?0:Math.max(led,retro)
    if(firm>0){
     let low=0
     for(const i of [0,1]){
      const q=soles[i];leg.set(i?hipX:-hipX,hipUp,0).applyQuaternion(j.pelvis.quaternion).add(j.pelvis.position)
      const dx=q[0]-leg.x,dz=q[2]-leg.z,need=leg.y-q[1]-Math.sqrt(Math.max(9,(legReach-.05)**2-dx*dx-dz*dz));low=Math.max(low,.5*(need+Math.sqrt(need*need+.02)))
     }
     j.pelvis.position.y-=Math.min(2.6,low)*firm
    }
    hipInverse.copy(j.pelvis.quaternion).invert()
    for(let sign of [-1,1]){
      const key=sign<0?'L':'R',index=sign<0?0:1
      const upper=j['thigh'+key],lower=j['calf'+key],foot=j['foot'+key]
      const [X,Y,Zz,tip,toe,tilt]=soles[index]
      leg.set(X,Y,Zz).sub(j.pelvis.position).applyQuaternion(hipInverse).sub(upper.position)
      const d=clamp(leg.length(),2,legReach-.000001)
      const hipFlex=Math.acos(clamp((d*d+femur*femur-tibia*tibia)/(2*d*femur),-1,1))
      const knee=-Math.acos(clamp((d*d-femur*femur-tibia*tibia)/(2*femur*tibia),-1,1))
      // Rotate the knee plane towards the planted toe, then solve in that
      // frame. The inverse on the ankle holds the tread flat on the ground.
      const turnout=mix(-sign*(.31*idle+.065*(1-lift)),clamp((toe-turned-yaw)*.8,-.7,.7),led)
      leg.applyAxisAngle(up,-turnout)
      const lateral=Math.atan2(leg.x,-leg.y),sagittal=Math.atan2(-leg.z,Math.hypot(leg.x,leg.y))
      const hip=hipFlex+sagittal
      upper.rotation.set(hip,0,lateral,'ZXY')
      upper.quaternion.premultiply(ankle.setFromAxisAngle(up,turnout))
      lower.rotation.x=knee;caps[sign<0?1:0].rotation.x=knee*.5
      ankle.copy(j.pelvis.quaternion).multiply(upper.quaternion).multiply(lower.quaternion).invert()
      footQ.setFromEuler(angles.set(tip,toe,tilt,'YXZ'))
      foot.quaternion.copy(ankle).multiply(footQ)
      if(feet[index]){
        let pad=feet[index];pad.visible=!cloaked&&Y<2.47&&root.position.y<.34
        pad.position.set(X,.123,Zz-.54)
        pad.scale.x=3.51+2*(Y-1.04)
      }
      if(FT.s3!==undefined)j['skirt'+key].position.y=j['skirt'+key].userData.origin.y-j.pelvis.userData.origin.y+Math.min(.9,FT.s3*Math.max(0,hip-.25));
      const out_=Math.max(0,lateral*sign)
      // Plates that hang from a hinge under the belt open just as far as the thigh behind them asks.
      if(own.skirt){const a=Math.max(0,hip);j['skirt'+key].rotation.set(Math.min(2.12,.04+.85*a+.35*Math.max(0,a-.5)+1.6*clamp(out_-.35+.4*a,0,.3)*clamp(2.2-1.2*a)),0,(.05+.25*Math.min(.6,out_))*sign)}
      else j['skirt'+key].rotation.set(.046+(FT.s2??(stored||fit?1:plain?FT.sk:.63))*Math.max(0,hip-(FT.s1??(plain?FT.s0:.14)))+(role?0:.55*Math.max(0,hip-1.2)),0,((stored||fit?.07:.045)+(FT.s4||0)*Math.max(0,lateral*sign))*sign)
      // Behind, a plate of its own gives way as the thigh swings back.
      if(j['rear'+key]){const back=plain||!!own.rear;j['rear'+key].visible=back;if(back)j['rear'+key].rotation.set(FT.rk*Math.min(0,hip+FT.r0),0,.03*sign)}
      j['fauld'+key].rotation.z=sign*(.069+(FT.f1??(plain?FT.fk:.267))*Math.max(0,lateral*sign)+(FT.f2?FT.f2*Math.max(0,hip-.75):0)+Math.abs(leg.x)*.025+.207*lift)
      const retreat=sign*(-.02+push*.338+.187*flight+(kata&&!dual&&sign<0?Math.max(guard,kata.L[0]*kata.w):guard)*.127)
      const plateShock=Math.max(0,shoulderHit*sign)
      const flinch=(sign*roll>0?shock*.71:shock*.26)+plateShock*.31
      j['pauldron'+key].rotation.set(-.097*pitchBody+.076*recoil,-.035*sign-.28*plateShock*sign,retreat+(cannoneer&&sign>0?.16*hauled:0)+.131*flinch*sign+.268*plateShock*sign+(.002*breath+.022*bounce*gait)*sign)
      if(own.fins){
       // Wings on the boosters: they rise and sweep back with the thrust, and lie flat out of the way of a cut.
       const cutting=kata?kata.w:0,shake=push*.012*Math.sin(time*37+sign)
       j['vane'+key].rotation.set(0,-sign*(.20*push+.12*flight+.34*cutting+.10*kneel),sign*(-.07+.27*push+.20*flight-.16*brake+.10*cutting+.16*kneel+.10*sign*bank)+shake,'YXZ')
       // The petals of the bell steer the flame: straight down in the air, to the rear in a dash.
       j['nozzle'+key].rotation.set(clamp(-.42*push*fore+.24*brake+.03*idle,-.42,.30),0,clamp(-.26*side*push,-.26,.26),'YXZ')
      }else{
       j['vane'+key].rotation.set(.06+.28*push+.34*brake-.088*compress,-sign*(.091+.299*push),-sign*(.144+.785*push+.278*flight+.46*brake+sign*bank*.212),'YXZ')
       j['nozzle'+key].rotation.set(-pitchBody+.086+.668*idle+.088*brake,.455*side*push-.187*turn-.086*sign,0,'YXZ')
      }
    }
    arms({role,aim,pitch,recoil,attack,guard,brace,weapon,push,plateShock:shoulderHit,twist,bend,roll,breath,gait,wave:headcam?wave:-Math.cos(phase-.3)*(1+.8*(1-aim)),bank,open,crouch,leftShot,rack:stored?rack:null,draw:drawn,forward:fit&&kin.grip==='forward',long:fit?kin.long||0:0,dual,kata,slide,hauled:cannoneer?hauled:null,lens:headcam,toss:cast?toss:0,low7:role?0:Math.max(retro,.55*(a?.squat||0))})
    j.vaneR.position.copy(clothAnchor);j.vaneL.position.copy(finHome)
    if(role===0){
     const G=kit.gear,taken=G.taken??TAKEN,held=cannoneer&&hauled>=taken,at=arms.haul(hauled),out_=ease(G.wide?clamp((hauled-.34)/.34):clamp((hauled-.56)/.36)),sunk=G.drop*(1-ease(clamp((hauled-.08)/.26)))
     const [rest,slide7,bar,link]=[gun.rest[0],gun.slide[0],gun.bar[0],gun.link[0]]
     j.pod.visible=held;rest.visible=!held
     if(!held){rest.position.copy(at.p);rest.quaternion.copy(at.q)}
     // Firing drives the barrel back into its sleeve.
     const seat=G.seat?.[2]||0;slide7.position.z=seat+G.run*(1-out_)+(G.seat?.75:1.15)*ram;gun.restSlide[0].position.z=seat+G.run*(G.wide?1-out_:1)
     // The grip stands up out of the receiver for the hand.
     // Handles on the sides slide in towards the middle of the gun instead.
     for(const o of [bar,gun.restBar[0]]){const k=G.wide?1-(1-G.wide[1])*sunk/G.drop:1;o.scale.x=k;o.position.set(G.wide?(1-k)*G.wide[0]:0,G.wide?0:-sunk,0)}
     link.visible=hauled>.02&&hauled<taken+.2
     if(link.visible){
      // The carrier arm hands the gun over, then draws back into the pack.
      const k=hauled<taken?1:1-(hauled-taken)/.2
      delta.set(G.bore[0]-.2,G.bore[1]-.3,.4).applyQuaternion(at.q).add(at.p).sub(link.position.set(...G.linkAt||[1.9,2.3,1.9])).multiplyScalar(k)
      link.scale.set(1,1,Math.max(.01,delta.length()));link.quaternion.setFromUnitVectors(ahead,delta.normalize())
     }
    }
    if(!role)for(const key of ['R','L']){
     // The shoulder box turns with the arm beneath it, and leaves a little of the way to the arm.
     const d=limbDir.set(0,-1,0).applyQuaternion(j['arm'+key].quaternion),b=j['pauldron'+key].rotation,k=own.follow[key]
     let lift=Math.atan2(-d.z,-d.y);if(lift<-1.9)lift+=TAU;b.x+=k*clamp(lift,-1.1,2.2);b.z+=.55*k*Math.asin(clamp(d.x,-1,1))
    }
    if(role===3){
     // The support machine carries its supplies here. They are bolted on, clear of the shoulders.
     for(const n of ['vaneR','vaneL']){j[n].rotation.set(0,0,0);j[n].position.z+=.62}
    }else if(role===0){
     // The right fin is folded away behind the launcher; the left one swings out from its lower edge.
     j.vaneR.rotation.set(0,0,0);const r=j.vaneL.rotation;j.vaneL.position.x-=.92*Math.sin(r.z)+.06;j.vaneL.position.y+=.92*(1-Math.cos(r.z))
    }
    if(fit){
      for(const key of ['R','L']){
       const d=limbDir.set(0,-1,0).applyQuaternion(j['arm'+key].quaternion),b=j['pauldron'+key].rotation,k=kin.follow?.[key]??1
       let lift=Math.atan2(-d.z,-d.y);if(lift<-1.9)lift+=TAU;b.x+=k*clamp(lift,-1.1,kata?2.3:1.7);b.z+=.55*k*Math.asin(clamp(d.x,-1,1))
      }
      for(const [o,slot] of kept)o.visible=weapon!==slot
      if(twinBlade)twinBlade.visible=weapon===3
      if(lens?.visible){
       // One eye on a rail: it scans when nothing is happening and locks forward in a fight.
       const t=(time*.8)%8;let at=0;for(let i=1;i<SCAN.length;i++)if(t<=SCAN[i][0]){at=mix(SCAN[i-1][1],SCAN[i][1],ease((t-SCAN[i-1][0])/(SCAN[i][0]-SCAN[i-1][0])));break}
       const r=-at*.72*(1-Math.max(aim*.8,+!!kata,push))
       lens.rotation.y=r;lens.position.set(-Math.sin(r)*-.2,0,-.2+Math.cos(r)*.2)
      }
    }
    if(role===2&&stored){
      // The bell of the shoulder turns with the arm beneath it.
      let splay=0
      for(const key of ['R','L']){
       const d=limbDir.set(0,-1,0).applyQuaternion(j['arm'+key].quaternion),b=j['pauldron'+key].rotation,k=own.follow?.[key]??1
       b.x+=k*Math.atan2(-d.z,-d.y);b.z+=.55*k*Math.asin(clamp(d.x,-1,1))
       if(key==='L')splay=Math.atan2(-d.x,Math.hypot(d.y,d.z))
      }
      const held=drawn>=.28
      if(!held){
       // The clamps let the rifle turn about its own bore, grip to the front.
       folded.quaternion.fromArray(rack.q).slerp(handQ.fromArray(rack.q2),ease(clamp(drawn/.24)))
       folded.position.set(0,-(rack.rise??1.27),0).applyQuaternion(folded.quaternion).add(handP.fromArray(rack.bore))
      }
      j.rail.visible=heavy&&held;j.rail.position.copy(trigger)
      folded.visible=!held;extra.screen.visible=true
      extra.barrel.rotation.y=-Math.PI*(1-ease(clamp((drawn-.46)/.4)))
      // The shoulder shield lies parallel to the upper arm beside it.
      extra.screen.rotation.set(.05*push+.03*brake,-.1*push,-clamp(splay,0,.5),'YXZ')
      // It is swung out of the way of the arm that comes past.
      extra.screen.position.x=rack.screen[0]-(cast?1.05*ease((toss-.30)/.12)*(1-ease((toss-.60)/.2)):0)
      // For a throw the left hand itself takes its pistol down to the thigh and picks it up again.
      const away=cast?Math.max(put,clamp((toss-.09)/.07)*(1-clamp((toss-TOSS.free)/.04))):put
      j.rifle.visible=twin&&put<=0;secondary.visible=twin&&away<=0
      if(away>0&&away<1)root.updateWorldMatrix(true,false)
      holster('R',put,j.rifle);holster('L',away,secondary)
      if(hip){
       hand.visible=!!cast&&toss>=TOSS.grab&&toss<TOSS.let
       hip.set(charges-(cast&&toss>=TOSS.grab?1:0));hip.visible=level!==1&&level!==3
      }
    }else if(role===2){
      if(caped)j.vaneR.rotation.set(-.105-.838*push-.223*flight-.258*gait+.053*Math.sin(time*3.14)+.083*gait*wave,-.095-.193*bank,.047+.035*Math.sin(time*2.31)-.07*slide,'YXZ')
      if(caped)j.vaneR.position.add(pin).sub(delta.copy(pin).applyQuaternion(j.vaneR.quaternion))
      stream(time,push,slide)
      const carry=1-ease(clamp(aim/.73))
      j.rail.position.copy(trigger).add(gripOffset.set(0,-.04*carry,5.875*carry).applyQuaternion(j.rail.quaternion))
      secondary.visible=twin||weapon===2&&aim<.45&&guard<.4
      secondary.geometry=j.rifle.geometry;folded.geometry=j.rail.geometry
      folded.visible=weapon!==2
    }
    if(own.wings)spread(own.wings,wings??Math.max(push,.92*Math.min(1,flight),(retro||0)*.75,cannoneer?.80*ease(clamp(hauled*4.6)):0,kata?.34*kata.w:0)*(1-clamp(crouch*2)),wings!==null||probe||carry!==null,{time,push,flight,slide,bend,ram,kneel,lift:cannoneer?ease(clamp(hauled*5))*(1-ease(clamp((hauled-.42)/.4))):0})
    if(level!==1&&level!==3)for(const o of flags)if(o.visible&&o.userData.drape)o.userData.drape.move(o,{j,time,push,fore,side:slide,flight,gait,wave,kneel,turn:turn+kSpin*2,parked,open})
    hit.visible=(a?.flash||0)>.01
    if(hit.visible){
       hit.position.set(a.markX,a.markY,a.markZ)
       hit.material.color.set(a.shieldHit?0x65fbff:0xff9539);hit.material.opacity=.93*a.flash
       hit.scale.setScalar(2.63+6.82*a.flash)
    }
    const airJet=air?1:0
    for(const {jet:g,s,type,key,rim} of plumes){
      const strength=type===0?burn*clamp(.578+fore*.58-.18*bank*s):type===1?.563*airJet+.288*burn+.031*brake:.77*burn+.41*airJet+.42*brake+.95*retro
      g.visible=strength>.042&&!(type===1&&role===0)
      if(!g.visible)continue
      const size=(type===0?9.489:type===1?5.149:5.892)*strength*(.92+.105*Math.sin(time*59+s*4+type)+.039*Math.cos(time*98+s))
      if(type===0){if(own.bell)g.quaternion.setFromUnitVectors(down,axis.set(own.bell[0]*s,own.bell[1],own.bell[2]).normalize());else g.rotation.set(Math.PI/2,0,0)}
      else{
        // Swivel the lower jets in chassis space, including reversing thrust on braking.
        axis.set(-side*burn+.57*stopX+1.1*rX,-(type===1?1.56:.84),fore*burn-stopF-1.5*rF).normalize()
        if(type===1)ankle.copy(j.pelvis.quaternion).multiply(j.thorax.quaternion)
        else ankle.copy(j.pelvis.quaternion).multiply(j['thigh'+key].quaternion).multiply(j['calf'+key].quaternion)
        axis.applyQuaternion(ankle.invert())
        g.quaternion.setFromUnitVectors(down,axis)
      }
      g.scale.y=size;rim.scale.setScalar(3.51/Math.max(.71,size));rim.material.opacity=clamp(strength)
    }
    shade.position.set(root.position.x,.087,root.position.z+.7);shade.scale.set(17+root.position.y,12+root.position.y,1);shade.visible=root.visible&&root.position.y<12
  }
  function muzzle(u,weapon,tracer,time){
    equip(u.role)
    // Sample the firing pose at the simulation tick, even at a low display rate.
    root.position.copy(u.p);root.rotation.set(0,u.yaw,0,'YXZ')
    pose({drive:u.drive,cycle:u.cycle,walk:u.pace,air:+(u.air||!u.ground),jet:u.jet,
       probe:true,aim:1,pitch:u.pitch,weapon,guard:u.guard,time,recoil:u.recoil,leftShot:!!(tracer%2)})
    const mount=role===2&&weapon===0&&tracer%2===0?secondary:j[['rifle','pod','rail'][weapon]]
    return mount.localToWorld(tip(v(),weapon,tracer))
  }
  // Where the barrel of weapon n ends, in the frame of the hand that holds it.
  function tip(q,n,tracer=0){
   if(role===0&&n===1)return q.set(...kit.gear.muzzle)
   const m=kit.own&&kit.spec.tips?.[n];return m?q.set(...m):barrelPoint(q,n,tracer,role)
  }
  pose()
  return out={root,j,pose,get charges(){return hip},get cast(){return hand},soles,mat,coats,wear,shade,detail,muzzle,tip,equip,extra,ordnance:gun,get kit(){return kit.own},get hug(){return arms.hug()}}
 }
 // Bodies can be sent for before they are needed.
 return Object.assign(assemble,{body:fetchKit,holds:id=>kits.has(id)})
}
