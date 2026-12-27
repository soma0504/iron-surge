// The data vault: a windowless block only a pilot can enter. One plan, in cells of
// four metres, feeds the walls, the way-finding of the computer pilots and the
// floor plan on the radar. Rows run from the back (0) to the front, columns from left to right.
import {turn,local,world} from './terrain.js'
export const CELL=4,NX=13,NZ=10,FH=4.4,WIDE=NX*CELL,DEEP=NZ*CELL,HIGH=2*FH+1.2
// [floor, axis, line, from, to, doorways...]  h: along a row line, v: along a column line.
const WALLS=[
 // ground floor, west wing
 [0,'h',1,0,4,3],[0,'v',1,0,1],[0,'v',4,0,1],
 [0,'v',2,1,3],[0,'h',4,0,4,0],[0,'v',4,1,4,2],
 [0,'h',7,0,4,2],[0,'v',4,4,7,6],[0,'v',2,5,7],
 [0,'v',4,7,10,9],[0,'v',2,8,10],
 // back corridor and the solid plinth under the core
 [0,'h',2,4,9,7],[0,'v',6,0,2,1],[0,'v',9,0,3,0],
 [0,'v',5,3,7],[0,'v',8,3,7],[0,'h',3,5,8],[0,'h',7,5,8],
 // lobby
 [0,'h',8,4,9,8],[0,'v',7,8,10,8],
 // east wing
 [0,'h',3,9,13,12],[0,'v',11,0,2],[0,'v',9,3,6,4],[0,'v',11,3,5],
 [0,'h',6,9,13,9],[0,'v',9,6,9,6],[0,'v',10,7,9],[0,'h',7,10,12],
 [0,'h',9,9,13,9],[0,'v',9,9,10],[0,'v',12,9,10],
 // upper floor: west
 [1,'h',1,0,4,0],[1,'v',4,0,1],
 [1,'v',2,1,4,3],[1,'h',4,0,4,3],[1,'v',2,5,7],[1,'h',7,0,4,2],[1,'v',2,8,10,9],
 [1,'v',4,1,8],[1,'v',4,8,10,8],
 // upper floor: the core and the passage round it
 [1,'v',5,3,7,6],[1,'v',8,3,7,3],[1,'h',3,5,8],[1,'h',7,5,8],
 [1,'v',6,0,3,0],[1,'v',7,7,10,9],[1,'h',2,7,9,8],[1,'h',8,4,6,5],
 // upper floor: east
 [1,'h',9,9,13,12],[1,'v',9,9,10],[1,'v',11,6,9,7],[1,'h',6,9,13,9],
 [1,'v',11,3,5],[1,'h',3,9,13,10,12],[1,'v',11,0,3,0],[1,'v',9,3,9],[1,'v',9,0,3,2]
]
// Ways in: wall, cell and the direction in which one steps out.
export const DOORS=[
 {side:'f',cell:[5,9],out:[0,1],name:'正面'},
 {side:'l',cell:[0,5],out:[-1,0],name:'左'},
 {side:'r',cell:[12,1],out:[1,0],name:'右'},
 {side:'b',cell:[9,0],out:[0,-1],name:'裏'}
]
// Flights: foot, the two cells of the ramp, and the landing upstairs.
export const STAIRS=[
 {foot:[3,0],run:[[2,0],[1,0]],top:[0,0]},
 {foot:[9,9],run:[[10,9],[11,9]],top:[12,9]}
]
export const CORE={x:0,z:0,floor:1}
export const SENTRIES=[
 {at:[4,7],floor:0,look:[1,0]},   // the corner of the ring, by the way in from the lobby
 {at:[4,2],floor:1,look:[0,1]},   // down the passage to the west door of the core
 {at:[8,8],floor:1,look:[0,-1]},  // up the passage to the east door
 {at:[9,6],floor:0,look:[0,1]},   // the hall before the stairs at the front
 {at:[3,6],floor:1,look:[0,-1]}   // the west rooms beyond the stairs at the back
]
const key=(f,i,j)=>f*NX*NZ+j*NX+i
export const spot=(i,j)=>({x:(i+.5)*CELL-WIDE/2,z:(j+.5)*CELL-DEEP/2})
const solid=(f,i,j)=>!f&&i>=5&&i<8&&j>=3&&j<7||!f&&(i===0&&!j||i===12&&j===9)
const open=(f,i,j)=>f&&STAIRS.some(s=>s.run.some(([a,b])=>a===i&&b===j))
// Which steps between neighbouring cells a wall forbids.
const shut=new Set()
for(const [f,axis,line,a,b,...gaps] of WALLS)for(let k=a;k<b;k++)if(!gaps.includes(k)){
 const [i,j,p,q]=axis==='h'?[k,line-1,k,line]:[line-1,k,line,k]
 shut.add(key(f,i,j)+'/'+key(f,p,q))
}
shut.add(key(1,6,4)+'/'+key(1,6,5)) // the core itself stands between these two
export const links=new Map()
{
 const join=(a,b)=>{for(const [p,q] of [[a,b],[b,a]]){if(!links.has(p))links.set(p,[]);links.get(p).push(q)}}
 const on=(f,i,j)=>i>=0&&j>=0&&i<NX&&j<NZ&&!solid(f,i,j)&&!open(f,i,j)
 const flight=(i,j)=>STAIRS.some(s=>s.run.some(([a,b])=>a===i&&b===j))
 for(const f of [0,1])for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  if(!on(f,i,j)||!f&&flight(i,j))continue
  for(const [p,q] of [[i+1,j],[i,j+1]]){
   if(!on(f,p,q)||!f&&flight(p,q)||shut.has(key(f,i,j)+'/'+key(f,p,q)))continue
   join(key(f,i,j),key(f,p,q))
  }
 }
 for(const s of STAIRS){
  const chain=[key(0,...s.foot),...s.run.map(c=>key(0,...c)),key(1,...s.top)]
  for(let n=1;n<chain.length;n++)join(chain[n-1],chain[n])
 }
}
export const target=key(1,6,4)
// Steps to a cell from everywhere else, worked out once for each destination.
const maps=new Map()
export function steps(to){
 if(maps.has(to))return maps.get(to)
 const d=new Map([[to,0]]),line=[to]
 for(let n=0;n<line.length;n++)for(const q of links.get(line[n])||[])if(!d.has(q)){d.set(q,d.get(line[n])+1);line.push(q)}
 maps.set(to,d);return d
}
export const cellAt=(k)=>{const f=k>=NX*NZ?1:0,n=k-f*NX*NZ;return {f,i:n%NX,j:Math.floor(n/NX)}}
// The cell a point stands in, or -1 outside. Ramp cells belong to the lower floor.
export function where(q,p){
 const l=local(q,p.x,p.z),i=Math.floor((l.x+WIDE/2)/CELL),j=Math.floor((l.z+DEEP/2)/CELL),y=p.y-q.y
 if(i<0||j<0||i>=NX||j>=NZ||y<-1.5||y>HIGH-1)return -1
 const f=y>FH-.7?1:0
 return key(f&&!open(1,i,j)?1:0,i,j)
}
export const gateKey=n=>key(0,...DOORS[n].cell)
// World position of a cell, of a doorway and of the place in front of it.
export function place(q,k){
 const {f,i,j}=cellAt(k),s=spot(i,j),w=world(q,s.x,s.z)
 return {...w,y:q.y+f*FH}
}
export function gate(q,n,off=3){
 const d=DOORS[n],s=spot(...d.cell),w=world(q,s.x+d.out[0]*(CELL/2+off),s.z+d.out[1]*(CELL/2+off))
 return {...w,y:q.y}
}

