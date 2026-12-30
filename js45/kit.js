// Architecture for the rebuilt fields. Every wall, floor and stair is one
// record that both the renderer and the collision survey read.
import {turn,local,world,Site} from './terrain.js'
import {seed} from './parts.js'
const ink=0x26323b,steel=0x5a6972,alum=0xa9b3b4,amber=0xffae3d,mint=0x7dffc0
export function crosses(a,b,gap=0){
 const x=a.x-b.x,z=a.z-b.z
 for(const q of [a,b])for(const [c,s] of [[q.c,-q.s],[q.s,q.c]]){
  const span=o=>(o.w*Math.abs(c*o.c-s*o.s)+o.d*Math.abs(s*o.c+c*o.s))*.5
  if(Math.abs(x*c+z*s)>=span(a)+span(b)+gap)return false
 }
 return true
}
export const relaxed=points=>{
 for(let t=0;t<2;t++){
  const out=[points[0]]
  for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];for(const w of [.25,.75])out.push({x:a.x*(1-w)+b.x*w,z:a.z*(1-w)+b.z*w})}
  points=[...out,points.at(-1)]
 }
 return points
}
const segment=(a,b,w)=>turn({x:(a.x+b.x)/2,z:(a.z+b.z)/2,w,d:Math.hypot(b.x-a.x,b.z-a.z)+.1},Math.atan2(b.x-a.x,b.z-a.z))
export class Plan{
 constructor(meta,ground){
  Object.assign(this,meta)
  this.site=new Site({x:meta.x,z:meta.z,cell:meta.cell,sea:meta.sea??-1e4,height:ground})
  // parts: drawn boxes. boxes: whole buildings. halls: walk-in buildings.
  Object.assign(this,{parts:[],boxes:[],props:[],roads:[],lanes:[],signs:[],halls:[],doors:[],keep:[],zones:[],bases:[],perches:[],deco:[],relays:[],
   tunnels:[],vaults:[],entries:[],decks:[],structures:[]})
  this.rand=seed(4099+meta.index*977)
 }
 put(o){
  const q=turn({...o},o.yaw||0)
  if(q.draw!==false)this.parts.push(q)
  if(q.solid!==false)this.site.add(q)
  return q
 }
 road(width,list,{kind='road',curve=true,grade=true,lift=0,blend=18,ends=null}={}){
  const nodes=list.map(([x,z])=>({x,z})),points=curve?relaxed(nodes):nodes
  if(grade)this.site.grade(points,width+4,blend,lift,ends)
  this.roads.push({points,width,kind})
  for(let i=1;i<points.length;i++)this.lanes.push(segment(points[i-1],points[i],width))
  return points
 }
 reserve(x,z,w,d,yaw=0){const q=turn({x,z,w,d},yaw);this.keep.push(q);return q}
 zone(x,z,y,blend=26){
  this.site.flatten(x,z,41,y,blend)
  this.zones.push({x,z,y,key:'ABC'[this.zones.length]});this.reserve(x,z,78,78)
 }
 base(x,z,yaw,y){
  const q=turn({x,z,w:132,d:84},yaw)
  this.site.flattenBox(q,y,40,6);this.bases.push({...q,y});this.keep.push(q)
 }
 free(q,gap=5){
  if(Math.abs(q.x)+q.w*.5>this.x-22||Math.abs(q.z)+q.d*.5>this.z-22)return false
  return !this.keep.some(o=>crosses(q,o,1))&&!this.boxes.some(o=>crosses(q,o,gap))&&!this.lanes.some(o=>crosses(q,o,1.6))
 }
 // Lowest ground under a footprint, and how uneven that ground is.
 bed(q){
  let lo=1e9,hi=-1e9
  for(const a of [-1,-.5,0,.5,1])for(const b of [-1,-.5,0,.5,1]){
   const p=world(q,a*q.w*.5,b*q.d*.5),h=this.site.at(p.x,p.z)
   lo=Math.min(lo,h);hi=Math.max(hi,h)
  }
  return {lo,hi}
 }
 // A sealed building. The scenery pass dresses it according to its kind.
 block(kind,x,z,w,d,h,yaw=0,extra={}){
  const q=turn({kind,x,z,w,d,h,...extra},yaw),{lo,hi}=this.bed(q)
  q.y=extra.y??lo;q.top=q.y+h
  this.boxes.push(q)
  this.site.add({x,z,w,d,yaw,y0:q.y-9,y1:q.top})
  return q
 }
 // Fill the strips beside the roads with buildings of mixed size.
 line(trials,sizes,pick,test=()=>true,gap=6){
  const r=this.rand
  for(let i=0;i<trials;i++){
   const street=this.lanes[Math.floor(r()*this.lanes.length)]
   const [kind,w,d,h]=pick(r,sizes)
   const p=world(street,(r()<.5?1:-1)*(street.w*.5+w*.5+3+r()*6),(r()-.5)*street.d)
   const q=turn({x:p.x,z:p.z,w,d},street.yaw+(r()-.5)*.14)
   if(!test(q)||!this.free(q,gap))continue
   const {lo,hi}=this.bed(q)
   if(hi-lo>(kind==='home'?2.6:7))continue
   this.block(kind,q.x,q.z,w,d,h,q.yaw)
  }
 }
 finish(){
  for(const z of this.zones)this.site.flatten(z.x,z.z,36,z.y,9)
  this.site.seal()
  for(const z of this.zones)z.y=this.site.at(z.x,z.z)
  for(const b of this.bases)b.y=this.site.at(b.x,b.z)
  return this
 }
}
const quiet=c=>{const f=k=>Math.round((c>>k&255)*.35+(k?96:92)*.65);return f(16)<<16|f(8)<<8|f(0)}
// Pads must be levelled before anything is measured against the ground.
export const pad=(P,x,z,w,d,yaw,y,blend=12)=>P.site.flattenBox(turn({x,z,w,d},yaw),y??P.site.at(x,z),blend)

