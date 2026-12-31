// The commander's sheet: relief, water depth, roads and buildings drawn once
// from the same survey the machines walk on.
import {turn} from './terrain.js'
const sheets=new Map()
export function survey(map,mini=false){
 const key=map.id*2+ +mini
 if(sheets.has(key))return sheets.get(key)
 const s=map.site,W=mini?300:1000,H=Math.round(W*s.z/s.x),relief=document.createElement('canvas'),nx=Math.round(W/2.5),nz=Math.round(H/2.5)
 relief.width=nx;relief.height=nz
 const r=relief.getContext('2d'),im=r.createImageData(nx,nz),d=im.data,mix=(a,b,k)=>a+(b-a)*k
 let lo=1e9,hi=-1e9
 for(const h of s.H){lo=Math.min(lo,h);hi=Math.max(hi,h)}
 const dry=Math.max(s.sea,lo),span=Math.min(66,hi-dry)
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=(i+.5)/nx*2*s.x-s.x,z=(j+.5)/nz*2*s.z-s.z,h=s.at(x,z),e=s.slope(x,z,5),lit=Math.max(-.6,Math.min(.6,(-e.x*.6+e.z*.55)*.9)),k=(j*nx+i)*4
  let c
  if(h<s.sea){const t=Math.min(1,(s.sea-h)/32);c=[mix(44,7,t),mix(126,40,t),mix(158,82,t)]}
  else{const t=Math.max(0,Math.min(1,(h-dry)/span));c=t<.35?[mix(26,62,t/.35),mix(52,88,t/.35),mix(62,88,t/.35)]:[mix(62,206,(t-.35)/.65),mix(88,196,(t-.35)/.65),mix(88,166,(t-.35)/.65)]}
  const edge=Math.min(1,.16+Math.max(0,Math.min(s.x-Math.abs(x),s.z-Math.abs(z))-8)/95),step=h>s.sea&&Math.floor((h-dry)/10)!==Math.floor((s.at(x+2.4,z+2.4)-dry)/10)?.8:1,m=(h<s.sea?1+lit*.35:1+lit)*step*edge
  d[k]=c[0]*m;d[k+1]=c[1]*m;d[k+2]=c[2]*m;d[k+3]=255
 }
 r.putImageData(im,0,0)
 const out=document.createElement('canvas');out.width=W;out.height=H
 const g=out.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(relief,0,0,W,H)
 g.translate(W/2,H/2);g.scale(W/(2*s.x),H/(2*s.z));g.lineJoin='round';g.lineCap='round'
 const path=(p,c,w,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.z):g.moveTo(q.x,q.z));if(close)g.closePath();g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 for(const q of map.roads)path(q.points,q.kind==='sunken'?'#5f93a266':'#0b1d2699',q.width+(mini?5:4))
 for(const q of map.roads)if(q.kind!=='sunken')path(q.points,map.index===2?'#8c98a0':'#7d8f96',q.width*(mini?1.1:.9))
 const box=(q,c,line)=>{g.save();g.translate(q.x,q.z);g.rotate(-(q.yaw||0));g.fillStyle=c;g.fillRect(-q.w/2,-q.d/2,q.w,q.d);if(line){g.strokeStyle=line;g.lineWidth=mini?5:3;g.strokeRect(-q.w/2,-q.d/2,q.w,q.d)}g.restore()}
 for(const q of map.boxes){
  if(['house','shed','gallery','ship','rig','landmark','depot','vault'].includes(q.kind))continue
  if(!mini)box({...q,x:q.x-3,z:q.z+3},'#04101877')
  box(q,q.wet?'#6f97a4':q.kind==='rubble'||q.kind==='fallen'||q.kind==='wreckage'?'#8a6a55':q.kind==='rock'?'#6d747b':q.h>30?'#a8b8bf':'#5b727e')
 }
 for(const q of map.decks)box(q,'#c5b894','#5d543f')
 if(map.index===0)for(const e of [-1,1]){box(turn({x:0,z:e*216,w:30,d:222}),'#d8c79c','#5d543f');box(turn({x:0,z:e*71,w:27,d:76}),'#a99a76');for(const a of [-1,1])box(turn({x:a*23,z:e*190,w:12,d:16}),'#ff8a66')}
 if(map.index===1){g.strokeStyle='#ff9a72';g.lineWidth=mini?9:6;g.strokeRect(-36,-36,72,72);path([{x:-36,z:-36},{x:36,z:36}],'#ff9a72',mini?7:4);path([{x:36,z:-36},{x:-36,z:36}],'#ff9a72',mini?7:4)}
 if(map.index===2){g.beginPath();g.arc(0,0,95,0,7);g.fillStyle='#e9f2f52e';g.fill();g.strokeStyle='#f3fafc';g.lineWidth=mini?8:4;g.stroke();for(const a of [-1,1])for(const b of [-1,1])box(turn({x:a*98,z:b*98,w:14,d:14},Math.PI/4),'#ff8a66')}
 for(const q of map.boxes){
  if(q.kind==='shed'||q.kind==='gallery'||q.kind==='ship'&&q.open)box(q,'#2f8f70cc','#7fe8bd')
  else if(q.kind==='ship'||q.kind==='rig')box(q,'#7d6a52','#b89a6c')
  else if(q.kind==='vault')box(q,q.side?'#8a3a2c':'#1f6f69','#ffe0a0')
  else if(q.kind==='house')box(q,'#ffd08a','#8a5a1c')
  else if(q.kind==='landmark'){g.beginPath();g.arc(q.x,q.z,14,0,7);g.fillStyle='#ff8a66';g.fill();g.lineWidth=4;g.strokeStyle='#fff3df';g.stroke()}
  else if(q.kind==='depot')box(q,'#3a4e58')
 }
 sheets.set(key,out)
 return out
}
