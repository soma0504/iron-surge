// The shipyard: everything aboard is put together from a handful of shapes, in the browser, in a fraction of
// a second. The light in the rooms was worked out beforehand (tools: bake.mjs, lm.cpp) and is stored in the
// order in which the shapes are made here. So whatever changes the shapes needs the light to be made anew.
export const TAU=Math.PI*2
export const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const len=a=>Math.hypot(a[0],a[1],a[2]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const V={len,sub,add,dot,cross,unit}
// Turn, then place: rows of a 3x3 and a shift.
export function frame({x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1}={}){
 const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz)
 return {r:[(c*e+d*b*f)*s,(d*b*e-c*f)*s,d*a*s,a*f*s,a*e*s,-b*s,(c*b*f-d*e)*s,(d*f+c*b*e)*s,c*a*s],t:[x,y,z],s}
}
const spin=(m,p)=>{const r=m.r;return [r[0]*p[0]+r[1]*p[1]+r[2]*p[2],r[3]*p[0]+r[4]*p[1]+r[5]*p[2],r[6]*p[0]+r[7]*p[1]+r[8]*p[2]]}
const put=(m,p)=>add(spin(m,p),m.t)
const join=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a.r[i*3]*b.r[j]+a.r[i*3+1]*b.r[3+j]+a.r[i*3+2]*b.r[6+j]);return {r,t:put(a,b.t),s:a.s*b.s}}
const FACES=[['l',[-1,0,0],[0,0,1],[0,1,0]],['r',[1,0,0],[0,0,-1],[0,1,0]],['d',[0,-1,0],[1,0,0],[0,0,1]],['u',[0,1,0],[1,0,0],[0,0,-1]],['f',[0,0,-1],[-1,0,0],[0,1,0]],['b',[0,0,1],[1,0,0],[0,1,0]]]
class Bin{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.l=[];this.a=[];this.i=[]}
 get count(){return this.l.length}
}
export class Yard{
 constructor(art=null){
  this.art=art;this.zones=new Map();this.sheets=[];this.flats=[];this.solids=[];this.segs=[];this.lamps=[];this.m=frame();this.zone='';this.den=10;this.live=false;this.gain=1
 }
 // Everything made inside fn belongs to one room; `den` is how many points of light lie on a metre.
 room(name,den,fn){const was=[this.zone,this.den,this.live,this.gain];this.zone=name;this.den=den;this.live=den===0;this.gain=this.lit?.[name]??1;if(!this.zones.has(name))this.zones.set(name,new Map());fn();[this.zone,this.den,this.live,this.gain]=was}
 at(o,fn){const m=this.m;this.m=join(m,frame(o));fn();this.m=m}
 bin(mat){const z=this.zones.get(this.zone);let b=z.get(mat);if(!b)z.set(mat,b=new Bin());return b}
 vert(b,p,n,c,u,v,sheet,s,t){b.p.push(p[0],p[1],p[2]);b.n.push(n[0],n[1],n[2]);b.c.push(c);b.u.push(u,v);b.l.push(sheet<0?-1:sheet);b.a.push(s,t);return b.l.length-1}
 // A sheet of light: a flat piece of the ship that is lit point by point.
 sheet(o,eu,ev,lift=.004,den=this.den){
  const n=unit(cross(eu,ev));if(this.live){this.flats.push({o,eu,ev,n,w:len(eu),h:len(ev)});return -1-this.flats.length}
  this.sheets.push({o,eu,ev,n,lift,w:len(eu),h:len(ev),den,zone:this.zone});return this.sheets.length-1
 }
 on(sheet,p){if(sheet<0)return [0,0];const s=this.sheets[sheet],d=sub(p,s.o);return [dot(d,s.eu)/(s.w*s.w),dot(d,s.ev)/(s.h*s.h)]}
 // One face, given by a corner and two edges in the present frame. `sheet` lays it onto a sheet of light that exists.
 quad(mat,col,o,eu,ev,q={}){
  const O=put(this.m,o),U=spin(this.m,eu),W=spin(this.m,ev),n=unit(cross(U,W)),b=this.bin(mat),w=len(U),h=len(W)
  let s=q.sheet??(!this.live&&!q.dull&&(Math.max(w,h)>.9&&Math.min(w,h)>.05||w*h>.16)?this.sheet(O,U,W,.004,q.den||this.den):-1)
  const r=q.art?this.art?.[q.art]:null,uv=r?[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]:[[0,0],[1,0],[1,1],[0,1]]
  if(q.art&&!r)throw Error('no picture '+q.art)
  const P=[O,add(O,U),add(add(O,U),W),add(O,W)],i=P.map((p,k)=>{const a=s<0?[0,0]:this.on(s,p);return this.vert(b,p,n,col,uv[k][0],uv[k][1],s,a[0],a[1])})
  b.i.push(i[0],i[1],i[2],i[0],i[2],i[3]);return s
 }
 // A picture on a wall, facing +z of the frame it hangs in.
 pic(art,x,y,z,w,h,{ry=0,rx=0,rz=0,glow=false,col=0xffffff,mat}={}){this.at({x,y,z,ry,rx,rz},()=>this.quad(mat||(glow?'screen':'print'),col,[-w/2,-h/2,0],[w,0,0],[0,h,0],{art}))}
 // A box with its edges broken. Small ones are lit at their corners, the faces of large ones point by point.
 box(mat,col,x,y,z,w,h,d,q={}){
  const D=[w/2,h/2,d/2],b=q.b??Math.min(.012,Math.min(w,h,d)*.22),skip=q.no||'',bn=this.bin(mat),turned=q.rx||q.ry||q.rz,old=this.m
  if(turned)this.m=join(old,frame({x,y,z,rx:q.rx,ry:q.ry,rz:q.rz}));else this.m=join(old,frame({x,y,z}))
  if(q.s??(w>.15&&d>.15&&h>.25))this.solid(-D[0],-D[1],-D[2],D[0],D[1],D[2])
  const S=this.m.s,ring={},big={}
  for(const [k,n,u,v] of FACES){
   if(skip.includes(k))continue
   const at=(i,j,e)=>[0,1,2].map(a=>n[a]*D[a]+u[a]*i*(D[a]-e)+v[a]*j*(D[a]-e)),A=at(-1,-1,b),B=at(1,-1,b),C=at(1,1,b),E=at(-1,1,b),fw=len(sub(B,A))*S,fh=len(sub(E,A))*S,N=unit(spin(this.m,n))
   const large=!this.live&&!q.dull&&(Math.max(fw,fh)>.9&&Math.min(fw,fh)>.05||fw*fh>.16)
   if(large){const s=this.quad(mat,col,A,sub(B,A),sub(E,A),{den:q.den});big[k]=s}
   if(!large||b)ring[k]=[A,B,C,E].map(p=>this.vert(bn,put(this.m,p),N,col,0,0,-1,0,0))
   if(!large)bn.i.push(ring[k][0],ring[k][1],ring[k][2],ring[k][0],ring[k][2],ring[k][3])
   if(b)ring[k].at=[A,B,C,E]
  }
  if(b){ // the broken edges: between two faces a strip, between three a corner
   const K=Object.keys(ring),dirs=Object.fromEntries(FACES.map(f=>[f[0],f[1]])),corner=new Map()
   const key=p=>p.map(Math.sign).join()
   for(const k of K)ring[k].at.forEach((p,i)=>{const c=key(p);if(!corner.has(c))corner.set(c,{});corner.get(c)[k]=ring[k][i]})
   const order=(a,b2,c,n)=>{const P=i=>[bn.p[i*3],bn.p[i*3+1],bn.p[i*3+2]],q2=cross(sub(P(b2),P(a)),sub(P(c),P(a)));return dot(q2,n)>=0?[a,b2,c]:[a,c,b2]}
   for(const [c,o] of corner){const k=Object.keys(o);if(k.length===3){const n=spin(this.m,c.split(',').map(Number));bn.i.push(...order(o[k[0]],o[k[1]],o[k[2]],n))}}
   for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){
    const a=dirs[K[i]],c=dirs[K[j]];if(dot(a,c))continue
    const mine=[...corner].filter(([,o])=>o[K[i]]!==undefined&&o[K[j]]!==undefined&&true).map(e=>e[1]);if(mine.length!==2)continue
    const n=spin(this.m,add(a,c)),[p,r]=mine;bn.i.push(...order(p[K[i]],p[K[j]],r[K[j]],n),...order(p[K[i]],r[K[j]],r[K[i]],n))
   }
  }
  this.m=old;return big
 }
 // The same, from corner to corner.
 bx(mat,col,x0,y0,z0,x1,y1,z1,q){return this.box(mat,col,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,q)}
 // Turned pieces: `line` holds [radius, height] from below upwards. Lit at their corners.
 lathe(mat,col,x,y,z,line,q={}){
  const seg=q.seg||16,b=this.bin(mat),old=this.m,arc=q.arc||TAU;this.m=join(old,frame({x,y,z,rx:q.rx,ry:q.ry,rz:q.rz}))
  if(line.length===2&&line[0][1]===line[1][1]&&!q.down)line=[line[1],line[0]].sort((a,b)=>b[0]-a[0]) // a single disc looks up
  const flip=q.inside?-1:1
  for(let k=0;k+1<line.length;k++){
   const [r0,h0]=line[k],[r1,h1]=line[k+1],dr=r1-r0,dh=h1-h0,l=Math.hypot(dr,dh);if(!l)continue
   const smooth=(i)=>{const e=line[i],f=line[i+1];if(!e||!f)return null;const a=f[0]-e[0],c=f[1]-e[1],m=Math.hypot(a,c);return m?[c/m,-a/m]:null},here=[dh/l,-dr/l]
   const blend=o=>{if(!o||q.hard)return here;const c=here[0]*o[0]+here[1]*o[1];if(c<.72)return here;const s=[here[0]+o[0],here[1]+o[1]],m=Math.hypot(...s);return [s[0]/m,s[1]/m]}
   const n0=blend(smooth(k-1)),n1=blend(smooth(k+1)),row=[]
   for(let i=0;i<=seg;i++){const a=i/seg*arc,c=Math.cos(a),s=Math.sin(a);row.push([[r0,h0,n0],[r1,h1,n1]].map(([r,h,n])=>this.vert(b,put(this.m,[c*r,h,s*r]),unit(spin(this.m,[c*n[0]*flip,n[1]*flip,s*n[0]*flip])),typeof col==='function'?col(k):col,i/seg,k,-1,0,0)))}
   for(let i=0;i<seg;i++){const [A,B]=row[i],[C,D]=row[i+1];if(flip>0){if(r1)b.i.push(A,B,D);if(r0)b.i.push(A,D,C)}else{if(r1)b.i.push(A,D,B);if(r0)b.i.push(A,C,D)}}
  }
  if(q.s){const R=Math.max(...line.map(e=>e[0])),a=line[0][1],c=line[line.length-1][1];this.solid(-R*.86,a,-R*.86,R*.86,c,R*.86)}
  this.m=old
 }
 cyl(mat,col,x,y,z,r,h,q={}){const t=q.r2??r,e=q.b??Math.min(.01,r*.15,h*.2),line=[];if(!q.open)line.push([0,-h/2]);if(e)line.push([r-e,-h/2],[r,-h/2+e],[t,h/2-e],[t-e,h/2]);else line.push([r,-h/2],[t,h/2]);if(!q.open)line.push([0,h/2]);if(q.long&&h>q.long){const i=line.findIndex((p,k)=>k&&line[k][1]-line[k-1][1]>h*.5),n=Math.ceil(h/q.long),a=line[i-1],c=line[i];line.splice(i,0,...Array.from({length:n-1},(_,k)=>[a[0]+(c[0]-a[0])*(k+1)/n,a[1]+(c[1]-a[1])*(k+1)/n]))}this.lathe(mat,col,x,y,z,line,q)}
 ball(mat,col,x,y,z,r,q={}){const n=q.rows||8,line=Array.from({length:n+1},(_,i)=>{const a=-Math.PI/2+Math.PI*i/n;return [i===0||i===n?0:Math.cos(a)*r,Math.sin(a)*r*(q.flat||1)]});this.lathe(mat,col,x,y,z,line,q)}
 // Pipes and rails along a line of points; corners are mitred and may be rounded.
 tube(mat,col,pts,r,q={}){
  const seg=q.seg||8,b=this.bin(mat);let P=pts.map(p=>put(this.m,p))
  if(q.round){const out=[P[0]];for(let i=1;i+1<P.length;i++){const a=sub(P[i-1],P[i]),c=sub(P[i+1],P[i]),k=Math.min(q.round,len(a)*.45,len(c)*.45),A=add(P[i],unit(a),k),C=add(P[i],unit(c),k),n=q.steps||4;for(let j=0;j<=n;j++){const t=j/n;out.push([0,1,2].map(e=>(1-t)*(1-t)*A[e]+2*t*(1-t)*P[i][e]+t*t*C[e]))}}out.push(P[P.length-1]);P=out}
  const cut=q.long||1.6,long=[P[0]];for(let i=1;i<P.length;i++){const d=sub(P[i],P[i-1]),n=Math.max(1,Math.ceil(len(d)/cut));for(let k=1;k<=n;k++)long.push(add(P[i-1],d,k/n))}P=long
  let side=null,last=null
  for(let i=0;i<P.length;i++){
   const a=i?unit(sub(P[i],P[i-1])):null,c=i+1<P.length?unit(sub(P[i+1],P[i])):null,t=unit(a&&c?add(a,c):a||c),stretch=a&&c?1/Math.max(.35,Math.sqrt((1+dot(a,c))/2)):1
   if(!side){side=unit(cross(t,Math.abs(t[1])>.9?[1,0,0]:[0,1,0]))}else side=unit(sub(side,t.map(e=>e*dot(side,t))))
   const o=cross(t,side),row=[]
   for(let k=0;k<=seg;k++){const w=k/seg*TAU,n=add(side.map(e=>e*Math.cos(w)),o,Math.sin(w));row.push(this.vert(b,add(P[i],n,r*stretch),n,col,k/seg,i,-1,0,0))}
   if(last)for(let k=0;k<seg;k++)b.i.push(last[k],last[k+1],row[k+1],last[k],row[k+1],row[k])
   last=row
  }
 }
 // A flat outline drawn out along z. Points go round against the clock, seen from +z.
 ext(mat,col,line,d,q={}){
  const b=this.bin(mat),old=this.m;this.m=join(old,frame(q));const n=line.length,z=[-d/2,d/2]
  for(let i=0;i<n;i++){const a=line[i],c=line[(i+1)%n];this.quad(mat,col,[a[0],a[1],z[1]],[0,0,-d],[c[0]-a[0],c[1]-a[1],0],{dull:q.dull})}
  for(const s of [1,0]){const N=unit(spin(this.m,[0,0,s?1:-1])),O=line.reduce((a,p)=>[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])],[1e9,1e9,-1e9,-1e9]),w=O[2]-O[0],h=O[3]-O[1]
   const sh=!this.live&&!q.dull&&w*h>.16?(s?this.sheet(put(this.m,[O[0],O[1],z[1]]),spin(this.m,[w,0,0]),spin(this.m,[0,h,0])):this.sheet(put(this.m,[O[2],O[1],z[0]]),spin(this.m,[-w,0,0]),spin(this.m,[0,h,0]))):-1
   const id=line.map(p=>{const P=put(this.m,[p[0],p[1],z[s]]),a=sh<0?[0,0]:this.on(sh,P);return this.vert(b,P,N,col,0,0,sh,a[0],a[1])})
   for(const t of ears(line))s?b.i.push(id[t[0]],id[t[1]],id[t[2]]):b.i.push(id[t[0]],id[t[2]],id[t[1]])}
  this.m=old
 }
 // A raised plate on a sheet of light: s0,t0 to s1,t1 in metres from its corner, `up` off the wall.
 plate(mat,col,sheet,s0,t0,s1,t1,up=.022,e=.014){
  const S=sheet<0?this.flats[-2-sheet]:this.sheets[sheet],U=unit(S.eu),W=unit(S.ev),n=S.n,b=this.bin(mat),at=(s,t,k)=>add(add(add(S.o,U,s),W,t),n,k),rim=[],top=[]
  for(const [i,j,a,c] of [[s0,t0,-1,-1],[s1,t0,1,-1],[s1,t1,1,1],[s0,t1,-1,1]]){
   top.push(this.vert(b,at(i-a*e,j-c*e,up),n,col,0,0,sheet,(i-a*e)/S.w,(j-c*e)/S.h))
   rim.push(this.vert(b,at(i,j,0),unit(add(add(n.map(q=>q*.45),U,a),W,c)),col,0,0,sheet,Math.min(1,Math.max(0,i/S.w)),Math.min(1,Math.max(0,j/S.h))))
  }
  b.i.push(top[0],top[1],top[2],top[0],top[2],top[3]);for(let k=0;k<4;k++){const l=(k+1)%4;b.i.push(rim[k],rim[l],top[l],rim[k],top[l],top[k])}
 }
 // What can be stood on and run into, as boxes along the axes.
 solid(x0,y0,z0,x1,y1,z1){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<8;i++){const p=put(this.m,[i&1?x1:x0,i&2?y1:y0,i&4?z1:z0]);for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[a]);hi[a]=Math.max(hi[a],p[a])}}
  this.solids.push([...lo,...hi])
 }
  // Something that only stands in the way of the light, and is not drawn here.
 ghost(x0,y0,z0,x1,y1,z1){(this.ghosts??=[]).push([x0,y0,z0,x1,y1,z1,this.zone])}
 // A lamp that lights the room: a glowing face looking along +z of its frame. `power` is its brightness.
 light(o,w,h,rgb,power,q={}){
  this.at(o,()=>{const O=[-w/2,-h/2,0];if(!q.hidden)this.quad(q.mat||'lamp',q.col??rgb.reduce((a,c)=>a*256+Math.round(255*Math.min(1,c)**.55),0),O,[w,0,0],[0,h,0],{dull:true})
   this.lamps.push({o:put(this.m,O),eu:spin(this.m,[w,0,0]),ev:spin(this.m,[0,h,0]),rgb:rgb.map(c=>c*power*this.gain),zone:this.zone,sky:!!q.sky})})
 }
}
function ears(line){
 const id=line.map((_,i)=>i),out=[],area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=0
 while(id.length>3&&guard++<400){
  for(let k=0;k<id.length;k++){
   const a=line[id[(k+id.length-1)%id.length]],b=line[id[k]],c=line[id[(k+1)%id.length]];if(area(a,b,c)<=1e-9)continue
   if(id.some(j=>{const p=line[j];return p!==a&&p!==b&&p!==c&&area(a,b,p)>=0&&area(b,c,p)>=0&&area(c,a,p)>=0}))continue
   out.push([id[(k+id.length-1)%id.length],id[k],id[(k+1)%id.length]]);id.splice(k,1);break
  }
 }
 if(id.length===3)out.push([...id]);return out
}
