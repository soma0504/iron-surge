// Touch HUD layout: normalized viewport centres and independent scale per orientation.
// Unmodified controls use their original responsive styles.
export const LIMITS={min:.65,max:1.65}
export const controls=[
 ['move','#move','移動','mech pilot',''],
 ['fire','#actions [data-do="fire"]','攻撃','mech pilot','cross'],
 ['boost','#actions [data-do="boost"]','加速','mech pilot','jet'],
 ['ascend','#actions [data-do="ascend"]','飛行／降下','mech pilot','flight'],
 ['guard','#shieldKey','シールド／迷彩','mech','shield'],
 ['sensor','#sensorKey','感知弾','mech',''],
 ['scope','#scopeKey','スコープ','pilot','cross'],
 ['stride','#strideKey','歩行／走行','pilot',''],
 ['camera','#topControls [data-do="camera"]','視点切替','mech pilot','camera'],
 ['look','#topControls [data-do="look"]','見回す','mech','eye'],
 ['exit','#topControls [data-do="exit"]','降りる','mech','exit'],
 ['pause','#topControls [data-do="pause"]','一時停止','mech pilot','pause'],
 ['weapon','#dataStrip','武器（外部視点）','mech','cube'],
 ['pilotPanel','#suit','武器・再装填パネル','pilot','cube'],
 ['context','#context','再搭乗／作戦操作','mech pilot','']
]
const bound=(n,a,b)=>Math.min(b,Math.max(a,n))
export const orientation=(w,h)=>w>=h?'landscape':'portrait'
export function sanitize(raw){
 const result={landscape:{},portrait:{}}
 for(const o of Object.keys(result))for(const [key] of controls){
  const r=raw?.[o]?.[key]
  if(r&&[r.x,r.y,r.scale].every(Number.isFinite))result[o][key]={x:bound(r.x,0,1),y:bound(r.y,0,1),scale:bound(r.scale,LIMITS.min,LIMITS.max)}
 }
 return result
}
export function fit(r,base,w,h,safe={left:0,right:0,top:0,bottom:0}){
 const availableW=Math.max(1,w-safe.left-safe.right),availableH=Math.max(1,h-safe.top-safe.bottom)
 const scale=Math.min(bound(r.scale,LIMITS.min,LIMITS.max),base.width?availableW/base.width:Infinity,base.height?availableH/base.height:Infinity),hw=Math.min(availableW/2,base.width*scale/2),hh=Math.min(availableH/2,base.height*scale/2)
 return {x:bound(r.x*w,safe.left+hw,w-safe.right-hw)/w,y:bound(r.y*h,safe.top+hh,h-safe.bottom-hh)/h,scale}
}
export function controlLayout(onClose){
 const hud=document.querySelector('#hud'),elements=Object.fromEntries(controls.map(([key,selector])=>[key,hud.querySelector(selector)]))
 const storage='is07-control-layout-v1',places=new Map()
 let config=sanitize(null),draft=null,editor=null,mode='title',actor='mech',selected='fire',drag=null,defaults={},sizeObserver
 try{config=sanitize(JSON.parse(localStorage.getItem(storage)||'null'))}catch{}
 const probe=document.createElement('div');probe.className='layout-safe-probe';document.body.append(probe)
 const safe=()=>{const c=getComputedStyle(probe);return {left:Math.max(4,parseFloat(c.paddingLeft)||0),right:Math.max(4,parseFloat(c.paddingRight)||0),top:Math.max(4,parseFloat(c.paddingTop)||0),bottom:Math.max(4,parseFloat(c.paddingBottom)||0)}}
 const orient=()=>orientation(innerWidth,innerHeight)
 const store=()=>{try{localStorage.setItem(storage,JSON.stringify(config))}catch{}}
 function display(el,r){
  // Keep the unmoved top buttons in their original flex/grid slots.
  if(el.parentElement?.id==='topControls'){
   let place=places.get(el)
   if(r&&!place){place=document.createElement('span');place.className='layout-placeholder';place.setAttribute('aria-hidden','true');el.before(place);places.set(el,place)}
   if(place)place.hidden=!r||el.hidden
  }
  if(!r){el.classList.remove('custom-control');for(const k of ['--control-x','--control-y','--control-scale'])el.style.removeProperty(k);return}
  // Offset dimensions are not affected by CSS transform scaling.
  let pos=fit(r,{width:el.offsetWidth||0,height:el.offsetHeight||0},innerWidth,innerHeight,safe())
  el.style.setProperty('--control-x',pos.x*100+'%');el.style.setProperty('--control-y',pos.y*100+'%');el.style.setProperty('--control-scale',pos.scale);el.classList.add('custom-control')
 }
 function apply(){
  for(const [key] of controls)display(elements[key],key==='context'&&!['live','walk'].includes(mode)?null:config[orient()][key])
 }
 function setMode(next){mode=next;apply()}
 // Measure the original responsive HUD synchronously; never render a modified game frame.
 function measure(){
  const hidden=hud.hidden,cl=hud.className,vis=hud.style.visibility
  const all=[hud.querySelector('#actions'),hud.querySelector('#topControls'),...Object.values(elements)]
  const states=all.map(el=>[el,el.hidden,el.classList.contains('custom-control')])
  const placeStates=[...places.values()].map(el=>[el,el.hidden]);for(const [el] of placeStates)el.hidden=true
  hud.style.visibility='hidden';hud.hidden=false;hud.className=actor==='pilot'?'foot':''
  for(const [el] of states){el.hidden=false;el.classList.remove('custom-control')}
  const result={}
  for(const [key,el] of Object.entries(elements)){
   const b=el.getBoundingClientRect()
   result[key]={x:(b.left+b.width/2)/innerWidth,y:(b.top+b.height/2)/innerHeight,scale:1,width:Math.max(b.width,key==='weapon'?126:30),height:Math.max(b.height,key==='weapon'?47:30)}
  }
  for(const [el,wasHidden,custom] of states){el.hidden=wasHidden;el.classList.toggle('custom-control',custom)}
  for(const [el,wasHidden] of placeStates)el.hidden=wasHidden
  hud.className=cl;hud.hidden=hidden;hud.style.visibility=vis
  return result
 }
 const visible=()=>controls.filter(c=>c[3].includes(actor))
 const current=key=>draft[orient()][key]||defaults[key]
 function draw(){
  if(!editor)return
  const surface=editor.querySelector('.layout-surface')
  surface.replaceChildren()
  for(const [key,,label,,icon] of visible()){
   const el=document.createElement('button');el.type='button';el.dataset.control=key
   el.className='layout-target '+(key==='fire'?'layout-fire':key==='move'?'layout-stick':key==='pilotPanel'||key==='weapon'||key==='context'||key==='guard'?'layout-wide':'')
   el.setAttribute('aria-label',label)
   if(icon)el.innerHTML='<svg><use href="#'+icon+'"/></svg>'
   const caption=document.createElement('span');caption.textContent=key==='pilotPanel'?'武器・再装填':label;el.append(caption)
   el.style.width=defaults[key].width+'px';el.style.height=defaults[key].height+'px'
   surface.append(el)
  }
  refresh()
 }
 function refresh(){
  if(!editor)return
  for(const el of editor.querySelectorAll('[data-control]')){
   const key=el.dataset.control,r=fit(current(key),defaults[key],innerWidth,innerHeight,safe())
   el.style.left=r.x*100+'%';el.style.top=r.y*100+'%';el.style.setProperty('--preview-scale',r.scale)
   el.classList.toggle('selected',key===selected)
  }
  editor.querySelector('.layout-choice').value=selected
  const value=current(selected).scale
  editor.querySelector('.layout-size').value=value
  editor.querySelector('.layout-value').textContent=Math.round(value*100)+'%'
 }
 function select(key){selected=key;refresh()}
 function options(){
  const choice=editor.querySelector('.layout-choice');choice.replaceChildren()
  for(const [key,,label] of visible()){const opt=document.createElement('option');opt.value=key;opt.textContent=label;choice.append(opt)}
  if(!visible().some(c=>c[0]===selected))selected='fire'
 }
 function update(r){draft[orient()][selected]=fit(r,defaults[selected],innerWidth,innerHeight,safe());refresh()}
 function close(save,notify=true){
  if(!editor)return
  if(save){config=sanitize(draft);store();apply()}
  editor.remove();editor=null;drag=null;draft=null;if(notify)onClose()
 }
 function open(initial='mech'){
  if(editor)return
  actor=initial;selected='fire';draft=sanitize(config)
  editor=document.createElement('section');editor.className='control-editor';editor.setAttribute('aria-label','操作ボタン配置編集')
  editor.innerHTML='<div class="layout-surface"></div><div class="layout-toolbar"><div class="layout-head"><strong>操作ボタン配置</strong><span class="layout-orientation"></span><button type="button" data-flip>上下移動</button></div><div class="layout-row"><select class="layout-actor" aria-label="操作対象"><option value="mech">機体</option><option value="pilot">パイロット</option></select><select class="layout-choice" aria-label="調整するボタン"></select><label class="layout-range">大きさ <input type="range" class="layout-size" min=".65" max="1.65" step=".05" aria-label="ボタンの大きさ"><output class="layout-value"></output></label></div><div class="layout-row"><small>ボタンをドラッグして移動</small><button type="button" data-reset>初期配置</button><button type="button" data-cancel>キャンセル</button><button type="button" data-save>保存</button></div></div>'
  document.body.append(editor)
  editor.querySelector('.layout-actor').value=actor
  editor.querySelector('.layout-actor').onchange=e=>{actor=e.target.value;defaults=measure();options();draw()}
  editor.querySelector('.layout-choice').onchange=e=>select(e.target.value)
  editor.querySelector('.layout-size').oninput=e=>update({...current(selected),scale:+e.target.value})
  editor.querySelector('[data-reset]').onclick=()=>{draft[orient()]={};draw()}
  editor.querySelector('[data-cancel]').onclick=()=>close(false)
  editor.querySelector('[data-save]').onclick=()=>close(true)
  editor.querySelector('[data-flip]').onclick=()=>editor.classList.toggle('toolbar-bottom')
  const surface=editor.querySelector('.layout-surface')
  surface.addEventListener('pointerdown',e=>{
   const target=e.target.closest('[data-control]');if(!target||drag||e.button!==0)return
   e.preventDefault();select(target.dataset.control)
   const r=fit(current(selected),defaults[selected],innerWidth,innerHeight,safe())
   drag={id:e.pointerId,x:e.clientX-r.x*innerWidth,y:e.clientY-r.y*innerHeight}
   target.setPointerCapture(e.pointerId)
  })
  surface.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)update({...current(selected),x:(e.clientX-drag.x)/innerWidth,y:(e.clientY-drag.y)/innerHeight})})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null})
  resize()
 }
 function resize(){
  apply()
  if(editor){drag=null;defaults=measure();options();editor.querySelector('.layout-orientation').textContent=orient()==='landscape'?'横画面':'縦画面';draw()}
 }
 window.addEventListener('resize',resize)
 if(typeof ResizeObserver!=='undefined'){
  sizeObserver=new ResizeObserver(entries=>{for(const {target} of entries){const key=Object.keys(elements).find(k=>elements[k]===target);if(key&&config[orient()][key])display(target,key==='context'&&!['live','walk'].includes(mode)?null:config[orient()][key])}})
  Object.values(elements).forEach(el=>sizeObserver.observe(el))
 }
 apply()
 return {open,close,setMode}
}
