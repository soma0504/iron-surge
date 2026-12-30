// The sights of the pilot's guns. The carbine has an open window under a hood with a lit mark in its glass: nothing is
// enlarged, the gun comes up and the mark lies on what will be hit. The launcher has a small screen that shows
// warmth, and there the picture is drawn enlarged once the screen stands before the eye.
// Aim, range and damage are those of the gun without the sight: the middle of the cross is where the shot goes.
import {clamp} from './parts.js'
import {infantry} from './foot.js'
const RISE=.20,SINK=.13,OPEN=.80
export const POWERS=[4,8]
const id=n=>document.getElementById(n)

// Lines are drawn twice, a broad dark one under a thin bright one, so that they hold on snow and in shade.
const rule=(d,w,c,back)=>`<path d="${d}" stroke="${back}" stroke-width="${w+.9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`
// The lit mark in the carbine's glass, the same as on the model: a ring with a point in it.
function mark(){
 return '<circle r="15.6" fill="none" stroke="#2a0500" stroke-opacity=".32" stroke-width="4"/><circle r="15.6" fill="none" stroke="#ff5a34" stroke-width="2"/><circle r="4.6" fill="#ff5a34" fill-opacity=".28"/><circle r="2.6" fill="#ff7a55"/>'
}
function warmth(){
 const c='#e6fff1',b='#04120c99';let d='M-34 0H-9M9 0H34M0 -26V-9M0 9V32',t=''
 for(let i=1;i<=5;i++)t+=`M${-(9-i)*.62} ${9+i*4.4}H${(9-i)*.62}`
 let e='';for(const x of [-1,1])for(const y of [-1,1])e+=`M${x*46} ${y*28}V${y*38}H${x*34}M${x*13} ${y*5}V${y*9}H${x*8}`
 return `<g fill="none" stroke-linecap="square">${rule(d,.5,c,b)}${rule(t,.42,c,b)}${rule(e,.7,c,b)}</g><circle r="1.05" fill="#ff5a38"/>`
}

