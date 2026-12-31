import {suits,order,weaponFor} from './roles.js'
export function roster(from){
 const cards=order.map(n=>{
  const q=suits[n]
  return `<button class="airframe" data-do="choose${n}" aria-label="${q.jp} ${q.id} ${q.name}" style="--ink:${q.color}">
   <span class="nameplate"><b>${q.jp}</b><span>${q.id}</span></span>
   <span class="model"><img draggable="false" src="${q.id}.webp?v=49" alt=""></span>
   <span class="typeName">${q.name}</span>
   <span class="armorStat"><span>HP <b>${q.hp}</b></span><span>加速 <b>${q.boost}</b> m/s</span></span>
   </button>`
 }).join('')
 return `<div class="hangarBody">
  <div class="hangarHead"><svg viewBox="0 0 70 48"><use href="#crest"/></svg><h1 id="hangarTitle">機体選択</h1><small>07TH MOBILE UNIT　/　HANGAR</small>
   <button data-do="cancelSuit" class="frameX" aria-label="選択をやめる"><svg><use href="#close"/></svg></button>
  </div>
  <div class="airframes">${cards}</div>
  <div class="roleStrip" aria-live="polite"><div><b id="roleKind"></b><span id="roleWeapons"></span></div><p id="roleTip"></p></div>
  <div class="hangarActions">
   ${from==='home'?'<button data-do="suitTeam">チーム対戦</button>':''}
   ${from==='bay'?'':'<button data-do="suitInspect"><svg><use href="#cube"/></svg>機体を見る</button>'}
   <button data-do="applySuit">${from==='team'?'編成に反映':from==='bay'?'機体を変更':'この機体に決定'}</button>
  </div></div>`
}
export function indicate(el,role){
 const q=suits[role]
 el.style.setProperty('--frame',q.color)
 for(const n of order)el.querySelector('[data-do="choose'+n+'"]').setAttribute('aria-pressed',String(n===role))
 el.querySelector('#roleKind').textContent=q.style
 el.querySelector('#roleWeapons').textContent=q.slots.map(i=>weaponFor(role,i).jp).join('  /  ')
 el.querySelector('#roleTip').textContent=q.skill
}
