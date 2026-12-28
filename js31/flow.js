// Guidance for automatic pilots. Each destination owns a cost field over the
// real ground, so a machine dropped anywhere knows which way leads there.
// Steep faces may be jumped down but never climbed.
import {CLIMB} from './terrain.js'
const STEP=8,around=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]]
export class Flow{
 constructor(map){
  this.map=map;const s=this.site=map.site
  this.w=Math.floor(2*s.x/STEP);this.h=Math.floor(2*s.z/STEP);this.x0=-this.w*STEP/2;this.z0=-this.h*STEP/2
  const N=this.w*this.h
  this.y=new Float32Array(N);this.shut=new Uint8Array(N);this.wet=new Float32Array(N);this.roof=new Uint8Array(N)
  for(let j=0;j<this.h;j++)for(let i=0;i<this.w;i++){
   const k=j*this.w+i,x=this.cx(i),z=this.cz(j)
   let y=s.at(x,z)
   for(const q of s.near(x,z))if(q.nav&&s.over(q,x,z,-1.5))y=Math.max(y,s.top_(q,x,z))
   this.y[k]=y;this.wet[k]=y<s.sea?Math.min(1,(s.sea-y)/14):0
   this.roof[k]=+s.near(x,z).some(q=>s.over(q,x,z,0)&&s.under_(q,x,z)>y+17&&s.under_(q,x,z)<y+45)
   this.shut[k]=+(!s.vacant(x,y+1.35,z,3.75,16.4)||Math.abs(x)>s.x-12||Math.abs(z)>s.z-12)
  }
  // Whether the true ground between neighbours can be climbed that way.
  this.steep=new Uint8Array(N*8)
  for(let k=0;k<N;k++)if(!this.shut[k]){
   const i=k%this.w,j=(k-i)/this.w,x=this.cx(i),z=this.cz(j)
   for(let t=0;t<8;t++){
    const [a,b,l]=around[t],p=i+a,q=j+b
    if(p<0||q<0||p>=this.w||q>=this.h)continue
    const n=q*this.w+p
    if((this.y[n]-this.y[k])/(l*STEP)>CLIMB*.9){this.steep[k*8+t]=1;continue}
    if(Math.abs(this.y[k]-s.at(x,z))>1||Math.abs(this.y[n]-s.at(x+a*STEP,z+b*STEP))>1)continue
    for(const o of [0,-3,3]){
     // Check a corridor as wide as the machine, not just its centre line.
     const X=x-b/l*o,Z=z+a/l*o
     let y=s.at(X,Z)
     for(let u=1;u<=5;u++){const e=s.at(X+a*STEP*u/5,Z+b*STEP*u/5);if((e-y)/(l*STEP/5)>.84){this.steep[k*8+t]=1;break}y=e}
     if(this.steep[k*8+t])break
    }
   }
  }
  this.fields=new Map()
 }
 cx(i){return this.x0+(i+.5)*STEP}
 cz(j){return this.z0+(j+.5)*STEP}
 cell(x,z){
  const i=Math.floor((x-this.x0)/STEP),j=Math.floor((z-this.z0)/STEP)
  return i<0||j<0||i>=this.w||j>=this.h?-1:j*this.w+i
 }
 // Nearest open cell, for a target or a machine parked against a wall.
 open(x,z,cost=null){
  const i=Math.floor((x-this.x0)/STEP),j=Math.floor((z-this.z0)/STEP)
  let best=-1,d=1e9
  for(let r=0;r<7&&best<0;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
   if(Math.max(Math.abs(a),Math.abs(b))!==r)continue
   const p=i+a,q=j+b
   if(p<0||q<0||p>=this.w||q>=this.h)continue
   const k=q*this.w+p
   if(this.shut[k]||cost&&cost[k]===Infinity)continue
   const e=a*a+b*b
   if(e<d){d=e;best=k}
  }
  return best
 }
 to(p){
  const key=p.x.toFixed(0)+'/'+p.z.toFixed(0)
  if(this.fields.has(key))return this.fields.get(key)
  const cost=new Float64Array(this.w*this.h).fill(Infinity),start=this.open(p.x,p.z)
  this.fields.set(key,cost)
  if(start<0)return cost
  // Binary heap of (cost, cell).
  const hk=[],hv=[]
  const push=(v,k)=>{let i=hk.length;hk.push(k);hv.push(v);while(i){const q=(i-1)>>1;if(hv[q]<=v)break;hk[i]=hk[q];hv[i]=hv[q];i=q}hk[i]=k;hv[i]=v}
  const pop=()=>{
   const k=hk[0],v=hv[0],a=hk.pop(),b=hv.pop(),n=hk.length
   if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hv[c+1]<hv[c])c++;if(hv[c]>=b)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=a;hv[i]=b}
   return [v,k]
  }
  cost[start]=0;push(0,start)
  while(hk.length){
   const [v,k]=pop()
   if(v>cost[k])continue
   const i=k%this.w,j=(k-i)/this.w
   for(let t=0;t<8;t++){
    const [a,b,l]=around[t],p=i+a,q=j+b
    if(p<0||q<0||p>=this.w||q>=this.h)continue
    const n=q*this.w+p
    if(this.shut[n])continue
    if(a&&b&&(this.shut[k+a]||this.shut[k+b*this.w]))continue
    // Walking from n to k.
    const d=l*STEP,rise=(this.y[k]-this.y[n])/d
    if(this.steep[n*8+(t^1^(t>3?2:0))])continue
    let near=0
    for(let e=0;e<8;e++){const m=n+around[e][0]+around[e][1]*this.w;if(m>=0&&m<this.shut.length)near+=this.shut[m]||this.steep[n*8+e]}
    const c=v+d*(1+Math.max(0,rise)*1.3+(rise<-1.1?.8:0)+this.wet[n]*.42+this.roof[n]*.6+near*.06)
    if(c<cost[n]){cost[n]=c;push(c,n)}
   }
  }
  return cost
 }
 // Follow the slope of the field as far as a straight walk allows.
 next(from,p){
  const cost=this.to(p)
  let k=this.cell(from.x,from.z)
  if(k<0||this.shut[k]||cost[k]===Infinity)k=this.open(from.x,from.z,cost)
  if(k<0)return p
  const first=k
  let to=k
  for(let n=0;n<9;n++){
   const i=k%this.w,j=(k-i)/this.w
   let best=cost[k],go=-1
   for(let t=0;t<8;t++){
    const [a,b]=around[t],u=i+a,w=j+b
    if(u<0||w<0||u>=this.w||w>=this.h)continue
    const m=w*this.w+u
    if(cost[m]>=best||this.shut[m]||a&&b&&(this.shut[k+a]||this.shut[k+b*this.w]))continue
    if(this.steep[k*8+t])continue
    best=cost[m];go=m
   }
   if(go<0)return p
   k=go
   if(n>1&&!this.straight(first,k))break
   to=k
  }
  const i=to%this.w
  return {x:this.cx(i),z:this.cz((to-i)/this.w),climb:this.y[to]-this.y[first]}
 }
 straight(a,b){
  const ax=a%this.w,az=(a-ax)/this.w,bx=b%this.w,bz=(b-bx)/this.w,n=2*Math.max(Math.abs(ax-bx),Math.abs(az-bz))
  let i=ax,j=az
  for(let t=1;t<=n;t++){
   const p=Math.round(ax+(bx-ax)*t/n),q=Math.round(az+(bz-az)*t/n)
   if(p===i&&q===j)continue
   const k=q*this.w+p,d=around.findIndex(([u,w])=>u===p-i&&w===q-j)
   if(this.shut[k]||d<0||this.steep[(j*this.w+i)*8+d])return false
   if(d>3&&(this.shut[j*this.w+p]||this.shut[q*this.w+i]))return false
   i=p;j=q
  }
  return true
 }
}