export function vault(P,{x,z,yaw,side,name}){
 const w=WIDE+1,d=DEEP+1,y=P.site.at(x,z)+.2,T=.5,t=.26
 const q=turn({x,z,w,d,h:HIGH,kind:'vault',name,side,floors:2,fh:FH,skin:0x59656b,trim:side?0xb4452f:0x2f8f86,open:false},yaw)
 q.y=y;q.top=y+HIGH
 P.boxes.push(q);P.vaults.push(q);P.keep.push(turn({x,z,w:w+34,d:d+34},yaw))
 const shell=0xa3aeb2,dark=0x3a454b,plate=0x6f7b80,tint=q.trim,glow=side?0xff7a5a:0x6cf5e2,near={near:q}
 const put=(lx,lz,sw,sd,y0,y1,e={})=>{const p=world(q,lx,lz);return P.put({x:p.x,z:p.z,w:sw,d:sd,y0:y+y0,y1:y+y1,yaw,key:'panel',color:shell,...e})}
 const X=i=>i*CELL-WIDE/2,Z=j=>j*CELL-DEEP/2
 // Footing, outer walls with their gateways, and a roof nothing can get through.
 put(0,0,w+3,d+3,-5,0,{key:'cement',color:0x878b88})
 const outer=(tag,len,at)=>{
  const g=DOORS.find(o=>o.side===tag),c=spot(...g.cell),u=tag==='f'||tag==='b'?c.x:c.z,W=2.6,H=2.9
  at((-len/2+u-W/2)/2,u-W/2+len/2,0,HIGH);at((u+W/2+len/2)/2,len/2-u-W/2,0,HIGH);at(u,W,H,HIGH)
  at(0,len+.3,HIGH-1.5,HIGH-.7,{solid:false,color:tint,key:'steel'},T+.24);at(0,len+.2,0,.9,{solid:false,color:dark,key:'steel'},T+.2,u,W)
  for(let k=-len/2+2;k<len/2-1;k+=4)if(Math.abs(k-u)>2.4)at(k,.5,.9,HIGH-1.5,{solid:false,color:plate,key:'steel'},T+.5)
  // the frame, the canopy and a light over the way in
  for(const s of [-1,1])at(u+s*(W/2+.22),.44,0,H+.5,{color:tint,key:'steel'},T+1.1)
  at(u,W+.9,H,H+.5,{color:tint,key:'steel'},T+1.1);at(u,W+1.6,H+.5,H+.72,{color:dark,key:'steel'},T+3.2)
  at(u,W-.4,H-.14,H-.02,{solid:false,color:glow,key:'light'},T+.8)
 }
 const strip=(from,to)=>[(from+to)/2,to-from]
 const split=(place)=>(u,len,y0,y1,e={},th=T,gu=null,gw=0)=>{
  if(gu===null){if(len>.05)place(u,len,y0,y1,e,th);return}
  const a=u-len/2,b=u+len/2;for(const [m,l] of [strip(a,gu-gw/2),strip(gu+gw/2,b)])if(l>.05)place(m,l,y0,y1,e,th)
 }
 outer('f',w,split((u,l,y0,y1,e,th)=>put(u,d/2-T/2,l,th,y0,y1,e)))
 outer('b',w,split((u,l,y0,y1,e,th)=>put(u,-d/2+T/2,l,th,y0,y1,e)))
 outer('r',d-2*T,split((u,l,y0,y1,e,th)=>put(w/2-T/2,u,th,l,y0,y1,e)))
 outer('l',d-2*T,split((u,l,y0,y1,e,th)=>put(-w/2+T/2,u,th,l,y0,y1,e)))
 put(0,0,w,d,HIGH-.9,HIGH,{color:0x50595d})
 for(const s of [-1,1]){put(0,s*(d/2-.3),w,.6,HIGH,HIGH+.8,{color:plate});put(s*(w/2-.3),0,.6,d-1.2,HIGH,HIGH+.8,{color:plate})}
 put(-13,-6,9,7,HIGH,HIGH+2.4,{color:0x7c868a});put(13,7,7,9,HIGH,HIGH+2,{color:0x7c868a});put(0,0,11,11,HIGH,HIGH+1.5,{color:dark,key:'steel'});put(0,0,8,8,HIGH+1.5,HIGH+1.62,{solid:false,color:glow,key:'light'})
 put(19,-13,.5,.5,HIGH,HIGH+11,{color:0x39444a,key:'steel'});P.deco.push({kind:'lamp',...world(q,19,-13),y:y+HIGH+11.4})
 for(const s of [-1,1])for(const u of [-17,17])P.signs.push({...world(q,u*(s<0?-1:1)*(u>0?1:1),s*(d/2+.32)),y:y+HIGH-3.2,w:13,h:2.5,yaw:yaw+(s<0?Math.PI:0),text:name,bg:side?'#7a2c1e':'#0f4f4b'})
 // Gates stay down until the vault is opened. They are drawn and removed by the match.
 q.gates=DOORS.map((o,n)=>{
  const c=spot(...o.cell),lx=c.x+o.out[0]*(CELL/2+.25),lz=c.z+o.out[1]*(CELL/2+.25),flat=o.out[0]===0,p=world(q,lx,lz)
  return P.site.add(turn({x:p.x,z:p.z,w:flat?2.6:.3,d:flat?.3:2.6,y0:y,y1:y+2.9,gate:true},yaw))
 })
 for(const [n,o] of DOORS.entries()){const g=gate(q,n,1.5);P.doors.push({x:g.x,z:g.z,y,name:name+'　'+o.name+'口',hall:q})}
 // Floors. The upper one leaves the ramps open.
 put(0,0,w-1,d-1,.0,.05,{...near,solid:false,color:0x7b8184,key:'pavers'})
 const upper={...near,color:0x6c7478,key:'panel'}
 put(0,0,WIDE,DEEP-2*CELL,FH-.3,FH,upper)
 put((X(3)+X(13))/2,(Z(0)+Z(1))/2,X(13)-X(3),CELL,FH-.3,FH,upper);put((X(0)+X(1))/2,(Z(0)+Z(1))/2,CELL,CELL,FH-.3,FH,upper)
 put((X(0)+X(10))/2,(Z(9)+Z(10))/2,X(10)-X(0),CELL,FH-.3,FH,upper);put((X(12)+X(13))/2,(Z(9)+Z(10))/2,CELL,CELL,FH-.3,FH,upper)
 // Partitions. A doorway keeps a lintel above it.
 for(const [f,axis,line,a,b,...gaps] of WALLS){
  const y0=f*FH,y1=f?HIGH-.9:FH-.3,wall=(from,to,l0=y0,l1=y1,e={})=>{
   const len=(to-from)*CELL+(l0===y0?t:0),m=(from+to)/2
   const args=axis==='h'?[X(m),Z(line),len,t]:[X(line),Z(m),t,len]
   put(...args,l0,l1,{...near,key:'cement',color:f?0xb4c4d0:0xc3cdd2,...e})
   if(l0===y0){const thin=axis==='h'?[X(m),Z(line),len+.04,t+.06]:[X(line),Z(m),t+.06,len+.04];put(...thin,l0,l0+.28,{...near,solid:false,color:dark,key:'steel'});put(...thin,l0+1.5,l0+1.62,{...near,solid:false,color:tint,key:'steel'})}
  }
  let from=a
  for(let k=a;k<=b;k++)if(k===b||gaps.includes(k)){
   if(k>from)wall(from,k)
   if(k<b){ // door frame: the opening is two and a half metres wide
    const side_=.75/CELL;wall(k,k+side_);wall(k+1-side_,k+1);wall(k,k+1,y0+2.7,y1)
    const c=k+.5,fr=axis==='h'?[X(c),Z(line),CELL-1.4,t+.1]:[X(line),Z(c),t+.1,CELL-1.4];put(...fr,y0+2.6,y0+2.72,{...near,solid:false,color:glow,key:'light'})
   }
   from=k+1
  }
 }
 // The plinth is one block of machinery.
 put(0,0,3*CELL-.2,4*CELL-.2,0,FH-.3,{...near,color:0x3a454b,key:'steel'})
 // Ramps.
 for(const s of STAIRS){
  const a=spot(...s.run[0]),b=spot(...s.run[1]),dir=Math.sign(b.x-a.x),cx=(a.x+b.x)/2,p=world(q,cx,a.z),L=2*CELL
  P.put({x:p.x,z:p.z,w:CELL-t,d:L,yaw:yaw+Math.PI/2,k:dir*FH/L,y0:y+FH/2-.4,y1:y+FH/2,key:'cement',color:0x767d80,...near})
  for(let n=0;n<16;n++)put(cx-dir*L/2+dir*(n+.5)*L/16,a.z,L/16+.03,CELL-t-.06,(n+.1)*FH/16,(n+1)*FH/16,{...near,solid:false,color:n%2?0x7d8588:0x91999b,key:'steel'})
 }
 for(const [lx,lz,sw,sd] of [[X(2),Z(1),2*CELL,.1],[X(3),(Z(0)+Z(1))/2,.1,CELL],[X(11),Z(9),2*CELL,.1],[X(10),(Z(9)+Z(10))/2,.1,CELL]])if(sw<1)put(lx,lz,sw,sd,FH,FH+1.05,{...near,color:tint,key:'steel'})
 // Lamps in every other cell, server racks, crates and pipes that hug the walls.
 for(const f of [0,1])for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  if(solid(f,i,j)||open(f,i,j)||(i+j*2+f)%3)continue
  const s=spot(i,j),top=f?HIGH-.92:FH-.32;put(s.x,s.z,1.7,.22,top-.1,top,{...near,solid:false,color:0xd9efe9,key:'light'})
 }
 // Racks stand only where a cell really has a wall at its side.
 const rack=(f,i,j)=>{
  const s=spot(i,j),b=f*FH,go=links.get(key(f,i,j))||[]
  const side=[[1,0],[-1,0],[0,1],[0,-1]].find(([p,r])=>{const I=i+p,J=j+r;return !(I>=0&&J>=0&&I<NX&&J<NZ&&go.includes(key(f,I,J)))&&!DOORS.some(o=>!f&&o.cell[0]===i&&o.cell[1]===j&&o.out[0]===p&&o.out[1]===r)})
  if(!side)return
  const [p,r]=side,[a,c]=p?[.8,2.4]:[2.4,.8],x_=s.x+p*1.42,z_=s.z+r*1.42
  put(x_,z_,a,c,b,b+2.2,{...near,color:0x252d31,key:'steel'});for(let n=0;n<4;n++)put(x_,z_,a+.04,c+.04,b+.4+n*.46,b+.46+n*.46,{...near,solid:false,color:n%2?glow:0x9fb4b8,key:'light'})
 }
 const crate=(f,i,j,ox,oz,h=1.1)=>{const s=spot(i,j),b=f*FH;put(s.x+ox,s.z+oz,1.15,1.15,b,b+h,{...near,color:0x7d6d4c});put(s.x+ox,s.z+oz,1.19,.14,b+h*.4,b+h*.55,{...near,solid:false,color:0x4d4430,key:'steel'})}
 for(const o of [[0,0,2],[0,1,6],[0,2,5],[0,12,4],[0,10,3],[0,4,9],[0,0,8],[1,0,5],[1,1,6],[1,3,5],[1,12,4],[1,10,5],[1,12,7],[1,5,3],[1,7,6],[1,5,6],[1,4,1],[1,3,2]])rack(...o)
 for(const o of [[0,3,2,-1.3,-1.3],[0,0,9,-1.3,1.3,1.6],[0,1,8,1.3,-1.3],[0,3,8,1.25,-1.3],[0,6,9,1.2,1.3],[0,8,9,1.2,1.3,1.5],[0,12,8,1.3,1.3],[0,11,8,-1.3,1.2],[0,12,0,1.3,-1.3],[0,5,0,-1.3,-1.3],[0,8,1,-1.3,-1.3],[1,1,2,-1.3,-1.3],[1,3,1,1.3,-1.3,1.5],[1,0,9,-1.3,1.3],[1,3,9,1.3,1.3],[1,8,9,1.2,1.3],[1,12,1,1.3,-1.3],[1,9,5,-1.3,-1.3,1.5],[1,7,0,1.2,-1.3],[1,4,0,-1.2,-1.3]])crate(...o)
 // The core: the data floats between a plinth and the emitter above it.
 const b=FH
 put(0,0,2.5,2.5,b,b+.3,{...near,color:dark,key:'steel'});put(0,0,1.5,1.5,b+.3,b+1.05,{...near,color:0x1c2529,key:'steel'});put(0,0,1.56,1.56,b+.82,b+.92,{...near,solid:false,color:0xffd27a,key:'light'})
 put(0,0,1.9,1.9,b+3.5,b+4.6,{...near,color:0x1c2529,key:'steel',solid:false});put(0,0,1.2,1.2,b+3.42,b+3.5,{...near,solid:false,color:0xffd27a,key:'light'})
 for(const s of [-1,1])for(const r of [-1,1])put(s*4.9,r*6.9,.7,.7,b,b+3.9,{...near,color:plate,key:'steel'})
 q.core={...world(q,0,0),y:y+FH}
 // Wall signs at the corners of the ways in, each with an arrow to the next turn.
 const told=new Set()
 for(const n of DOORS.keys()){
  let at=gateKey(n);const d=steps(target)
  for(let k=0;at!==target;k++){
   const next=links.get(at).reduce((a,e)=>d.get(e)<d.get(a)?e:a),{f,i,j}=cellAt(at),b=cellAt(next),go=[b.i-i,b.j-j],near_=links.get(at)
   const free=([p,r])=>{const I=i+p,J=j+r;return I>=0&&J>=0&&I<NX&&J<NZ&&near_.includes(key(f,I,J))||!f&&DOORS.some(o=>o.cell[0]===i&&o.cell[1]===j&&o.out[0]===p&&o.out[1]===r)}
   const face_=[[1,0],[-1,0],[0,1],[0,-1]].find(s=>!s[0]===!!go[0]&&!free(s)),ramp=!f&&STAIRS.some(s=>s.run.some(([a,c])=>a===i&&c===j))
   if(face_&&!told.has(at)&&!ramp&&b.f===f&&(k%4===1||k===0)&&near_.length<4){
    told.add(at);const [p,r]=face_,s=spot(i,j),o=world(q,s.x+p*1.74,s.z+r*1.74),l=world({...q,x:0,z:0},-p,-r),right=-r*go[0]+p*go[1]>0,label=f?'中枢':'階段'
    P.signs.push({x:o.x,z:o.z,y:y+f*FH+2.72,w:2.1,h:.56,yaw:Math.atan2(l.x,l.z),text:right?label+'　→':'←　'+label,bg:side?'#7a2c1e':'#0f4f4b',reach:46})
   }
   at=next
  }
 }
 q.posts=SENTRIES.map(o=>{const s=spot(...o.at),p=world(q,s.x,s.z),l=world({...q,x:0,z:0},...o.look);return {x:p.x,z:p.z,y:y+o.floor*FH+(o.floor?3.5:3.35),yaw:Math.atan2(-l.x,-l.z)}})
 return q
}
// Lines for the floor plan, in local metres.
export const plan=f=>WALLS.filter(o=>o[0]===f).flatMap(([,axis,line,a,b,...gaps])=>{
 const out=[];let from=a
 for(let k=a;k<=b;k++)if(k===b||gaps.includes(k)){if(k>from)out.push([from,k]);from=k+1}
 return out.map(([p,r])=>axis==='h'?[p*CELL-WIDE/2,line*CELL-DEEP/2,r*CELL-WIDE/2,line*CELL-DEEP/2]:[line*CELL-WIDE/2,p*CELL-DEEP/2,line*CELL-WIDE/2,r*CELL-DEEP/2])
})

