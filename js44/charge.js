// The sensor charge of the long-range machine: a drum the size of a fist of that machine, thrown by hand. It rides
// on the back of the hip, tumbles through the air with a blinking lamp, and stands on three sprung legs where it lands.
import {T,TAU,v,mesh,metal,flat,group} from './parts.js'
let made=null
function build(){
 const P2=p=>p.map(q=>new T.Vector2(...q)),join=parts=>{
  const P=[],N=[],C=[],U=[],I=[],c=new T.Color()
  for(const [g,color,m] of parts){if(m)g.applyMatrix4(m);const o=P.length/3,a=g.attributes;P.push(...a.position.array);N.push(...a.normal.array);U.push(...a.uv.array);c.set(color);for(let i=0;i<a.position.count;i++)C.push(c.r,c.g,c.b);for(const i of g.index.array)I.push(o+i)}
  const g=new T.BufferGeometry();for(const [k,d,n] of [['position',P,3],['normal',N,3],['color',C,3],['uv',U,2]])g.setAttribute(k,new T.Float32BufferAttribute(d,n));g.setIndex(I);return g}
 const ring=(color,...p)=>[new T.LatheGeometry(P2(p),20),color],M=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z),round=(a,m)=>new T.Matrix4().makeRotationY(a).multiply(m)
 const box=(color,w,h,d,m)=>[new T.BoxGeometry(w,h,d),color,m],rod=(color,r,l,m)=>[new T.CylinderGeometry(r,r,l,10),color,m]
 const drab=0x5b5f45,dark=0x2a2d2e,iron=0x6d7072,band=0xc9992c
 const body=()=>[ring(dark,[0,-.60],[.24,-.60],[.30,-.56],[.30,-.50]),ring(drab,[.30,-.50],[.37,-.47],[.37,-.18]),ring(dark,[.37,-.18],[.345,-.17],[.345,-.12],[.37,-.11]),ring(drab,[.37,-.11],[.37,.16]),ring(band,[.372,.00],[.378,.005],[.378,.085],[.372,.09]),ring(iron,[.37,.16],[.41,.17],[.41,.27],[.37,.28]),ring(dark,[.37,.28],[.31,.33],[.31,.40]),ring(iron,[.31,.40],[.33,.41],[.33,.45],[.29,.46]),ring(0x101820,[.29,.46],[.26,.55],[.16,.62],[0,.64]),
  ...Array.from({length:12},(_,i)=>box(dark,.05,.10,.03,round(i*TAU/12,M(0,.22,.41)))),
  ...Array.from({length:6},(_,i)=>rod(iron,.022,.03,round((i+.5)*TAU/6,M(0,-.30,.375,Math.PI/2)))),
  box(iron,.11,.62,.035,M(0,.02,-.425)),box(dark,.13,.07,.09,M(0,.34,-.39)),rod(band,.018,.17,M(.10,.36,-.36,0,0,Math.PI/2))]
 // Three legs lie along the drum and snap outwards.
 const legs=open=>Array.from({length:3},(_,i)=>{const a=(i+.5)*TAU/3;return open?[box(iron,.075,.62,.05,round(a,M(0,-.60,.60,-.95))),box(dark,.16,.05,.20,round(a,M(0,-.80,.86,0))),rod(dark,.05,.13,round(a,M(0,-.42,.36,0,0,Math.PI/2)))]:[box(iron,.075,.62,.045,round(a,M(0,-.16,.405))),box(dark,.13,.10,.06,round(a,M(0,.12,.42))),rod(dark,.05,.13,round(a,M(0,-.44,.385,0,0,Math.PI/2)))]}).flat()
 // Up to three on a rail across the back of the hip, the left one is taken first.
 const at=[.97,0,-.97],spares=n=>join([box(iron,2.95,.12,.10,M(0,.02,-.50)),box(iron,2.95,.12,.10,M(0,-.38,-.50)),...at.map(x=>box(dark,.62,.09,.16,M(x,-.66,-.10,0,0,0))),...at.map(x=>box(dark,.10,.62,.12,M(x,-.32,-.47))),...at.slice(0,n).flatMap(x=>[...body(),...legs(false)].map(([g,c,m])=>[g,c,m?M(x,0,0).multiply(m):M(x,0,0)]))])
 made={rack:[0,1,2,3].map(spares),shut:join([...body(),...legs(false)]),open:join([...body(),...legs(true)]),lamp:new T.TorusGeometry(.325,.028,6,24).rotateX(Math.PI/2).translate(0,.365,0),
  paint:metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'object',scale:2.2,metal:.45,rough:.62}}),ours:flat(0x7dffd8,{glow:6}),theirs:flat(0xff3a1c,{glow:7})}
 return made
}
export function charge(parent,x=0,y=0,z=0){
 const k=made||build(),root=group(parent,x,y,z),shell=mesh(root,k.shut,k.paint,0,0,0),lamp=mesh(root,k.lamp,k.ours,0,0,0)
 return Object.assign(root,{set(open,hostile,lit){shell.geometry=open?k.open:k.shut;lamp.material=hostile?k.theirs:k.ours;lamp.visible=lit}})
}
export function rack(parent,x,y,z){
 const k=made||build(),o=mesh(parent,k.rack[3],k.paint,x,y,z)
 return Object.assign(o,{set(n){const g=k.rack[Math.max(0,Math.min(3,n))];if(o.geometry!==g)o.geometry=g}})
}
