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

// ---- the other way round: what our own shots do -------------------------------
// A note of the last hit, told to whoever fired. Damage on the same target adds up while the hits keep coming.
const HOLD=1.15,KINDS=['hit','back','block','kill'],TAG={hit:'',back:'背面',block:'盾で防がれた',kill:'撃破'}
export function confirm(c,victim,damage,kind,max=victim.max){
 const o=c.mark,t=c.t
 if(o?.kind==='kill'&&o.t===t&&kind!=='kill'&&o.who!==victim)return
 const on=o&&o.who===victim&&t-o.t<HOLD&&t>=o.t
 c.mark={n:(o?.n||0)+1,t,who:victim,kind:kind==='hit'&&on&&o.kind==='back'&&t===o.t?'back':kind,sum:(on?o.sum:0)+damage,left:Math.max(0,victim.hp/max)}
 c.emit('mark',kind)
}
// Over the wire: only while it is fresh.
export function told(c){const o=c.mark;return o&&c.t-o.t<.6?[o.n,KINDS.indexOf(o.kind),Math.round(o.sum),+o.left.toFixed(3)]:0}
export function hear(c,a){
 if(!Array.isArray(a)||a[0]===c.mark?.n||!KINDS[a[1]])return
 c.mark={n:a[0],t:c.t,who:null,kind:KINDS[a[1]],sum:+a[2]||0,left:clamp(+a[3]||0)};c.emit('mark',c.mark.kind)
}
// Four strokes snap shut round the sight, and beside it stand the damage and what is left of the target.
const clamp=x=>Math.max(0,Math.min(1,x))
export function markDisplay(layer,slide){
 const root=document.createElement('div');root.id='hitmark';root.hidden=true
 root.innerHTML='<svg viewBox="-32 -32 64 64"><path d="M-23-23L-11-11M23-23L11-11M-23 23L-11 11M23 23L11 11"/><path d="M-23-23L-11-11M23-23L11-11M-23 23L-11 11M23 23L11 11"/></svg><div><b></b><em></em><u><s></s></u></div>'
 layer.append(root)
 const [cross,box]=root.children,[sum,tag,bar]=box.children;let seen=0,of=null
 return (c,active,place)=>{
  const o=c.mark
  if(of!==c){of=c;seen=o?.n||0}
  const age=o?c.t-o.t:9
  if(!active||!o||age<0||age>HOLD+.25){root.hidden=true;seen=o?active?seen:o.n:0;return}
  if(o.n===seen&&root.hidden)return
  if(o.n!==seen){
   seen=o.n;root.hidden=false
   if(root.className!==o.kind)root.className=o.kind
   sum.textContent=o.sum?Math.round(o.sum):'';tag.textContent=TAG[o.kind];bar.firstChild.style.transform='scaleX('+o.left.toFixed(3)+')'
   const kill=o.kind==='kill'
   cross.animate?.([{opacity:1,transform:'scale('+(kill?2.1:1.6)+')'},{opacity:1,transform:'scale(1)',offset:kill?.24:.3},{opacity:1,transform:'scale(1)',offset:.62},{opacity:0,transform:'scale(1)'}],{duration:kill?760:380,easing:'ease-out',fill:'forwards'})
   sum.animate?.([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:150,easing:'ease-out'})
  }
  const [x,y]=place(o.who);slide(root,x,y);root.classList.toggle('left',x>innerWidth-150)
  const fade=clamp((HOLD+.25-age)/.25).toFixed(2);if(box.style.opacity!==fade)box.style.opacity=fade
 }
}