// Outside, the way round: a doorstep, a corner, the next doorstep and so on.
const LAP=[0,'fr',2,'rb',3,'bl',1,'lf'],CORNER={fr:[1,1],rb:[1,-1],bl:[-1,-1],lf:[-1,1]}
export const lap=q=>q.lap??=LAP.map(n=>{
 if(typeof n==='number')return {...gate(q,n,4),door:n}
 const [a,b]=CORNER[n];return {...world(q,a*(WIDE/2+7),b*(DEEP/2+7)),y:q.y,door:-1}
})
// The next point on the way from p to a cell inside, or back out to a doorstep (to = -1-door).
export function guide(q,p,to,clear){
 const here=where(q,p)
 if(here>=0){
  const out=to<0,goal=out?gateKey(-1-to):to,d=steps(goal)
  if(here===goal)return out?gate(q,-1-to,4):place(q,goal)
  let next=null,best=d.get(here)??1e9
  for(const k of links.get(here)||[])if((d.get(k)??1e9)<best){best=d.get(k);next=k}
  if(next===null)return place(q,(links.get(here)||[here])[0])
  // Stay on the centre line until lined up with the doorway ahead.
  const a=place(q,here),b=place(q,next),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),off=Math.abs((p.x-a.x)*dz-(p.z-a.z)*dx)/l
  return off>.8&&(p.x-a.x)*dx+(p.z-a.z)*dz<l*1.2?a:b
 }
 // Straight in once he stands in line with a doorway.
 const l=local(q,p.x,p.z)
 if(to>=0)for(const [n,o] of DOORS.entries()){
  const c=spot(...o.cell),off=Math.abs(o.out[0]?l.z-c.z:l.x-c.x),away=(l.x-c.x)*o.out[0]+(l.z-c.z)*o.out[1]-CELL/2
  if(off<.8&&away>-1&&away<7.5&&steps(to).has(gateKey(n)))return place(q,gateKey(n))
 }
 // Otherwise head for whichever post in sight lies on the shortest way round.
 const ring=lap(q);let best=1e9,go=null
 for(const [k,o] of ring.entries()){
  const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<2&&o.door<0||d>120||!clear(p,o))continue
  for(const [n,e] of ring.entries()){
   if(e.door<0||to<0&&e.door!==-1-to)continue
   let len=d+(to<0?0:(steps(to).get(gateKey(e.door))??1e4)*CELL)
   const round=way=>{let t=0;for(let j=k;j!==n;){const m=(j+way+8)%8;t+=Math.hypot(ring[m].x-ring[j].x,ring[m].z-ring[j].z);j=m}return t}
   len+=Math.min(round(1),round(-1));if(len<best){best=len;go=o}
  }
 }
 return go||ring.reduce((a,o)=>Math.hypot(o.x-p.x,o.z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)?o:a)
}
