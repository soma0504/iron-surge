// The pages of the story outside the story itself: the entry with its records, saving, the end of a chapter.
import {CHAPTERS,TITLE,NAMES} from './script.js'
import {fresh,lasted,stamp,outlook,tidyName} from './saga.js'
import {suits} from './roles.js'
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
const line=s=>{const q=CHAPTERS[s.ch];return `<b>第${q.no}話　${esc(q.title)}</b><span>${esc(outlook(s))}</span><small>${esc(s.name)}　${lasted(s.time)}　${stamp(s.date)}${s.easy?'　やさしい':''}</small>`}
export function saveSheet(book,note=''){
 return `<div class="card story slots"><h2>セーブ<small>${esc(note||'保存する枠を選ぶ')}</small></h2>${book.slots.map((s,i)=>`<button class="slot${s?'':' free'}" data-a="slot" data-i="${i}"><em>${i+1}</em><div>${s?line(s):'<b>空き</b><span>ここに保存する</span>'}</div></button>`).join('')}<button class="main" data-a="close">とじる</button></div>`
}
// The entry page. Resolves with {save} to play, {solo:true} for the old single defence, or null.
export function openBook(book,{role=0,note=''}={}){
 const el=document.createElement('section');el.id='saga';el.setAttribute('role','dialog');el.setAttribute('aria-label','ストーリーモード');document.getElementById('screen').append(el)
 let page='home',end,ask=null,name=NAMES,easy=false,msg=note;const result=new Promise(r=>end=r)
 const back='<button class="back" data-b="home" aria-label="戻る">‹　戻る</button>'
 const pages={
  home:()=>`<div class="top"><small>STORY MODE</small><h1>${TITLE}</h1></div><p class="lead">母艦カザキリと、第07機動隊の物語。艦の中を歩き、人と話し、出撃する。</p>${msg?`<p class="msg">${esc(msg)}</p>`:''}
   <div class="list">${book.auto?`<button class="go" data-b="auto"><em>つづきから</em><div>${line(book.auto)}</div></button>`:''}
   <button class="${book.auto?'':'go '}plain" data-b="new"><em>はじめから</em></button>${book.slots.some(Boolean)?'<button class="plain" data-b="load"><em>ロード</em></button>':''}${book.open?'<button class="plain" data-b="pick"><em>章を選ぶ</em></button>':''}<button class="plain small" data-b="move">データの引き継ぎ</button><button class="plain small" data-b="solo">迎撃任務だけ遊ぶ</button></div>`,
  new:()=>`${back}<h2>はじめから</h2><label class="field">パイロットの名前<input id="sagaName" maxlength="8" value="${esc(name)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>
   <div class="field">難しさ<div class="two"><button data-b="hard" aria-pressed="${!easy}"><b>ふつう</b><small>対戦と同じ手応え</small></button><button data-b="soft" aria-pressed="${easy}"><b>やさしい</b><small>受けるダメージが約半分</small></button></div></div>
   ${book.auto?'<p class="fine">いまの「つづきから」は新しい記録に置きかわるよ。セーブした枠はそのまま残る。</p>':''}<button class="go start" data-b="begin"><em>この内容ではじめる</em></button>`,
  load:()=>`${back}<h2>ロード</h2><div class="list">${book.slots.map((s,i)=>s?`<div class="pair"><button class="slot" data-b="slot${i}"><i>${i+1}</i><div>${line(s)}</div></button><button class="bin" data-b="bin${i}" aria-label="枠${i+1}を消す">${ask===i?'消す？':'×'}</button></div>`:`<div class="slot free"><i>${i+1}</i><div><b>空き</b></div></div>`).join('')}</div>`,
  pick:()=>`${back}<h2>章を選ぶ</h2><p class="fine">名前と難しさは、最後に遊んだ記録を引きつぐ。</p><div class="list grid">${CHAPTERS.map((q,i)=>i<=book.open?`<button class="slot" data-b="ch${i}"><i>${q.no}</i><div><b>${esc(q.title)}</b><span>${esc(q.place)}</span></div></button>`:`<div class="slot free"><i>${q.no}</i><div><b>？？？</b></div></div>`).join('')}</div>`,
  move:()=>`${back}<h2>データの引き継ぎ</h2><p class="fine">記録はこの端末のこのブラウザーの中にある。別の端末やGitHub版に移すときは、下の文字をぜんぶコピーして、移す先で貼り付けてね。</p>
   <textarea id="sagaCode" spellcheck="false" autocomplete="off" aria-label="引き継ぎの文字">${book.any||book.open?esc(book.pack()):''}</textarea><div class="two"><button data-b="copy"><b>コピー</b></button><button data-b="paste"><b>貼り付けた文字を読みこむ</b></button></div>${msg?`<p class="msg">${esc(msg)}</p>`:''}`
 }
 function show(p){page=p;el.innerHTML=`<div class="shade"></div><button class="shut" data-b="close" aria-label="閉じる"><svg><use href="#close"/></svg></button><div class="sheet ${p}">${pages[p]()}</div>`;const n=el.querySelector('#sagaName');if(n)n.oninput=()=>{name=n.value}}
 function finish(v){removeEventListener('keydown',key,true);el.remove();end(v)}
 const latest=()=>book.auto||book.slots.filter(Boolean).sort((a,b)=>b.date-a.date)[0]
 async function press(b){
  if(b==='close'){finish(null);return}
  if(b==='home'){ask=null;msg='';show('home');return}
  if(b==='auto'){finish({save:structuredClone(book.auto)});return}
  if(b==='solo'){finish({solo:true});return}
  if(['new','load','pick','move'].includes(b)){msg='';ask=null;if(b==='new'){const l=latest();name=l?.name||NAMES;easy=!!l?.easy}show(b);return}
  if(b==='hard'||b==='soft'){easy=b==='soft';show('new');return}
  if(b==='begin'){finish({save:fresh(name,easy,role)});return}
  if(b.startsWith('slot')){const s=book.slots[+b[4]];if(s)finish({save:structuredClone(s)});return}
  if(b.startsWith('bin')){const i=+b[3];if(ask===i){book.drop(i);ask=null;if(!book.slots.some(Boolean)){show('home');return}}else ask=i;show('load');return}
  if(b.startsWith('ch')){const l=latest(),s=fresh(l?.name||NAMES,!!l?.easy,l?.role??role);s.ch=+b[2];s.items={...l?.items};s.flags={...l?.flags};s.time=l?.time||0;finish({save:s});return}
  const area=el.querySelector('#sagaCode')
  if(b==='copy'){let ok=false;try{await navigator.clipboard.writeText(area.value);ok=true}catch{area.focus();area.select();try{ok=document.execCommand('copy')}catch{}}msg=ok?'コピーした':'文字を長押しして、コピーしてね';const v=area.value;show('move');el.querySelector('#sagaCode').value=v;return}
  if(b==='paste'){const v=area.value;if(book.unpack(v)){msg='読みこんだ。つづきから遊べるよ';show('home')}else{msg='読みこめなかった。文字が最後までそろっているか見てね';show('move');el.querySelector('#sagaCode').value=v}}
 }
 el.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){e.stopPropagation();press(b.dataset.b)}else e.stopPropagation()})
 for(const k of ['pointerdown','pointermove','pointerup'])el.addEventListener(k,e=>e.stopPropagation())
 const key=e=>{if(e.target.matches?.('input,textarea')){if(e.code==='Escape')e.target.blur();e.stopImmediatePropagation();return}if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();page==='home'?finish(null):press('home')}else e.stopImmediatePropagation()}
 addEventListener('keydown',key,true);show('home');return result
}
// The end of a chapter: what it was, what it brought, and where to go from here.
export function chapterEnd(chapter,save,{pay=0,last=false,kept=true}){
 const el=document.createElement('section');el.className='curtain black ending';document.getElementById('screen').append(el);const next=CHAPTERS[chapter.no]
 el.innerHTML=`<div class="page on"><div class="chapter"><small>第${chapter.no}話</small><h1>${esc(chapter.title)}</h1><i></i><span>${last?'物語 完':'終わり'}</span></div><dl><div><dt>プレイ時間</dt><dd>${lasted(save.time)}</dd></div><div><dt>補給ポイント</dt><dd>+${pay}</dd></div></dl><p class="kept">${kept?last?'すべての章を、いつでも選び直せるよ。':'記録した。':'この端末には記録できなかった。タイトルの「データの引き継ぎ」で控えを残してね。'}</p><div class="two">${last?'':`<button class="main" data-b="next">第${next.no}話へ</button>`}<button data-b="title">タイトルに戻る</button></div></div>`
 return new Promise(end=>{const done=v=>{removeEventListener('keydown',key,true);el.remove();end(v)};const key=e=>{if(e.code==='Escape'||e.code==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)done(e.code==='Enter'&&!last?'next':'title')}else e.stopImmediatePropagation()};addEventListener('keydown',key,true);el.addEventListener('pointerdown',e=>e.stopPropagation());el.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-b]');if(b)done(b.dataset.b)})})
}
export {tidyName,suits}
