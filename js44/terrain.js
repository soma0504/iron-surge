// Ground, water and solids for the rebuilt battlefields. One survey serves
// walking, landing, gunnery, cameras and navigation, so the picture and the
// physics can never disagree. North is negative Z and every unit is a metre.
import {clamp} from './parts.js'
const CELL=24
export const CLIMB=1.12          // steepest slope a machine can walk up
export const turn=(q,yaw=0)=>{q.yaw=yaw;q.c=Math.cos(yaw);q.s=Math.sin(yaw);return q}
export const local=(q,x,z)=>({x:(x-q.x)*q.c-(z-q.z)*q.s,z:(z-q.z)*q.c+(x-q.x)*q.s})
export const world=(q,x,z)=>({x:q.x+x*q.c+z*q.s,z:q.z+z*q.c-x*q.s})
// Seeded value noise. It only has to look natural and to repeat exactly.
export function noise(seed){
 const h=(x,z)=>{let n=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(seed,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 const one=(x,z)=>{
  const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),w=g*g*(3-2*g)
  return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-w)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*w
 }
 return (x,z,oct=1)=>{let a=0,k=1,t=0;for(let i=0;i<oct;i++){a+=one(x,z)*k;t+=k;k*=.5;x=x*2.03+17.1;z=z*2.03-9.7}return a/t*2-1}
}
export class Site{
 constructor({x,z,cell=8,sea=-1e4,height}){
  this.x=x;this.z=z;this.sea=sea
  this.nx=Math.round(2*x/cell);this.nz=Math.round(2*z/cell)
  this.cx=2*x/this.nx;this.cz=2*z/this.nz
  const W=this.W=this.nx+1
  this.H=new Float32Array(W*(this.nz+1))
  for(let j=0;j<=this.nz;j++)for(let i=0;i<=this.nx;i++)this.H[j*W+i]=height(-x+i*this.cx,-z+j*this.cz)
  this.solids=[];this.gx=Math.ceil(2*x/CELL)+2;this.gz=Math.ceil(2*z/CELL)+2
  this.grid=Array.from({length:this.gx*this.gz},()=>[]);this.stamp=0;this.lifts=[]
 }
 seal(){this.top=-1e9;for(const h of this.H)if(h>this.top)this.top=h}
 // Blend a ribbon of ground onto a smooth centreline, so roads stay level
 // from kerb to kerb and machines do not stumble along them.
 grade(points,width,blend=16,lift=0,ends=null){
  const line=[]
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(d/5))
   for(let k=i>1?1:0;k<=n;k++)line.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n})
  }
  let y=line.map(p=>this.at(p.x,p.z))
  if(ends){
   const len=[0]
   for(let i=1;i<line.length;i++)len.push(len[i-1]+Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z))
   y=len.map(l=>ends[0]+(ends[1]-ends[0])*l/len.at(-1))
  }
  for(let t=0;t<10;t++)y=y.map((h,i)=>i&&i<y.length-1?(y[i-1]+2*h+y[i+1])/4:h)
  const reach=width/2+blend,best=new Map()
  line.forEach((p,i)=>{
   const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1
   const i0=Math.max(0,Math.ceil((p.x-reach+this.x)/this.cx)),i1=Math.min(this.nx,Math.floor((p.x+reach+this.x)/this.cx))
   const j0=Math.max(0,Math.ceil((p.z-reach+this.z)/this.cz)),j1=Math.min(this.nz,Math.floor((p.z+reach+this.z)/this.cz))
   for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
    const x=-this.x+k*this.cx-p.x,z=-this.z+j*this.cz-p.z,d=Math.hypot(x,z),id=j*this.W+k
    if(d>reach||best.has(id)&&best.get(id)[0]<=d)continue
    const along=clamp((x*dx+z*dz)/l,-4,4),s=i&&i<y.length-1?(y[i+1]-y[i-1])/l:0
    best.set(id,[d,y[i]+s*along+lift])
   }
  })
  for(const [id,[d,h]] of best){
   const t=clamp((d-width/2-this.cx*.75)/blend),k=t*t*(3-2*t)
   this.H[id]=h*(1-k)+this.H[id]*k
  }
 }
 flatten(x,z,r,y,blend=24){
  for(let j=0;j<=this.nz;j++)for(let i=0;i<=this.nx;i++){
   const d=Math.hypot(-this.x+i*this.cx-x,-this.z+j*this.cz-z)
   if(d>=r+blend)continue
   const t=clamp((d-r)/blend),k=t*t*(3-2*t),id=j*this.W+i
   this.H[id]=y*(1-k)+this.H[id]*k
  }
 }
 flattenBox(q,y,blend=14,pad=9){
  for(let j=0;j<=this.nz;j++)for(let i=0;i<=this.nx;i++){
   const p=local(q,-this.x+i*this.cx,-this.z+j*this.cz)
   const d=Math.hypot(Math.max(0,Math.abs(p.x)-q.w/2-pad),Math.max(0,Math.abs(p.z)-q.d/2-pad))
   if(d>=blend)continue
   const t=d/blend,k=t*t*(3-2*t),id=j*this.W+i
   this.H[id]=y*(1-k)+this.H[id]*k
  }
 }
 at(x,z){
  let u=(x+this.x)/this.cx,w=(z+this.z)/this.cz
  u=u<0?0:u>this.nx?this.nx:u;w=w<0?0:w>this.nz?this.nz:w
  const i=Math.min(this.nx-1,u|0),j=Math.min(this.nz-1,w|0),k=j*this.W+i,H=this.H
  u-=i;w-=j
  return u+w<1?H[k]+(H[k+1]-H[k])*u+(H[k+this.W]-H[k])*w
   :H[k+this.W+1]+(H[k+this.W]-H[k+this.W+1])*(1-u)+(H[k+1]-H[k+this.W+1])*(1-w)
 }
 slope(x,z,e=2){
  const gx=(this.at(x+e,z)-this.at(x-e,z))/(2*e),gz=(this.at(x,z+e)-this.at(x,z-e))/(2*e)
  return {x:gx,z:gz,m:Math.hypot(gx,gz)}
 }
 // Solids are boxes with an optional heading and an optional shear, k, that
 // tilts the slab along its own Z axis. Ramps, stairs and fallen decks use k.
 add(q){
  if(q.c===undefined)turn(q,q.yaw||0)
  q.k=q.k||0
  const e=.5*Math.abs(q.k)*q.d
  q.rx=(Math.abs(q.c)*q.w+Math.abs(q.s)*q.d)*.5;q.rz=(Math.abs(q.c)*q.d+Math.abs(q.s)*q.w)*.5
  q.lo=q.y0-e;q.hi=q.y1+e;q.seen=0
  this.solids.push(q)
  const a=this.slotX(q.x-q.rx-5),b=this.slotX(q.x+q.rx+5),c=this.slotZ(q.z-q.rz-5),d=this.slotZ(q.z+q.rz+5)
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)this.grid[j*this.gx+i].push(q)
  return q
 }
 slotX(x){return clamp(Math.floor((x+this.x)/CELL)+1,0,this.gx-1)}
 slotZ(z){return clamp(Math.floor((z+this.z)/CELL)+1,0,this.gz-1)}
 near(x,z){return this.grid[this.slotZ(z)*this.gx+this.slotX(x)]}
 // First solid surface along a unit ray, including bare ground.
 ray(src,dir,max){
  const stamp=++this.stamp,{x:sx,y:sy,z:sz}=src,{x:dx,y:dy,z:dz}=dir
  let i=this.slotX(sx),j=this.slotZ(sz)
  const si=dx>0?1:-1,sj=dz>0?1:-1
  let tx=Math.abs(dx)<1e-9?Infinity:((i-1+(dx>0?1:0))*CELL-this.x-sx)/dx
  let tz=Math.abs(dz)<1e-9?Infinity:((j-1+(dz>0?1:0))*CELL-this.z-sz)/dz
  const ux=Math.abs(CELL/dx),uz=Math.abs(CELL/dz)
  for(let t=0;t<=max&&i>=0&&j>=0&&i<this.gx&&j<this.gz;){
   for(const q of this.grid[j*this.gx+i]){
    if(q.seen===stamp)continue
    q.seen=stamp
    const y0=sy,y1=sy+dy*max
    if(q.lo>(y0>y1?y0:y1)||q.hi<(y0<y1?y0:y1))continue
    const X=sx-q.x,Z=sz-q.z,ox=X*q.c-Z*q.s,oz=Z*q.c+X*q.s,vx=dx*q.c-dz*q.s,vz=dz*q.c+dx*q.s
    let a=0,b=max,e,f,n
    const w=q.w*.5,d=q.d*.5
    if(vx>-1e-9&&vx<1e-9){if(ox<-w||ox>w)continue}
    else{e=(-w-ox)/vx;f=(w-ox)/vx;if(e>f){n=e;e=f;f=n}if(e>a)a=e;if(f<b)b=f;if(a>b)continue}
    if(vz>-1e-9&&vz<1e-9){if(oz<-d||oz>d)continue}
    else{e=(-d-oz)/vz;f=(d-oz)/vz;if(e>f){n=e;e=f;f=n}if(e>a)a=e;if(f<b)b=f;if(a>b)continue}
    const oy=sy-q.k*oz,vy=dy-q.k*vz
    if(vy>-1e-9&&vy<1e-9){if(oy<q.y0||oy>q.y1)continue}
    else{e=(q.y0-oy)/vy;f=(q.y1-oy)/vy;if(e>f){n=e;e=f;f=n}if(e>a)a=e;if(f<b)b=f;if(a>b)continue}
    if(a<max)max=a>0?a:Math.min(max,b)
   }
   if(tx<tz){t=tx;tx+=ux;i+=si}else{t=tz;tz+=uz;j+=sj}
  }
  return this.groundRay(sx,sy,sz,dx,dy,dz,max)
 }
 groundRay(sx,sy,sz,dx,dy,dz,max){
  if(sy>this.top){
   if(dy>=0)return max
   const t=(this.top-sy)/dy
   if(t>=max)return max
  }
  // Step from grid line to grid line. Height is linear in between, apart
  // from one crease per cell, which the half-way sample catches.
  const step=Math.min(this.cx,this.cz)*.5
  let t0=0,h0=sy-this.at(sx,sz)
  if(h0<0)h0=0
  for(let t=0;t<max;){
   const gap=h0>40?h0*.55:step
   t=Math.min(max,t+Math.max(step,dy<0?Math.min(gap,step*4):gap))
   const h=sy+dy*t-this.at(sx+dx*t,sz+dz*t)
   if(h<0){
    let a=t0,b=t
    for(let n=0;n<9;n++){const m=(a+b)/2;if(sy+dy*m-this.at(sx+dx*m,sz+dz*m)<0)b=m;else a=m}
    return a
   }
   t0=t;h0=h
   if(dy>=0&&sy+dy*t>this.top)return max
  }
  return max
 }
 top_(q,x,z){
  if(!q.k)return q.y1
  let l=(z-q.z)*q.c+(x-q.x)*q.s,d=q.d*.5
  l=l<-d?-d:l>d?d:l
  return q.y1+q.k*l
 }
 under_(q,x,z){return q.k?q.y0+this.top_(q,x,z)-q.y1:q.y0}
 over(q,x,z,r){
  const X=x-q.x,Z=z-q.z
  return Math.abs(X*q.c-Z*q.s)<q.w*.5+r&&Math.abs(Z*q.c+X*q.s)<q.d*.5+r
 }
 // Highest support at or below 'from'. Used for spawns, exits and shadows.
 floor(x,z,from=1e9,r=0){
  let y=this.at(x,z)
  for(const q of this.near(x,z)){
   if(!this.over(q,x,z,r))continue
   const t=this.top_(q,x,z)
   if(t<=from&&t>y)y=t
  }
  return y
 }
 vacant(x,y,z,r,h){
  for(const q of this.near(x,z))if(this.over(q,x,z,r)&&y<this.top_(q,x,z)-.02&&y+h>this.under_(q,x,z))return false
  return true
 }
 step(game,body,r,h,dt){
  const {p,vel}=body,pilot=!!body.pilot,climb=pilot?1.45:CLIMB,hop=pilot?.62:1.25
  const ox=p.x,oz=p.z
  p.x+=vel.x*dt;p.z+=vel.z*dt
  if(p.x>this.x-r||p.x<r-this.x){p.x=clamp(p.x,r-this.x,this.x-r);vel.x=0}
  if(p.z>this.z-r||p.z<r-this.z){p.z=clamp(p.z,r-this.z,this.z-r);vel.z=0}
  // A face steeper than the climbing limit acts as a wall. Movement along
  // the face is kept, only the uphill share of it is lost.
  let g=this.at(p.x,p.z)
  const blocked=()=>g>p.y+.001&&g-p.y>Math.hypot(p.x-ox,p.z-oz)*climb+.002
  if(blocked()){
   const n=this.slope(p.x,p.z)
   if(n.m>.001){
    const a=n.x/n.m,b=n.z/n.m,u=(p.x-ox)*a+(p.z-oz)*b,q=vel.x*a+vel.z*b
    if(u>0){p.x-=a*u;p.z-=b*u}
    if(q>0){vel.x-=a*q;vel.z-=b*q}
    g=this.at(p.x,p.z)
   }
   if(blocked()){p.x=ox;p.z=oz;vel.x=vel.z=0;g=this.at(ox,oz)}
  }
  let close
  for(let pass=0;pass<3;pass++){
   let touch=false
   close=this.near(p.x,p.z)
   for(const q of close){
    if(p.y+h<=q.lo+.0001||p.y>=q.hi-.002)continue
    const X=p.x-q.x,Z=p.z-q.z,a=X*q.c-Z*q.s,b=Z*q.c+X*q.s
    const da=q.w*.5+r-Math.abs(a),db=q.d*.5+r-Math.abs(b)
    if(da<=0||db<=0)continue
    if(p.y>=this.top_(q,p.x,p.z)-hop||p.y+h<=this.under_(q,p.x,p.z)+.0001)continue
    const side=da<db,k=Math.sign(side?a:b)||1,nx=k*(side?q.c:q.s),nz=k*(side?-q.s:q.c),dep=(side?da:db)+.00001
    p.x+=nx*dep;p.z+=nz*dep
    const into=Math.min(0,nx*vel.x+nz*vel.z)
    vel.x-=nx*into;vel.z-=nz*into
    touch=true
   }
   if(!touch)break
  }
  g=this.at(p.x,p.z)
  let floor=g,ceiling=Infinity
  for(const q of this.near(p.x,p.z)){
   if(!this.over(q,p.x,p.z,r))continue
   const t=this.top_(q,p.x,p.z),u=this.under_(q,p.x,p.z)
   if(p.y>=t-hop-.002)floor=Math.max(floor,t)
   else if(p.y+h<=u+.35)ceiling=Math.min(ceiling,u-h)
  }
  p.y+=vel.y*dt
  if(p.y>ceiling){p.y=Math.max(floor,ceiling);vel.y=Math.min(0,vel.y)}
  // Follow the ground downhill instead of skipping off every crease.
  const hug=body.ground&&!body.air&&vel.y<=.01&&p.y-floor<Math.max(.12,Math.hypot(p.x-ox,p.z-oz)*1.35)
  if(p.y<=floor||hug){
   if(vel.y<-10&&(body===game.me||body===game.pilot)&&!body.pilot){game.emit('thud');game.shake=.27}
   p.y=floor;vel.y=Math.max(0,vel.y);body.ground=true
   if(floor===g){
    const n=this.slope(p.x,p.z)
    if(n.m>climb+.16){vel.x-=n.x/n.m*34*dt;vel.z-=n.z/n.m*34*dt}
   }
  }else body.ground=false
 }
 // Shafts with a moving floor. Standing on either landing starts the ride.
 lift(u,dt){
  const L=this.lifts.find(l=>Math.abs(u.p.x-l.x)<1.7&&Math.abs(u.p.z-l.z)<1.7)
  if(!L){u.ride=null;u.rested=0;return false}
  if(u.ride){
   const d=u.ride-u.p.y,s=Math.min(Math.abs(d),15*dt)*Math.sign(d)
   u.p.x+=(L.x-u.p.x)*Math.min(1,dt*6);u.p.z+=(L.z-u.p.z)*Math.min(1,dt*6)
   u.p.y+=s;u.vel.set(0,0,0);u.ground=true;u.air=u.jet=false
   if(Math.abs(d)<.02){u.p.y=u.ride;u.ride=null;u.rested=-1e9}
   return true
  }
  const end=Math.abs(u.p.y-L.y0)<.5?L.y1:Math.abs(u.p.y-L.y1)<.5?L.y0:null
  if(end===null||u.air||u.jet||!u.ground)return false
  u.rested=(u.rested||0)+dt
  if(u.rested>.75)u.ride=end
  return false
 }
}
