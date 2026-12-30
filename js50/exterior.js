// The carrier KAZAKIRI from outside. Her shape was drawn beforehand and comes as two files: kaza1 to walk on and
// to look at from the bridge, kaza2 (a quarter of the work) for the sky over a battle and for the models under
// glass. Whole centimetres; the bow points to -z. What the crew can touch, the gallery, the stairs, the rails and
// the wheelhouse with its glass, is built in hull.js.
import {T,binary} from './parts.js'
const LINEAR=new Uint16Array(256).map((_,i)=>{const c=i/255;return Math.round((c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*65535)})
export const HULL=0,SIDES=1,KINDS=['hull','visor','lampx','jet']
// -> [{zone, kind, geometry}]
export async function exterior(name){
 const buf=await new Response(new Blob([await binary(name)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(buf,0,1)[0],head=new Uint32Array(buf,4,n*4);let o=4+n*16;const out=[]
 for(let g=0;g<n;g++){
  const [zone,kind,v,m]=head.subarray(g*4,g*4+4),d=new Int16Array(buf,o,v*3);o+=v*6;const e=new Int8Array(buf,o,v*3);o+=v*3;const c=new Uint8Array(buf,o,v*3);o+=v*3;o+=(4-o%4)%4;const f=new Int32Array(buf,o,m);o+=m*4
  const p=new Float32Array(v*3),q=new Int8Array(v*4),col=new Uint16Array(v*4),ix=v<65536?new Uint16Array(m):new Uint32Array(m)
  for(let a=0;a<3;a++)for(let i=0,s=0;i<v;i++){s=(s+d[a*v+i])<<16>>16;p[3*i+a]=s/100;q[4*i+a]=e[a*v+i];col[4*i+a]=LINEAR[c[a*v+i]]}
  for(let i=0;i<v;i++)col[4*i+3]=65535
  for(let i=0,s=0;i<m;i++)ix[i]=s+=f[i]
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',new T.BufferAttribute(q,4,true));G.setAttribute('color',new T.BufferAttribute(col,4,true));G.setAttribute('uv',new T.BufferAttribute(new Float32Array(v*2),2));G.setIndex(new T.BufferAttribute(ix,1));G.computeBoundingSphere();out.push({zone,kind:KINDS[kind],geometry:G})
 }
 return out
}
