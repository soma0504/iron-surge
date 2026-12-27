// Store the world bearing of the impact, not a live reference to the shooter.
export const life=1.15
export function recordHit(c,dir,victim,origin){
 let x=dir?.x,z=dir?.z
 if(!(Math.hypot(x,z)>1e-5)&&origin){x=victim.p.x-origin.x;z=victim.p.z-origin.z}
 if(!(Math.hypot(x,z)>1e-5))return
 const bearing=Math.atan2(-x,z)
 c.hits=c.hits.filter(([a,t])=>c.t-t<life&&Math.cos(a-bearing)<.95106).slice(-7)
 c.hits.push([bearing,c.t])
}
export function relativeAngle(bearing,cam){
 const e=cam.matrixWorld.elements
 return bearing+Math.atan2(e[8],e[10])
}
export function hitDisplay(layer){
 const slots=[]
 let shown=0
 function make(){
  const edge=document.createElement('div'),arc=document.createElement('div')
  edge.style.cssText='position:absolute;inset:0'
  arc.style.cssText='position:absolute;inset:0;margin:auto;width:clamp(110px,45vmin,290px);height:clamp(110px,45vmin,290px);filter:drop-shadow(0 0 3px #ff2400)'
  arc.innerHTML='<svg viewBox="0 0 200 200" style="display:block;width:100%;height:auto"><path d="M46 40Q100 -9 154 40Q100 19 46 40Z" fill="#ff3415" stroke="#ff805b" stroke-width="1.3"/><path d="M61 33Q100 8 139 33" fill="none" stroke="#ffd0ac" stroke-width="2"/><path d="M90 13L100 2 110 13Z" fill="#ff472b"/></svg>'
  layer.append(edge,arc);slots.push({edge,arc})
 }
 return (c,cam,active)=>{
  let n=0
  if(active)for(const [bearing,t] of c.hits){
   const age=c.t-t
   if(age<0||age>=life)continue
   if(!slots[n])make()
   const {edge,arc}=slots[n++],a=relativeAngle(bearing,cam)
   arc.hidden=edge.hidden=false
   arc.style.transform='rotate('+a+'rad)'
   arc.style.opacity=Math.min(1,(life-age)/.69)
   edge.style.opacity=Math.max(0,1-age/.53)
   if(age<.53){
    const x=Math.round(50+50*Math.sin(a)),y=Math.round(50-50*Math.cos(a))
    edge.style.background='radial-gradient(ellipse at '+x+'% '+y+'%,#ff240075,transparent 54%)'
   }
  }
  for(let i=n;i<shown;i++)slots[i].arc.hidden=slots[i].edge.hidden=true
  shown=n
  return n
 }
}
