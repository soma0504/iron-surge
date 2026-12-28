// All coordinates here are CSS pixels. Reserve silhouettes before positioning
// any labels, so an ally's name can't obscure a more distant opponent.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const compactByActor=new WeakMap()
export function contactBounds(actor,head,cam,width,height){
 const p=actor.p,foot=p.clone().project(cam)
 const x=(head.x+1)*width/2,y=(1-head.y)*height/2
 const bx=(foot.x+1)*width/2,by=(1-foot.y)*height/2
 const m=cam.matrixWorldInverse.elements
 const depth=-(m[2]*p.x+m[6]*p.y+m[10]*p.z+m[14])
 const px=height*cam.projectionMatrix.elements[5]/(2*Math.max(.1,depth))
 const tall=px*(actor.pilot?1.85:18.5)
 const radius=Math.max(4,px*(actor.pilot?.75:7))
 const pad=3+radius*Math.abs(m[6])
 // A small hysteresis band stops text flashing as a unit bobs or walks.
 const compact=tall<(compactByActor.get(actor)?44:38)
 compactByActor.set(actor,compact)
 return {x,compact,top:Math.min(y,by)-pad,bottom:Math.max(y,by)+pad,
  left:Math.min(x,bx)-radius-2,right:Math.max(x,bx)+radius+2}
}
function overlaps(a,b){
 return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
}
export function placeLabels(items,w,h,aim){
 const occupied=items.filter(m=>m.body).map(m=>m.body)
 const board=w<h?clamp(w*.49,176,250):h<=620?202:clamp(w*.23,223,342)
 occupied.push({left:(w-board)/2-4,right:(w+board)/2+4,top:0,bottom:h<=620?96:Math.max(118,h*.14)})
 if(aim)occupied.push({left:aim.x-26,right:aim.x+26,top:aim.y-26,bottom:aim.y+26})
 // Prefer enemies over friendly labels if contacts overlap. Don't slide a
 // label down over a target, or force a screen-edge label into the sight.
 const ordered=items.slice().sort((a,b)=>Number(a.friendly)-Number(b.friendly))
 for(const item of ordered){
  const body=item.body
  item.box=null
  const modes=body?(body.compact?[true]:[false,true]):[false]
  for(const compact of modes){
   const half=compact?7:Math.ceil(8+item.label.replace(/[^\x00-\x7f]/g,'xx').length*4)
   const height=compact?10:body?23:40
   const x=body?body.x:clamp(item.x,half+2,w-half-2)
   if(x-half<1||x+half>w-1)continue
   for(const lift of [0,12,24,36]){
    const bottom=(body?body.top-4:item.y+height/2)-lift
    const box={left:x-half,right:x+half,top:bottom-height,bottom}
    if(box.top<3||bottom>h-3||occupied.some(other=>overlaps(box,other)))continue
    item.box=box;item.compact=compact
    occupied.push(box)
    break
   }
   if(item.box)break
  }
 }
}
