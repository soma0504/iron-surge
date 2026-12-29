// The walk through the carrier as the player sees it: the controls, the signs over the picture, the talk, the
// map and the lift. What is walked through is in tour.js.
import {ROOMS,DECKS,DOORS,NAME,CODE} from './ship.js'
import {CREW,SPOTS,PLACES} from './tales.js'
import {suits} from './roles.js'
import {aboard,hum,play} from './sound.js'
import {GUESTS} from './script.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),KEY='is07-ship'
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'
const ICON={map:'<path d="M9 4 3 6.5V20l6-2.500 6 2.500 6-2.500V4l-6 2.500ZM9 4v13.500M15 6.500V20"/>',view:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',exit:'<path d="M10 3H4v18h6M8 12h13m-6-6 6 6-6 6"/>',run:'<circle cx="15" cy="4.500" r="2"/><path d="m5 11 4-3 4 1 2 4 4 1M12 10l-2 5 4 3 1 4M10 15l-3 4H3"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',save:'<path d="M4 3h13l3 3v15H4ZM8 3v6h8V3M7 21v-8h10v8"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'}
export function playStroll(o){
 const {quality,role,choose,pace,story}=o // story: (ui)=>the scenes that lead through the ship (scenes.js)
 const root=document.createElement('section');root.id='stroll';root.className='loading';root.setAttribute('aria-label',story?'ストーリーモード':'艦内探索')
 root.innerHTML=`<div class="veil"></div><div class="wait" role="status"><b>${NAME}</b><small>強襲揚陸艦 ${CODE}</small><i></i><span>乗艦の準備をしています</span></div>
 <div class="hud" hidden><div class="place"><small></small><b></b></div><div class="arrive" aria-live="polite"><small></small><b></b></div>
 <div class="tools"><button data-a="map" aria-label="艦内図">${icon(ICON.map)}<span>艦内図</span></button><button data-a="view" aria-label="視点の切り替え">${icon(ICON.view)}<span>視点</span></button>${story?`<button data-a="save" aria-label="セーブ">${icon(ICON.save)}<span>セーブ</span></button><button data-a="exit" aria-label="メニュー">${icon(ICON.menu)}<span>メニュー</span></button>`:`<button data-a="exit" aria-label="探索をやめる">${icon(ICON.exit)}<span>戻る</span></button>`}</div>
 <div class="quest" hidden><small>目的</small><b></b></div><div class="way" hidden></div><div class="hint" role="status"></div>
 <div class="dot"></div><div class="tag" hidden></div><div class="stick"><i></i></div><button class="run" data-a="run" aria-pressed="false">${icon(ICON.run)}<span>走る</span></button><button class="act" data-a="act" hidden></button><div class="keys">WASD 移動　ドラッグ 見回す　E 調べる　Shift 走る　M 艦内図　V 視点</div>
 <div class="say" hidden><i class="face" hidden></i><b></b><p></p><small>タップで次へ</small></div></div><div class="picks" hidden></div><button class="pass" data-a="pass">とばす ▸▸</button><div class="caption"><b></b></div><button class="skip" data-a="skip" hidden>艦内へ ▸</button><div class="sheet" hidden></div>`
 document.getElementById('screen').append(root)
 const $=q=>root.querySelector(q),hud=$('.hud'),act=$('.act'),say=$('.say'),sheet=$('.sheet'),stick=$('.stick'),nub=$('.stick i')
 let W=null,tale=null,done=false,end,phase='load',talk=null,near=null,zone='',arriveAt=0,running=false,seen=new Set(),fade=1,want=0,after=null,tip=0
 try{for(const n of JSON.parse(localStorage.getItem(KEY)||'[]'))if(ROOMS[n])seen.add(n)}catch{}
 const finished=new Promise(r=>end=r),down={},axis={x:0,z:0},turn={x:0,y:0};let moveId=null,lookId=null,last=[0,0],start=[0,0,0]
 const progress=k=>{$('.wait i').style.setProperty('--k',Math.round(k*100)+'%')}
 const cut=fn=>{if(after)return;after=fn;want=1}
 // ---- input ------------------------------------------------------------------------------------------
 const place=e=>{const b=stick.getBoundingClientRect(),x=(e.clientX-b.x-b.width/2)/b.width*2,y=(e.clientY-b.y-b.height/2)/b.height*2,r=Math.max(1,Math.hypot(x,y));axis.x=x/r;axis.z=y/r;nub.style.transform=`translate(${axis.x*b.width*.3}px,${axis.z*b.width*.3}px)`}
 const drop=()=>{moveId=lookId=null;axis.x=axis.z=0;nub.style.transform='';for(const k in down)down[k]=false}
 const onDown=e=>{
  const b=e.target.closest?.('button');if(b){e.preventDefault();if(!b.disabled)press(b.dataset.a,b);return}
  if(!sheet.hidden){if(e.target===sheet)close();return}
  if(tale?.talking){tale.tap();return}if(tale?.busy){hurry();return}
  if(talk){speak();return}
  if(phase==='fly'){press('skip');return}
  if(stick.contains(e.target)&&moveId===null){moveId=e.pointerId;try{stick.setPointerCapture(e.pointerId)}catch{}place(e);return}
  if(lookId===null){lookId=e.pointerId;last=[e.clientX,e.clientY];start=[e.clientX,e.clientY,performance.now()]}
 },onMove=e=>{if(e.pointerId===moveId)place(e);else if(e.pointerId===lookId){const k=2.55/Math.max(420,Math.min(innerWidth,innerHeight)*1.15);turn.x+=(e.clientX-last[0])*k;turn.y+=(e.clientY-last[1])*k;last=[e.clientX,e.clientY]}}
 const onUp=e=>{if(e.pointerId===moveId){moveId=null;axis.x=axis.z=0;nub.style.transform=''}else if(e.pointerId===lookId){lookId=null;if(performance.now()-start[2]<260&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<9&&near&&phase==='walk'&&!talk)press('act')}}
 const onKey=e=>{e.stopImmediatePropagation();if(e.repeat||e.metaKey||e.ctrlKey)return;const c=e.code;if(e.type==='keyup'){down[c]=false;return}if(document.activeElement?.closest?.('.sheet')&&(c==='Enter'||c==='Space'))return;down[c]=true
  if(tale?.talking){if(c==='KeyE'||c==='Enter'||c==='Space'){e.preventDefault();if(document.activeElement?.closest?.('.picks'))press('choose',document.activeElement);else tale.tap()}else if(/^Digit[1-3]$/.test(c)){const b=root.querySelectorAll('.picks button')[+c[5]-1];if(b)press('choose',b)}return}if(tale?.busy){hurry();return}
  if(c==='Escape'){if(!sheet.hidden)close();else if(talk)hush();else if(phase==='fly')press('skip');else press('exit')}else if(c==='KeyE'||c==='Enter'||c==='Space'){e.preventDefault();if(phase==='fly')press('skip');else if(talk)speak();else press('act')}else if(c==='KeyM')press('map');else if(c==='KeyV')press('view')}
 const press=(a,b)=>{
  if(done)return
  if(a==='exit'&&!tale){cut(()=>finish());return}
  if(phase==='load')return
  if(tale?.act(a,b)||tale&&(tale.talking||tale.busy))return
  if(a==='skip'){if(phase==='fly')cut(()=>step_in());return}
  if(a==='run'){running=!running;$('.run').setAttribute('aria-pressed',String(running));return}
  if(a==='view'){W.S.third=!W.S.third;aboard('tap');return}
  if(a==='map'){sheet.hidden?map():close();return}
  if(a==='close'){close();return}
  if(a==='go'){const q=PLACES[+b.dataset.i];close();cut(()=>{hush();W.put(q[2],q[3],q[0]);zone=''});return}
  if(a==='floor'){const to=+b.dataset.i;close();if(W.lift(to))aboard('lift');return}
  if(a==='pick'){choose(+b.dataset.i);close();if(tale?.pick(+b.dataset.i)){aboard('sit');return}note('この機体を選んだ',suits[+b.dataset.i].jp+'　'+suits[+b.dataset.i].name+'。次の出撃はこの機体で出る。');return}
  if(a==='act'&&near)use(near)
 }
 const hold=e=>{if(e.cancelable&&!e.target.closest?.('.sheet'))e.preventDefault()}
 root.addEventListener('pointerdown',onDown);root.addEventListener('pointermove',onMove);root.addEventListener('pointerup',onUp);root.addEventListener('pointercancel',onUp);root.addEventListener('touchmove',hold,{passive:false});root.addEventListener('contextmenu',hold);root.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest?.('button');if(b)press(b.dataset.a,b)}})
 addEventListener('keydown',onKey,true);addEventListener('keyup',onKey,true);const hide=()=>{drop();if(document.hidden)hum(null)};document.addEventListener('visibilitychange',hide);addEventListener('blur',drop)
 // ---- talk, notes, sheets ----------------------------------------------------------------------------
 const speak=()=>{if(!talk)return;if(talk.i>=talk.lines.length){hush();return}say.querySelector('b').textContent=talk.name;say.querySelector('p').textContent=talk.lines[talk.i++];say.querySelector('small').textContent=talk.i<talk.lines.length?'タップで次へ':'タップで閉じる';say.hidden=false;aboard('tap')}
 const hush=()=>{talk=null;say.hidden=true},note=(name,text)=>{talk={name,lines:[text],i:0};speak()}
 const close=()=>{sheet.hidden=true;sheet.innerHTML=''}
 function use(q){
  if(q.kind==='story')tale.use(q)
  else if(q.kind==='talk'&&tale)tale.chat(q.who)
  else if(q.kind==='talk'){talk={name:q.c.name+'　'+q.c.job,lines:q.c.lines,i:0};speak()}
  else if(q.kind==='see')note(q.title,q.text)
  else if(q.kind==='sit'){aboard('sit');W.sit(q.seat);if(q.text)note(q.title,q.text)}
  else if(q.kind==='stand')W.S.sit&&(W.S.p.set(...W.S.sit.back),W.S.sit=null)
  else if(q.kind==='lift')floors()
  else if(q.kind==='suit'){const u=suits[q.role];sheet.innerHTML=`<div class="card"><h2>${u.jp}<small>${u.id}　${u.name}</small></h2><p>全高 ${u.height.toFixed(1)} m　重さ ${u.mass.toFixed(1)} t　HP ${u.hp}</p><div class="row"><button class="main" data-a="pick" data-i="${q.role}">この機体で出撃する</button><button data-a="close">やめる</button></div></div>`;sheet.hidden=false}
 }
 function floors(){const at=W.S.cab??0;sheet.innerHTML=`<div class="card lift"><h2>昇降機<small>行き先を選ぶ</small></h2>${[3,2,1,0].map(i=>`<button data-a="floor" data-i="${i}" ${i===at?'disabled':''}><b>${4-i}</b><span>${DECKS[i].jp}<small>${['格納庫・工場・機関室','食堂・乗組員室・医務室・浴室','艦長室・作戦室・ラウンジ','艦橋・上甲板'][i]}</small></span></button>`).join('')}<button data-a="close" class="plain">やめる</button></div>`;sheet.hidden=false}
 function map(){
  const deck=ROOMS[zone]?.deck??0,all=PLACES.length,got=PLACES.filter(q=>seen.has(q[0])).length
  sheet.innerHTML=`<div class="card map"><h2>艦内図<small>訪れた場所 ${got} / ${all}</small><button data-a="close" class="x" aria-label="閉じる">${icon(ICON.close)}</button></h2><canvas width="640" height="420"></canvas><div class="list">${[0,1,2,3].map(f=>`<section><h3>${DECKS[3-f].no}<small>${DECKS[3-f].jp}</small></h3><div>${PLACES.map((q,i)=>q[1]===f?`<button data-a="go" data-i="${i}" class="${seen.has(q[0])?'been':''}${tale?.target===q[0]?' goal':''}">${tale?.target===q[0]?'<i>目的地</i>':''}${ROOMS[q[0]].jp}</button>`:'').join('')}</div></section>`).join('')}</div></div>`
  sheet.hidden=false;plan(sheet.querySelector('canvas'),deck)
 }
 function plan(c,deck){
  const g=c.getContext('2d'),R=Object.entries(ROOMS).filter(([n,q])=>q.deck===deck&&n!=='deck'),W0=640,H0=420;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [,q] of R){x0=Math.min(x0,q.x0);x1=Math.max(x1,q.x1);z0=Math.min(z0,q.z0);z1=Math.max(z1,q.z1)}
  // The bow points left, as on the signs over the doors of a ship's plan
  const k=Math.min((W0-40)/(z1-z0),(H0-54)/(x1-x0)),X=z=>W0/2+(z-(z0+z1)/2)*k,Y=x=>H0/2+14-(x-(x0+x1)/2)*k;g.fillStyle='#071018';g.fillRect(0,0,W0,H0);g.strokeStyle='#59e0ff1c';for(let i=0;i<W0;i+=20){g.beginPath();g.moveTo(i,0);g.lineTo(i,H0);g.stroke()}for(let i=0;i<H0;i+=20){g.beginPath();g.moveTo(0,i);g.lineTo(W0,i);g.stroke()}
  for(const [n,q] of R){const been=seen.has(n);g.fillStyle=n===zone?'#ffb14a55':been?'#59e0ff2e':'#59e0ff12';g.strokeStyle='#59e0ff';g.lineWidth=2;const a=X(q.z0),b=Y(q.x1),w=(q.z1-q.z0)*k,h=(q.x1-q.x0)*k;g.fillRect(a,b,w,h);g.strokeRect(a,b,w,h);const s=Math.min(18,w/q.jp.replace(/ .*/,'').length*1.05,h*.5),t=q.jp.replace(/ .*/,'');if(s>7){g.fillStyle='#e6f7ff';g.font='700 '+s+'px "Hiragino Sans","Noto Sans CJK JP",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,a+w/2,b+h/2)}}
  g.fillStyle='#05222c';g.strokeStyle='#5dffb4';for(const d of DOORS){if(![d.a,d.b].some(n=>ROOMS[n]?.deck===deck&&n!=='deck')||Math.abs(d.y-DECKS[deck].y)>5)continue;const m=(d.from+d.to)/2;g.lineWidth=5;g.beginPath();if(d.ax==='z'){g.moveTo(X(m),Y(d.at-d.w/2));g.lineTo(X(m),Y(d.at+d.w/2))}else{g.moveTo(X(d.at-d.w/2),Y(m));g.lineTo(X(d.at+d.w/2),Y(m))}g.stroke()}
  g.fillStyle='#8fd9ef';g.font='700 17px "Hiragino Sans","Noto Sans CJK JP",sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('◂ 艦首',12,18);g.textAlign='right';g.fillText(DECKS[deck].no+'　'+DECKS[deck].jp,W0-12,18)
  if(zone!=='deck'){const p=W.S.p;g.save();g.translate(X(p.z),Y(p.x));g.rotate(-W.S.yaw+Math.PI);g.fillStyle='#ffb14a';g.beginPath();g.moveTo(13,0);g.lineTo(-8,-8);g.lineTo(-4,0);g.lineTo(-8,8);g.fill();g.restore()}
 }
 // ---- what the story may ask of this screen ------------------------------------------------------------
 const waits=[],settle=at=>{want=at;return fade===at?Promise.resolve():new Promise(end=>waits.push({at,end}))}
 let hinted=0;const hurry=()=>{for(const q of waits)if(q.t!==undefined)q.go=true}
 const ui={root,over:false,why:'',spots:SPOTS,get W(){return W},finish,still:drop,dim:()=>settle(1),lift:()=>settle(0),watch:t=>new Promise(end=>waits.push({t,end})),
  sheet(html){sheet.innerHTML=html;sheet.hidden=false;drop()},hint(t){const e=$('.hint');e.textContent=t;e.classList.add('on');clearTimeout(hinted);hinted=setTimeout(()=>e.classList.remove('on'),6500)},
  caption(t){const e=$('.caption');e.querySelector('b').textContent=t;e.classList.toggle('on',!!t)},sound(n){n==='alarm'?play('alarm'):n==='noise'?aboard('noise'):n==='end'?aboard('arrive'):aboard(n)}}
 // ---- what is in reach -------------------------------------------------------------------------------
 const V=[0,0,0]
 function reach(){
  const S=W.S,p=S.p;if(S.sit)return {kind:'stand',label:'立ち上がる'};if(S.lift)return null
  if(zone.startsWith('lift'))return {kind:'lift',label:'行き先を選ぶ'}
  const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);let best=null,top=0
  const weigh=(q,x,y,z,r,facing=.25)=>{const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d>r||Math.abs(y-p.y)>1.5)return;const c=d>.35?(dx*fx+dz*fz)/d:1;if(c<facing)return;const s=(1.2+c)/(1+d)*(q.who&&tale?.wants(q.who)?q.who.own.name===tale.goal.who?4:3:1);if(s>top){top=s;best=q}}
  for(const q of tale?.spots()||[])if(q.zone===zone)weigh(q,q.p[0],q.p[1],q.p[2],q.r,-.2)
  if(best)return best
  for(const c of W.crew)if(c.at.zone===zone&&!c.at.off&&(tale||c.at.lines))weigh({kind:'talk',label:(c.at.show||c.at.name)+'と話す',c:c.at,who:c},c.root.position.x,c.at.p[1],c.root.position.z,c.at.sit?2.1:2.4)
  for(const q of SPOTS)if(q.zone===zone)weigh(q,q.p[0],q.p[1],q.p[2],q.r,q.kind==='sit'?-.2:.1)
  return best
 }
 function look(now){
  if(W.S.zone!==zone){const was=zone;zone=W.S.zone;const R=ROOMS[zone],d=DECKS[R.deck];$('.place small').textContent=d.no+'　'+d.jp;$('.place b').textContent=R.jp;if(!zone.startsWith('lift')&&!/^(corr|cross|stair|lobby)/.test(zone)){const a=$('.arrive');a.querySelector('small').textContent=seen.has(zone)?d.jp:'はじめて訪れた場所';a.querySelector('b').textContent=R.jp;a.classList.remove('on');void a.offsetWidth;a.classList.add('on')}
   if(!seen.has(zone)){seen.add(zone);try{localStorage.setItem(KEY,JSON.stringify([...seen]))}catch{}}
   if(was)hush()}
  const q=talk||tale?.talking||tale?.busy?null:reach();if((q?.label||'')!==(near?.label||'')||!q!==!near){act.hidden=!q;act.textContent=q?.label||''}near=q
 }
 // ---- the loop ---------------------------------------------------------------------------------------
 function step_in(){phase='walk';W.land();$('.skip').hidden=true;hud.hidden=false;zone='';drop();turn.x=turn.y=0;tip=performance.now();setTimeout(()=>$('.keys')?.classList.add('gone'),9000)}
 function finish(why=''){if(done)return;done=true;ui.over=true;ui.why=why;removeEventListener('keydown',onKey,true);removeEventListener('keyup',onKey,true);document.removeEventListener('visibilitychange',hide);removeEventListener('blur',drop);hum(null);root.remove();end(why)}
 const pressed=(...k)=>k.some(q=>down[q])?1:0
 async function show(){
  try{
   W=await o.game.tour.open(role,quality,progress,()=>!done,story?GUESTS:[]);if(!W||done)return
   if(story){progress(1);await o.ready;if(done)return}
   W.listen((e,x)=>aboard(e,x));let was=0,size=[innerWidth,innerHeight],film=!story&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&location.hash!=='#ship-now';phase=film?'fly':'walk';W.begin(film);root.classList.remove('loading');$('.wait').remove();if(film)$('.skip').hidden=false;else step_in()
   pace.use('ship-'+quality,1,1.1)
   await new Promise(over=>{
    finished.then(over)
    const beat=now=>{
     if(done)return;requestAnimationFrame(beat);if(was&&now-was<14.5||document.hidden){if(document.hidden)was=0;return}
     const raw=was?(now-was)/1000:1/60,dt=Math.min(.1,raw);was=now
     if(size[0]!==innerWidth||size[1]!==innerHeight){size=[innerWidth,innerHeight];o.game.tour.fit(quality)}
     const still=!sheet.hidden||!!after||!!tale&&(tale.talking||tale.busy),A={x:still?0:clamp(axis.x+pressed('KeyD')-pressed('KeyA'),-1,1),z:still?0:clamp(axis.z+pressed('KeyS')-pressed('KeyW'),-1,1),run:running||!!pressed('ShiftLeft','ShiftRight'),yaw:still?0:turn.x+(pressed('ArrowRight')-pressed('ArrowLeft'))*dt*1.9,pitch:still?0:turn.y+(pressed('ArrowDown')-pressed('ArrowUp'))*dt*1.3};turn.x=turn.y=0
     if(W.S.sit&&(Math.abs(A.x)>.4||Math.abs(A.z)>.4))hush()
     W.step(dt,A);if(phase==='walk'&&!W.S.fly)look(now);if(phase==='fly'&&W.S.fly?.t>9.6)press('skip')
     W.draw(dt);tale?.frame(dt);const R=ROOMS[W.S.zone];hum(W.S.fly||W.S.zone==='deck'?{wind:.75,jet:.10}:{idle:W.S.zone==='engine'?.62:W.S.zone==='hangar'?.26:.14,wind:0,jet:W.S.zone==='engine'?.10:0,lift:W.S.lift?.stage===1})
     fade+=(want>fade?1:-1)*Math.min(Math.abs(want-fade),dt*3.4);$('.veil').style.opacity=fade.toFixed(3);for(const q of waits.splice(0)){if(q.t!==undefined?(q.t-=dt)<=0||q.go:fade===q.at||want!==q.at)q.end();else waits.push(q)}if(after&&fade>=1){const f=after;after=null;want=0;f()}
     if(now-tip>1500){const q=pace.frame(raw,now);if(q)o.game.size(q)}
    };fade=1;want=0;if(story){want=1;tale=story(ui);tale.begin()}requestAnimationFrame(beat)
   })
  }finally{finish();o.game.tour.close(quality)}
 }
 return {finished,show,progress,finish,get W(){return W},press,get phase(){return phase},get tale(){return tale},get why(){return ui.why}}
}
