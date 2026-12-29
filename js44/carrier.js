// The carrier KAZAKIRI from outside, for the sky over a battle: the hull of hull.js in three pieces (plates,
// lamps, engines) without its rooms.
import {T,metal,flat,group} from './parts.js'
import {Yard,LIT} from './ship.js'
import {hull} from './hull.js'
import {ART} from './signs.js'
const LINEAR=new Float32Array(256).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}),SKIP=/^(hullprint|print|glass|shade|visor|screen|mirror)$/,LAMP=/^(lampx|lamp|dim)$/
export function carrier(scene){
 const Y=new Yard(ART);Y.lit=LIT;hull(Y)
 const heaps={plate:[],lamp:[],jet:[]};for(const bins of Y.zones.values())for(const [k,b] of bins)if(!SKIP.test(k))heaps[k==='jet'?'jet':LAMP.test(k)?'lamp':'plate'].push(b)
 const attr=(a,n,norm)=>new T.BufferAttribute(a,n,norm),root=group(scene)
 const pour=list=>{
  let n=0,m=0;for(const b of list){n+=b.count;m+=b.i.length}
  const p=new Float32Array(n*3),q=new Int8Array(n*4),c=new Uint16Array(n*4),uv=new Float32Array(n*2),ix=n<65536?new Uint16Array(m):new Uint32Array(m);let o=0,e=0
  for(const b of list){for(let i=0;i<b.count;i++){const k=b.c[i],j=o+i;for(let a=0;a<3;a++){p[3*j+a]=b.p[3*i+a];q[4*j+a]=Math.round(b.n[3*i+a]*127)}c[4*j]=LINEAR[k>>16&255]*65535;c[4*j+1]=LINEAR[k>>8&255]*65535;c[4*j+2]=LINEAR[k&255]*65535;c[4*j+3]=65535}for(let i=0;i<b.i.length;i++)ix[e+i]=b.i[i]+o;o+=b.count;e+=b.i.length}
  const g=new T.BufferGeometry();g.setAttribute('position',attr(p,3));g.setAttribute('normal',attr(q,4,true));g.setAttribute('color',attr(c,4,true));g.setAttribute('uv',attr(uv,2));g.setIndex(attr(ix,1));g.computeBoundingSphere();return g
 }
 const mats={plate:metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'object',scale:.085,metal:.16,rough:1.05,bump:.8,own:false,defines:{}}}),lamp:flat(0xffffff,{vertexColors:true,glow:5}),jet:flat(0xffffff,{vertexColors:true,glow:6})}
 for(const k in heaps)if(heaps[k].length){const o=new T.Mesh(pour(heaps[k]),mats[k]);o.frustumCulled=false;o.userData.shadow=k==='plate';root.add(o)}
 return {root,place(q,t){root.position.set(q.x,q.y+Math.sin(t*.5)*.8,q.z);root.rotation.set(.004*Math.sin(t*.37),q.yaw||0,.008*Math.sin(t*.29))}}
}