// The looks travel with the code, so that a phone never has the one without the other.
const STYLE=`
#litMark{position:absolute;left:50%;top:50%;width:13.1vh;aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;filter:drop-shadow(0 0 3px #ff3c1c90)}
#litMark svg{width:100%;height:100%;display:block}
#hud.sighted :is(#notice,#floorGuide,#orders){visibility:hidden}
#glass{--w:min(118vh,76vw);position:absolute;inset:0;overflow:hidden;pointer-events:none;color:#e6fff1}
#glass .eyepiece{position:absolute;left:50%;top:50%;width:var(--w);aspect-ratio:1.32;border-radius:5vmin;overflow:hidden;transform:translate(-50%,-50%);box-shadow:0 0 0 1px #000,0 0 0 2.2vmin #0a0d0f,0 0 0 2.7vmin #20272b,0 0 0 3vmin #0b0e10,0 0 0 200vmax #030506}
#glass .eyepiece:after{content:'';position:absolute;inset:-1px;border-radius:5vmin;box-shadow:inset 0 0 0 .3vmin #cfe9da2e,inset 0 0 6vmin .5vmin #000b;background:repeating-linear-gradient(0deg,#00000026 0 1px,transparent 1px 3px)}
#glass .rule{position:absolute;inset:0;width:100%;height:100%}
#glass .burst{position:absolute;left:18%;right:18%;bottom:-16%;height:52%;border-radius:50%;opacity:0;background:radial-gradient(closest-side,#fff,#ffffff80 40%,transparent)}
#glass .read{position:absolute;left:12%;right:12%;bottom:9%;display:grid;grid-template-columns:1fr 1fr;gap:6%;align-items:center;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 7px #000a;white-space:nowrap}
#glass .read b{font:700 clamp(13px,3.9vmin,28px)/1 monospace;text-align:right}
#glass .read small{font:700 clamp(12px,3.3vmin,20px)/1 monospace,sans-serif}
#glass.over .read b{color:#ff8468}
#glass .tag{position:absolute;left:4.5%;top:4.5%;font:700 clamp(10px,2.7vmin,16px)/1 sans-serif;text-shadow:0 0 4px #000}
#glass button{position:absolute;pointer-events:auto;right:calc(50% - var(--w)*.5 + 3.5vmin);top:calc(50% - var(--w)*.379 + 3vmin);width:54px;height:40px;border:1px solid #cfe9da90;border-radius:7px;background:#0b1114e0;color:#e6fff1;font:700 17px monospace;letter-spacing:0}
#glass :is(#glassSwap,#glassLoad){display:none;height:44px;font-size:20px}
#hud.glassed :is(#notice,#floorGuide,#orders,#mission,#capture,#radio){visibility:hidden}
#hud.glassed #matchHUD{opacity:.62}
#hud:is(.glassed,.sighted) #actions button[data-do=fire]{border-color:#ffd9a0;box-shadow:0 0 14px #ffb45a55}
#actions button#scopeKey{bottom:calc(100% + var(--key)*.10);right:4%;letter-spacing:0;font-size:12px}
#actions button#scopeKey small{font-size:clamp(9px,1.25vmax,13px);letter-spacing:-.06em}
#actions button#scopeKey svg{width:1.55em;height:1.55em}
#actions #scopeKey[aria-pressed=true]{border-color:#ffd9a0;background:#5a3a12d9;color:#ffe6c0}
@media(orientation:portrait){#litMark{width:9.4vh}#glass{--w:98vw}#glass .eyepiece{aspect-ratio:1.06}#glass button{top:calc(50% - var(--w)*.472 + 3vmin)}}
@media(orientation:landscape){
 #hud.glassed #suit{visibility:hidden}
 #hud.glassed #matchBoard{left:0;right:0;top:0;width:auto;transform:none}
 #hud.glassed .scores{width:200px;position:absolute;left:max(1.6vw,env(safe-area-inset-left));top:calc(max(2vh,env(safe-area-inset-top)) + clamp(84px,27vh,190px));margin:0;transform:scale(.78);transform-origin:0 0}
 #glass :is(#glassSwap,#glassLoad){display:block;top:calc(50% - var(--w)*.379 + 3vmin + 46px)}
 #glass #glassLoad{top:calc(50% - var(--w)*.379 + 3vmin + 96px)}
}
`
export function telescope(s,hooks){
 document.head.appendChild(document.createElement('style')).textContent=STYLE
 const g=s.glass={want:false,k:0,on:false,mag:POWERS[0],gun:0,tele:false,near:false,wait:0,turnX:0,turnY:0,yaw:0,pitch:0},hud=id('hud')
 const box=document.createElement('div');box.id='glass';box.hidden=true
 box.innerHTML=`<div class="eyepiece"><svg class="rule at2" viewBox="-66 -50 132 100" aria-hidden="true">${warmth()}</svg><i class="burst"></i><div class="read"><b></b><small></small></div><span class="tag">TS-4　熱線映像</span></div>`+
  '<button data-do="glassPower" id="glassPower" aria-label="スコープの倍率を切替"></button><button data-do="weapon" id="glassSwap" aria-label="武器を切替">⇄</button><button data-do="reloadGun" id="glassLoad" aria-label="リロード">↻</button>'
 hud.prepend(box)
 const lit=document.createElement('div');lit.id='litMark';lit.hidden=true;lit.innerHTML='<svg viewBox="-26 -26 52 52" aria-hidden="true">'+mark()+'</svg>';hud.prepend(lit)
 const key=document.createElement('button');key.id='scopeKey';key.hidden=true;key.dataset.do='scope';key.setAttribute('aria-label','スコープ');key.setAttribute('aria-pressed','false')
 key.innerHTML='<svg viewBox="0 0 32 32"><path d="M16 5a11 11 0 1 0 0 22 11 11 0 0 0 0-22ZM16 2v9M16 21v9M2 16h9M21 16h9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="none"/></svg><small>スコープ</small>'
 id('actions').prepend(key)
 const eye=box.querySelector('.eyepiece'),burst=box.querySelector('.burst'),far=box.querySelector('.read b'),note=box.querySelector('.read small'),power=id('glassPower')
 const put=(el,t)=>{if(el.textContent!==t)el.textContent=t}
 let press=null
 function set(want){
  want=!!want;if(g.want===want)return
  g.want=want;hooks.sound(want?'sightUp':'sightDown');key.setAttribute('aria-pressed',String(want))
 }
 function turn(step=1){if(!g.tele)return;g.mag=POWERS[(POWERS.indexOf(g.mag)+step+POWERS.length)%POWERS.length];hooks.sound('click');put(power,'×'+g.mag)}
 put(power,'×'+g.mag)
 return Object.assign(g,{
  set,turn,
  drop(){if(g.want)set(false);g.k=0;g.on=g.tele=g.near=false;press=null},
  // A tap leaves the sight up until the next tap. Whoever keeps the finger down has it up for that long.
  // Either way the same finger steers.
  down(pointer,now){press={pointer,was:g.want,now};if(!g.want)set(true)},
  up(pointer,now,moved){
   if(press?.pointer!==pointer)return
   const long=now-press.now>320;if(press.was?!long&&moved<14:long)set(false);press=null
  },
  // How much slower the view turns while the sight is up.
  slow(){return 1+((g.gun?1.15/g.mag:.62)-1)*(g.want||g.on?clamp(g.k*1.2):0)},
  step(dt,c,can){
   if(!can){if(g.want||g.k)this.drop();return}
   const u=c.pilot,rush=!!(u.jet||s.boosting)
   // Setting off lowers the gun. Asked for on the move, it comes up as soon as the burst is over.
   if(rush&&!g.rush&&g.want)set(false)
   g.rush=rush
   if(g.gun!==u.weapon){g.gun=u.weapon;g.wait=.22}
   g.wait=Math.max(0,g.wait-dt)
   const up=g.want&&!rush&&!(u.reload>0)&&!g.wait
   if(up&&!g.k&&s.cam!==1)g.k=.42
   g.k=clamp(g.k+(up?dt/RISE:-dt/SINK));if(!up&&s.cam!==1&&g.k<.42)g.k=0
   g.on=g.k>=OPEN;g.tele=g.on&&g.gun===1;g.near=s.cam!==1&&g.gun===0&&g.k>0;u.scope=g.k
   const e=1-Math.exp(-dt*11),x=dt>0?(u.yaw-g.yaw)/dt:0,y=dt>0?(u.pitch-g.pitch)/dt:0;g.yaw=u.yaw;g.pitch=u.pitch
   if(Math.abs(x)<9&&Math.abs(y)<9){g.turnX+=(clamp(x*1.6,-1,1)-g.turnX)*e;g.turnY+=(clamp(y*1.6,-1,1)-g.turnY)*e}
   u.leanX=s.motion?g.turnX:0;u.leanY=s.motion?g.turnY:0
  },
  paint(c,foot){
   if(key.hidden===foot)key.hidden=!foot
   if(box.hidden===g.tele)box.hidden=!g.tele
   const aims=g.on&&!g.tele;if(lit.hidden===aims)lit.hidden=!aims
   hud.classList.toggle('glassed',g.tele);hud.classList.toggle('sighted',aims)
   if(!g.tele)return
   const u=c.pilot,w=infantry[1],d=c.sight(999).distance,over=d>w.reach
   box.classList.toggle('over',over)
   put(far,(d>=999?'--- m':Math.round(d)+' m')+(over?' 射程外':' '+(d/88).toFixed(1)+'秒'));put(note,(u.reload>0?'装填中':'残弾 '+u.mag[1])+' HP '+Math.ceil(u.hp))
   const open=clamp((g.k-OPEN)/(1-OPEN)),kick=s.motion?u.recoil||0:0
   eye.style.transform=`translate(-50%,-50%) scale(${(.80+.20*open+.012*kick).toFixed(3)})`
   const f=clamp((u.flash||0)*15);if(burst.dataset.v!==f.toFixed(1)){burst.dataset.v=f.toFixed(1);burst.style.opacity=f*.75}
  }
 })
}