// Offices, schools and flats that a pilot can walk through. Windows are real
// openings, so an AT-2 can be fired from any floor or from the roof.
export function house(P,o){
 const {x,z,yaw=0,w,d,floors=3,fh=4.2,skin=0xc9c3b4,trim=0x6d7470,name='',doors='fblr',rooms=true,open=false,key='cement',n=1,flag=true}=o
 const band=quiet(trim)
 const q=turn({x,z,w,d,kind:'house',name,floors,fh,skin,trim,open},yaw),r=seed(911+n*131+Math.round(x*3+z))
 const y=q.y=P.site.at(x,z)+.16,H=floors*fh
 q.h=q.top=y+H;q.h=H
 P.boxes.push(q);P.halls.push(q);P.keep.push(turn({x,z,w:w+7,d:d+7},yaw))
 const put=(lx,lz,sw,sd,y0,y1,e={})=>{const p=world(q,lx,lz);return P.put({x:p.x,z:p.z,w:sw,d:sd,y0:y+y0,y1:y+y1,yaw,key,color:skin,...e})}
 const T=.36,near={near:q}
 put(0,0,w+1.2,d+1.2,-5,0,{color:0x8d8f8a})
 const nx=Math.max(3,Math.round(w/5)),nz=Math.max(2,Math.round(d/5))
 // One facade: piers, sills, heads and the occasional boarded window.
 const side=(tag,len,bays,place)=>{
  const bay=len/bays,gate=new Set()
  if(doors.includes(tag)){
   gate.add(Math.floor(bays/2))
   if(bays>7){gate.add(1);gate.add(bays-2)}
  }
  for(let f=0;f<floors;f++){
   const b=f*fh
   if(open){
    // Parking decks: a low parapet and columns, nothing else.
    for(let i=0;i<=bays;i++)place(-len/2+i*bay,.8,b,b+fh-.3,T+.25)
    let from=0
    for(let i=0;i<=bays;i++)if(i===bays||!f&&gate.has(i)){if(i>from)place(-len/2+(from+i)*bay/2,(i-from)*bay,b,b+.95,T);from=i+1}
    continue
   }
   place(0,len,b+2.95,b+fh,T)
   let from=0
   for(let i=0;i<=bays;i++)if(i===bays||!f&&gate.has(i)){if(i>from)place(-len/2+(from+i)*bay/2,(i-from)*bay,b,b+1.02,T);from=i+1}
   for(let i=0;i<=bays;i++)place(-len/2+i*bay+(i?i===bays?-.45:0:.45),i&&i<bays?1.35:.9,b+(i===0||i===bays?0:0),b+2.95,T)
   for(let i=0;i<bays;i++){
    if(!f&&gate.has(i))continue
    const u=-len/2+(i+.5)*bay,k=r()
    if(k<.13)place(u,bay-1.3,b+1.02,b+2.95,.14,{color:k<.05?0x6b5a44:0x596266,key:k<.05?'steel':'panel'})
    else place(u,.09,b+1.02,b+2.95,.1,{solid:false,color:ink,key:'steel',near:q})
   }
  }
  if(flag)for(const i of gate){
   const u=-len/2+(i+.5)*bay
   place(u,bay-1.1,2.8,3.02,.9,{solid:false,color:mint,key:'light'})
   place(u,bay+.6,3.05,3.3,2.6,{color:trim,key:'steel'})
   const p=place(u,.01,0,.01,.01,{solid:false,draw:false})
   P.doors.push({x:p.x,z:p.z,y,name,hall:q})
  }
 }
 side('f',w,nx,(u,len,y0,y1,t,e)=>put(u,d/2-T/2,len,t,y0,y1,e))
 side('b',w,nx,(u,len,y0,y1,t,e)=>put(-u,-d/2+T/2,len,t,y0,y1,e))
 side('r',d-2*T,nz,(u,len,y0,y1,t,e)=>put(w/2-T/2,-u,t,len,y0,y1,e))
 side('l',d-2*T,nz,(u,len,y0,y1,t,e)=>put(-w/2+T/2,u,t,len,y0,y1,e))
 // Stacked flights along the rear wall. The well above each flight is open.
 const L=6.9,a=-w/2+3.1,zs=-d/2+T+1.45,W=2.7
 const slab=(b,hole,e={})=>{
  const X0=-w/2+.05,X1=w/2-.05,Z0=-d/2+.05,Z1=d/2-.05
  if(!hole){put(0,0,w-.1,d-.1,b-.3,b,e);return}
  const h0=a+1.05,h1=a+L,k0=zs-W/2,k1=zs+W/2
  const rect=(l,r2,f,g)=>r2-l>.05&&g-f>.05&&put((l+r2)/2,(f+g)/2,r2-l,g-f,b-.3,b,e)
  rect(X0,X1,k1,Z1);rect(X0,X1,Z0,k0);rect(X0,h0,k0,k1);rect(h1,X1,k0,k1)
  put((h0+h1)/2,k1+.06,h1-h0,.1,b,b+1.02,{...near,color:steel,key:'steel'})
  put(h0-.05,zs,.1,W,b,b+1.02,{...near,color:steel,key:'steel'})
 }
 for(let f=0;f<floors;f++){
  const b=f*fh,p=world(q,a+L/2,zs)
  P.put({x:p.x,z:p.z,w:W-.1,d:L,yaw:yaw+Math.PI/2,k:fh/L,y0:y+b+fh/2-.42,y1:y+b+fh/2,key:'cement',color:0x9a9a94,near:q})
  for(let i=0;i<14;i++)put(a+(i+.5)*L/14,zs,L/14+.04,W-.14,b+(i+.1)*fh/14,b+(i+1)*fh/14,{...near,solid:false,color:i%2?0x8e8f8a:0xa5a59e})
  slab(b+fh,true,f===floors-1?{color:0x9b9c95}:{...near,color:0xa7a69d,key:'pavers'})
 }
 slab(.02,false,{...near,color:0x8f908a,key:'pavers',solid:false})
 // Corridor, rooms and furniture. Interiors only draw at close range.
 if(!open)for(let f=0;f<floors;f++){
  const b=f*fh,zc=-d/2+6.7,deep=d/2-T-zc
  if(rooms&&d>=14&&!(f===0&&o.lobby)){
   const bay=w/nx
   for(let i=0;i<nx;i++){
    const u=-w/2+(i+.5)*bay,gap=i%2===1
    if(gap){for(const s of [-1,1])put(u+s*(bay/4+.42),zc,bay/2-.84,.18,b,b+fh-.3,{...near,color:0xb7b6aa});put(u,zc,1.7,.18,b+2.35,b+fh-.3,{...near,color:0xb7b6aa})}
    else put(u,zc,bay,.18,b,b+fh-.3,{...near,color:0xb7b6aa})
   }
   for(let i=2;i<nx-1;i+=2+(r()<.4?1:0))put(-w/2+i*bay,zc+deep/2,.18,deep-.1,b,b+fh-.3,{...near,color:0xa9aaa1})
  }
  const count=Math.round(w*d/62)
  for(let i=0;i<count;i++){
   const fx=(r()-.5)*(w-5),fz=zc+1.4+r()*Math.max(1,deep-2.8),k=r()
   if(d<14&&fz<zs+2.4)continue
   const part=(w1,d1,y0,y1,color,key='steel',x1=0,z1=0)=>put(fx+x1,fz+z1,w1,d1,b+y0,b+y1,{...near,solid:false,color,key})
   if(k<.45){ // Desk, pedestal and a dead monitor.
    put(fx,fz,1.7,.85,b,b+.78,{...near,draw:false})
    part(1.7,.85,.72,.78,0x9a8a70);part(.42,.75,0,.72,0x6f7a7c,'panel',-.6);part(.05,.75,0,.72,0x6f7a7c,'steel',.8)
    if(k<.3){part(.62,.06,.9,1.3,0x1a2226,'steel',.1,-.18);part(.2,.16,.78,.92,0x2a3338,'steel',.1,-.18)}
    part(.5,.5,.42,.5,0x35525c,'steel',.1,.85);part(.5,.07,.5,.95,0x35525c,'steel',.1,1.08);part(.08,.08,0,.42,0x20282c,'steel',.1,.85)
   }else if(k<.65){ // Shelving with what was left on it.
    put(fx,fz,.55,2.1,b,b+1.95,{...near,draw:false})
    for(const e of [-1,1])part(.55,.05,0,1.95,0x77827f,'steel',0,e*1.02)
    for(let j=0;j<4;j++){part(.52,2.04,.06+j*.6,.1+j*.6,0x8b9694);if((i+j)%3)part(.36,.5+((i*7+j*3)%5)*.24,.1+j*.6,.38+j*.6,[0x8a5a3c,0x4f6a72,0xa79b7c][(i+j)%3],'steel',0,((i*5+j)%5-2)*.2)}
   }else if(k<.85){ // Crates.
    put(fx,fz,1.1,1.1,b,b+1.05,{...near,color:0xa8875a});part(1.14,.12,.2,.32,0x6f5636,'steel',0,.5);part(1.14,.12,.72,.84,0x6f5636,'steel',0,.5);part(.12,1.14,.45,.57,0x6f5636,'steel',.5)
    if(k<.72)put(fx+.15,fz-.1,.8,.8,b+1.05,b+1.7,{...near,color:0x96764a})
   }else{ // Benches.
    put(fx,fz,2.2,.7,b,b+.46,{...near,draw:false});part(2.2,.62,.38,.46,0x4a6b74);part(2.2,.08,.5,.9,0x4a6b74,'steel',0,-.3)
    for(const e of [-1,1])part(.08,.5,0,.38,0x20282c,'steel',e*.9)
   }
  }
  for(let i=0;i<nx;i+=2)put(-w/2+(i+.5)*w/nx,zc-1.7,1.5,.2,b+fh-.42,b+fh-.32,{...near,solid:false,color:r()<.35?0x4a5253:0xe8f4e6,key:'light'})
 }
 else for(let f=0;f<floors;f++)for(let i=0;i<Math.round(w/7);i++)if(r()<.62)
  P.props.push({kind:'car',...world(q,(i+.7)*7-w/2,d/2-4+(r()-.5)),y:y+f*fh,yaw:yaw+(r()<.5?0:Math.PI),tone:Math.floor(r()*5),near:q})
 if(!open){
  // A monitoring console at the quiet end of the top corridor.
  const b=(floors-1)*fh,lx=w/2-1.3,lz=-d/2+1.5,p=world(q,lx-1.5,lz)
  put(lx,lz,1,1.7,b,b+1.05,{...near,color:0x3e4d53,key:'steel'});put(lx-.12,lz,.7,1.4,b+1.05,b+1.1,{...near,solid:false,color:0x8df5d6,key:'light'})
  put(lx+.5,lz,.12,2.2,b+1.3,b+2.5,{...near,color:0x1d2a30,key:'steel'});put(lx+.42,lz,.06,2,b+1.4,b+2.4,{...near,solid:false,color:0x5fd8c0,key:'light'})
  P.relays.push({x:p.x,z:p.z,y:y+b,name})
 }
 // Roof: parapet, plant and a clear strip for a prone shooter.
 for(const s of [-1,1]){put(0,s*(d/2-.2),w,.34,H,H+1.02);put(s*(w/2-.2),0,.34,d-.7,H,H+1.02)}
 put(w*.24,d*.12,4.2,3,H,H+2.4,{color:0x8e979a,key:'panel'})
 put(w*.24,d*.12,3.4,2.2,H+2.4,H+2.62,{color:ink,key:'steel',solid:false})
 put(-w*.02,d*.2,2.4,2.4,H,H+1.5,{color:alum,key:'panel'})
 for(let f=1;f<=floors;f++)for(const s of [-1,1]){
  put(0,s*(d/2+.09),w+.3,.2,f*fh-.34,f*fh-.02,{solid:false,color:f===floors?trim:band,key:'steel'})
  put(s*(w/2+.09),0,.2,d+.3,f*fh-.34,f*fh-.02,{solid:false,color:f===floors?trim:band,key:'steel'})
 }
 if(name){
  const sw=Math.min(w*.6,name.length*2.6+2)
  P.signs.push({...world(q,0,d/2+.36),y:y+H-1.2,w:sw,h:2.3,yaw,text:name})
  P.signs.push({...world(q,0,-d/2-.36),y:y+H-1.2,w:sw,h:2.3,yaw:yaw+Math.PI,text:name})
 }
 return q
}
// Sheds tall enough for an 18 m machine. 'gates' lists open sides.
export function shed(P,o){
 const {x,z,yaw=0,w,d,h=30,gates='fb',gw=30,gh=24,skin=0x8d9a9c,trim=0xc77b34,name='',catwalk=true,key='panel'}=o
 const q=turn({x,z,w,d,h,kind:'shed',name,skin,trim,gates,gw},yaw)
 const y=q.y=P.site.at(x,z);q.top=y+h
 P.boxes.push(q);P.keep.push(turn({x,z,w:w+(/[lr]/.test(gates)?26:8),d:d+(/[fb]/.test(gates)?26:8)},yaw))
 q.open=true
 const put=(lx,lz,sw,sd,y0,y1,e={})=>{const p=world(q,lx,lz);return P.put({x:p.x,z:p.z,w:sw,d:sd,y0:y+y0,y1:y+y1,yaw,key,color:skin,...e})}
 const T=1.1
 const face=(tag,len,place)=>{
  if(!gates.includes(tag)){place(0,len,-4,h);place(0,len+.1,h*.62,h*.66,{solid:false,color:trim,key:'steel'},T+.2);return}
  const s=(len-gw)/2
  for(const k of [-1,1]){
   place(k*(gw/2+s/2),s,-4,h)
   place(k*(gw/2+.7),1.5,-.5,gh+1.4,{color:trim,key:'steel'},T+1.1)
   for(let i=0;i<6;i++)place(k*(gw/2+.7),1.56,i*3.4+.5,i*3.4+2,{solid:false,color:ink,key:'steel'},T+1.16)
  }
  place(0,gw,gh,h)
  place(0,gw+3,gh,gh+1.5,{color:trim,key:'steel'},T+1.1)
  place(0,gw-6,gh-.35,gh-.1,{solid:false,color:0xffe3ad,key:'light'},T+.5)
 }
 face('f',w,(u,l,y0,y1,e,t=T)=>put(u,d/2-T/2,l,t,y0,y1,e))
 face('b',w,(u,l,y0,y1,e,t=T)=>put(u,-d/2+T/2,l,t,y0,y1,e))
 face('r',d-2*T,(u,l,y0,y1,e,t=T)=>put(w/2-T/2,u,t,l,y0,y1,e))
 face('l',d-2*T,(u,l,y0,y1,e,t=T)=>put(-w/2+T/2,u,t,l,y0,y1,e))
 put(0,0,w+1.4,d+1.4,h-1,h+.1,{color:0x6d787c})
 put(0,0,w-.4,d-.4,-3,.06,{key:'cement',color:0x93938d,solid:false})
 for(let i=1;i<Math.round(d/14);i++){
  const u=-d/2+i*d/Math.round(d/14)
  put(0,u,w-2,.9,h-3.2,h-1,{solid:false,color:steel,key:'steel'})
  for(const s of [-1,1]){
   put(s*(w/2-1.7),u,1.3,1.4,0,h-3,{color:steel,key:'steel'})
   put(s*w*.22,u,5,.7,h-3.6,h-3.3,{solid:false,color:0xf3e7c4,key:'light'})
  }
  put(0,u,w*.5,3,h+.1,h+1.5,{solid:false,color:alum,key:'panel'})
 }
 for(const s of [-1,1])for(const lane of [gw/2-2.2])if(/[fb]/.test(gates))put(s*lane,0,.4,d-3,.02,.09,{solid:false,color:amber,key:'steel'})
 // Side gallery with its own stairs: a firing step for a pilot on foot.
 if(catwalk){
  const cy=9,L=15,cw=3.2,cx=w/2-T-cw/2-1.8
  for(const s of [-1,1]){
   put(s*cx,0,cw,d-2*T-L*0-6,cy-.3,cy,{color:0x59666b,key:'steel'})
   put(s*(cx-cw/2+.08),0,.1,d-2*T-6,cy,cy+1.02,{color:amber,key:'steel'})
   for(let i=-2;i<=2;i++)put(s*(cx-cw/2+.35),i*(d-12)/4,.4,.4,0,cy-.3,{color:steel,key:'steel'})
   const p=world(q,s*(cx-cw/2-1.3),-s*(d/2-T-5-L/2))
   P.put({x:p.x,z:p.z,w:2.2,d:L,yaw,k:s*cy/L,y0:y+cy/2-.35,y1:y+cy/2,key:'steel',color:0x6f7d82})
   put(s*(cx-1.2),-s*(d/2-T-5-L-1.1),cw+2.4,2.2,cy-.3,cy,{color:0x59666b,key:'steel'})
  }
 }
 if(name)for(const [s,t] of [[1,0],[-1,Math.PI]])P.signs.push({...world(q,0,s*(d/2+.95)),y:y+(gates.includes(s>0?'f':'b')?(gh+h)/2+.6:h*.8),w:Math.min(w*.55,name.length*4.2+4),h:3.6,yaw:yaw+t,text:name,bg:'#26343c'})
 return q
}
// Shipping containers, stacked to chest or head height of a machine.
export function stack(P,x,z,yaw,nx,ny,nz){
 const hue=[0x9b4a33,0x46708a,0xc98a3c,0x59696d,0x7d8c74,0xa7a39a],r=P.rand,q=turn({x,z,w:nx*12.4,d:nz*3},yaw)
 const y=P.bed(q).lo
 const box={kind:'cargo',...q,y,h:ny*2.9,top:y+ny*2.9,drawn:true}
 P.boxes.push(box)
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const top=Math.max(1,ny-(r()<.3?1:0)-(r()<.12?1:0)),p=world(q,(i-(nx-1)/2)*12.4,(j-(nz-1)/2)*3)
  P.site.add({x:p.x,z:p.z,w:12.2,d:2.85,yaw,y0:y-2,y1:y+top*2.9})
  for(let k=0;k<top;k++)P.parts.push(turn({x:p.x,z:p.z,w:12.1,d:2.6,y0:y+k*2.9+.03,y1:y+k*2.9+2.85,key:'panel',color:hue[Math.floor(r()*6)]},yaw+(r()-.5)*.012))
 }
 return box
}
export function lift(P,x,z,y0,y1,plate=3.6){
 P.site.lifts.push({x,z,y0,y1})
 P.put({x,z,w:plate,d:plate,y0:y1-.22,y1,key:'steel',color:0x5b6c70})
 for(const y of [y0,y1]){
  P.put({x,z,w:3,d:3,y0:y+.01,y1:y+.05,key:'light',color:mint,solid:false})
  P.put({x,z,w:2.5,d:2.5,y0:y+.02,y1:y+.07,key:'steel',color:0x23393a,solid:false})
 }
 for(const a of [-1,1])for(const b of [-1,1])P.put({x:x+a*1.75,z:z+b*1.75,w:.2,d:.2,y0,y1:y1+2.6,key:'steel',color:0x8a979a,solid:false})
 for(let y=y0+4;y<y1;y+=5)for(const a of [-1,1]){
  P.put({x:x+a*1.75,z,w:.12,d:3.5,y0:y,y1:y+.14,key:'steel',color:0x8a979a,solid:false})
  P.put({x,z:z+a*1.75,w:3.5,d:.12,y0:y,y1:y+.14,key:'steel',color:0x8a979a,solid:false})
 }
 P.doors.push({x,z,y:y0,name:'昇降機'})
}
