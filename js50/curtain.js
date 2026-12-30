// Words on black: the lines a chapter opens with, its name, what passes in between, and the names at the end.
import {CREDITS} from './script.js'
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';').replace(/\n/g,'<br>')
const make=cls=>{const e=document.createElement('section');e.className='curtain '+cls;document.getElementById('screen').append(e);return e}
// pages: texts one after the other. card: {no,title,place}, shown last.
export function curtain(pages,{card=null,hold=false}={}){
 const el=make('black'),list=[...pages.map(t=>`<p>${esc(t)}</p>`),...card?[`<div class="chapter"><small>第${card.no}話</small><h1>${esc(card.title)}</h1><i></i><span>${esc(card.place)}</span></div>`]:[]]
 el.innerHTML='<div class="page"></div><button class="pass" type="button">とばす ▸▸</button>';const page=el.querySelector('.page');let i=-1,timer=0,end,over=false
 const done=new Promise(r=>end=r)
 function finish(){if(over)return;over=true;clearTimeout(timer);removeEventListener('keydown',key,true);el.classList.add('gone');setTimeout(()=>el.remove(),hold?60:420);end()}
 function next(){
  clearTimeout(timer);if(over)return;if(++i>=list.length){finish();return}
  page.classList.remove('on');timer=setTimeout(()=>{page.innerHTML=list[i];void page.offsetWidth;page.classList.add('on');const n=page.textContent.length;timer=setTimeout(next,i===list.length-1&&card?3300:1500+n*118)},i?430:60)
 }
 const key=e=>{if(['Enter','Space','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)e.code==='Escape'?finish():next()}}
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(e.target.closest('.pass'))finish();else if(performance.now()-born>250)next()});el.addEventListener('contextmenu',e=>e.preventDefault())
 const born=performance.now();addEventListener('keydown',key,true);next();return {done,finish}
}
// The names run up over the ship on its way home.
export function rollCall(say){
 const el=make('roll');el.innerHTML='<div class="names">'+CREDITS.map(([h,t],i)=>i?`<section${h?'':' class="last"'}><h3>${esc(h)}</h3><p>${esc(say(t))}</p></section>`:`<section class="head"><small>IRON SURGE</small><h1>${esc(h)}</h1></section>`).join('')+'</div><button class="pass" type="button">とばす ▸▸</button>'
 const names=el.querySelector('.names'),total=44e3
 return new Promise(end=>{
  let over=false,fast=false;const finish=()=>{if(over)return;over=true;run.cancel();removeEventListener('keydown',key,true);el.classList.add('gone');setTimeout(()=>el.remove(),600);end()}
  const top=innerHeight,run=names.animate([{transform:`translateY(${top}px)`},{transform:`translateY(${-Math.max(0,names.scrollHeight-top*.56)}px)`}],{duration:total-5000,easing:'linear',fill:'both'});run.onfinish=()=>setTimeout(finish,4600)
  const key=e=>{if(['Enter','Space','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)finish()}}
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(e.target.closest('.pass'))finish();else{fast=!fast;run.playbackRate=fast?3:1}});addEventListener('keydown',key,true)
 })
}
