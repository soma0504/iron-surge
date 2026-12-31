// The wardrobe and the supply draw. Points are earned by playing and cannot be bought; what comes out of
// the crate changes how things look and nothing else.
import {SKINS,KINDS,RANK,skin,fitting} from './skins.js'
import {suits} from './roles.js'
const KEY='is07-locker',COST=100,SURE=30,TOP=100,GIFT=1000,ORDER=[0,1,2,3],HIGH=['SSR','UR']
const short={mech:'機体',arms:'機体の武器',suit:'スーツ',gun:'銃',cabin:'操縦席'}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
const dice=()=>{try{return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296}catch{return Math.random()}}
const blank=()=>({v:1,p:GIFT,own:{},wear:{mech:[null,null,null,null],arms:[null,null,null,null],suit:null,gun:null,cabin:null},n:0,m:0,total:0,day:''})
// The first skins fitted every machine. Whoever owns one has its counterpart for each of the four now.
const HEIRS={'m-sand':['m0-sand','m1-mud','m2-jungle','m3-works'],'m-snow':['m0-coast','m1-rust','m2-snow','m3-rescue'],'m-quilt':['m0-quilt','m1-tiger','m2-rubble','m3-hex'],'m-night':['m0-dazzle','m1-forge','m2-night','m3-foil'],'m-gold':['m0-gold','m1-silver','m2-bronze','m3-jade'],
 'a-primer':['a0-primer','a1-black','a2-walnut','a3-orange'],'a-snow':['a0-sand','a1-rust','a2-snow','a3-olive'],'a-hazard':['a0-hazard','a1-tiger','a2-digital','a3-circuit'],'a-heat':['a0-heat','a1-damask','a2-scale','a3-foil'],'a-gold':['a0-gold','a1-silver','a2-nacre','a3-brass']}

// Only names that exist, only skins that are owned: whatever was saved, or came in from the other end of the line.
export function tidy(w,own=null){
 const ok=(id,kind,role)=>{id=typeof id==='string'?HEIRS[id]?.[role]??id:null;const q=skin(id,kind,role);return q&&(!own||own[id])?id:null},o=blank().wear
 for(const k of ['mech','arms'])for(const i of ORDER)o[k][i]=ok(w?.[k]?.[i],k,i)
 for(const k of ['suit','gun','cabin'])o[k]=ok(w?.[k],k)
 return o
}
export class Store{
 constructor(){
  this.d=blank()
  try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o?.v===1){const own={};for(const q of SKINS)if(o.own?.[q.id]>0)own[q.id]=o.own[q.id]|0
   for(const k in HEIRS)if(o.own?.[k]>0)for(const id of HEIRS[k])own[id]??=1
   this.d={v:1,p:Math.max(0,o.p|0),own,wear:tidy(o.wear,own),n:Math.max(0,o.n|0),m:Math.max(0,o.m|0),total:Math.max(0,o.total|0),day:String(o.day||'')}}}catch{}
 }
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch{}}
 get free(){return this.d.day!==today()}
 has(id){return !id||!!this.d.own[id]}
 worn(kind,role){const w=this.d.wear[kind];return Array.isArray(w)?w[role]:w}
 put(kind,role,id){if(!this.has(id)||id&&!skin(id,kind,role))return;const w=this.d.wear;if(Array.isArray(w[kind]))w[kind][role]=id;else w[kind]=id;this.save()}
 earn(n){this.d.p+=n;this.save()}
 swap(id){const q=skin(id);if(!q||this.has(id)||this.d.p<RANK[q.rare].price)return false;this.d.p-=RANK[q.rare].price;this.d.own[id]=1;this.save();return true}
 // One try. What is not owned yet comes three times as often as what is, within its rank.
 one(floor){
  const d=this.d;d.n++;d.m++;d.total++
  const x=dice(),u=RANK.UR.chance,v=u+RANK.SSR.chance,rare=d.m>=TOP||x<u?'UR':d.n>=SURE||x<v?'SSR':floor||x<v+RANK.SR.chance?'SR':'R'
  if(HIGH.includes(rare))d.n=0;if(rare==='UR')d.m=0
  const list=SKINS.filter(q=>q.rare===rare),w=list.map(q=>d.own[q.id]?1:3);let k=dice()*w.reduce((a,b)=>a+b,0),i=0;while(i<list.length-1&&(k-=w[i])>=0)i++
  const q=list[i],fresh=!d.own[q.id],back=fresh?0:RANK[rare].back
  d.own[q.id]=(d.own[q.id]||0)+1;d.p+=back;return {q,fresh,back}
 }
 // Paid and decided here, before anything moves on the screen: closing the game half-way loses nothing.
 draw(n){
  if(n===1&&this.free)this.d.day=today()
  else{if(this.d.p<COST*n)return null;this.d.p-=COST*n}
  const out=[];for(let i=0;i<n;i++)out.push(this.one(n===10&&i===9&&!out.some(e=>e.q.rare!=='R')));this.save();return out
 }
}
// What a battle is worth.
export function wages(win,stats,team){
 const lines=[[win?'勝利':'参加',win?120:60]];if(!team)return [['任務'+(win?'達成':'参加'),win?60:20]]
 const ko=Math.min(12,stats?.ko|0),help=Math.min(12,stats?.assist|0),caps=Math.min(8,(stats?.caps|0)+(stats?.link|0))
 if(ko)lines.push(['撃破',ko*8]);if(help)lines.push(['援護',help*3]);if(caps)lines.push(['拠点',caps*5]);return lines
}

const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>n.toLocaleString('ja-JP')
const pic=(id,kind,role)=>'skins/'+(id||'base-'+kind+(kind==='mech'||kind==='arms'?role:''))+'.webp?v=54'
const whose=q=>q.role===undefined?'':suits[q.role].jp,best=got=>['UR','SSR','SR'].find(r=>got.some(e=>e.q.rare===r))||'R'
const svg={x:'<svg viewBox="0 0 24 24"><use href="#close"/></svg>',lock:'<svg viewBox="0 0 24 24"><path d="M6 11V8a6 6 0 0 1 12 0v3M4 11h16v10H4Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',box:'<svg viewBox="0 0 24 24"><use href="#cube"/></svg>',shirt:'<svg viewBox="0 0 24 24"><path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3q-4 4-8 0Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'}
const CSS=`
#lkKeys{position:absolute;right:max(4vw,env(safe-area-inset-right));top:calc(max(5.2vh,env(safe-area-inset-top)) + 52px);display:flex;flex-direction:column;gap:8px;z-index:3}
#lkKeys button,.lk button,#draw button{font:600 14px Arial,"Hiragino Sans",sans-serif;letter-spacing:.06em;color:#eef6fa;background:#0d2030e6;border:1px solid #7190a199;border-radius:3px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:.5em}
#lkKeys button{height:40px;padding:0 14px;background:#06121bd9}#lkKeys svg{width:1.25em;height:1.25em;stroke:currentColor;fill:none;stroke-width:1.8}
#lkKeys .go{border-color:#ffb65aa8;color:#ffd9a1;background:#2b1d10e0;position:relative}#lkKeys .go i{font:700 11px monospace;background:#ff5a3c;color:#fff;border-radius:2px;padding:2px 5px;font-style:normal}
.lk{position:absolute;z-index:12;color:#eef6fa;font-family:Arial,"Hiragino Sans",sans-serif;background:linear-gradient(90deg,#07121be6,#0a1a26f5 12%);border-left:1px solid #54718788;right:0;top:0;bottom:0;width:min(47vw,560px);padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) 14px;display:flex;flex-direction:column;gap:8px}
.lk *{touch-action:pan-x}.lk[hidden]{display:none}
.lkTop{display:flex;align-items:center;gap:8px}.lkTop h2{font-size:17px;letter-spacing:.14em;margin:0;flex:1;white-space:nowrap}
.lkTop b,.drPts{font:700 15px monospace;color:#ffd08a;white-space:nowrap}.lkTop button{height:36px;padding:0 11px}.lkTop .lkX{width:36px;padding:0}.lk svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2}
.lk .lkGo{border-color:#ffb65a;color:#ffd9a1;background:#3a2412}
.lkTabs{display:grid;grid-template-columns:repeat(5,auto);gap:4px}.lkTabs button{height:36px;font-size:13px;letter-spacing:0;padding:0 2px;white-space:nowrap}
.lk [aria-pressed=true]{border-color:#83efe0;color:#a5fff0;background:#12484b}
.lkRole{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.lkRole button{height:30px;font-size:12px;letter-spacing:0}
.lkRow{display:flex;gap:7px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 6px;flex:1 1 auto;min-height:92px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.lkRow::-webkit-scrollbar{display:none}
.lk .lkCard{position:relative;flex:0 0 auto;height:100%;aspect-ratio:.86;max-height:190px;padding:0;overflow:hidden;border-color:var(--rk,#7190a1);background:#0a1722;align-items:flex-end}
.lkCard img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.lkCard span{position:relative;width:100%;font-size:12px;letter-spacing:0;padding:14px 4px 5px;background:linear-gradient(0deg,#050c12ee 35%,#050c1200);text-align:center;white-space:nowrap}
.lkCard em,.drCard em{position:absolute;left:0;top:0;font:italic 800 13px Arial;padding:2px 7px 2px 5px;color:#0b1015;background:var(--rk);clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
.lkCard.no img{filter:grayscale(.75) brightness(.38)}.lkCard .lkLock{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);color:#c9d8e0;width:24px;height:24px}
.lkCard u{position:absolute;right:4px;top:4px;font:700 11px Arial;text-decoration:none;background:#83efe0;color:#06201d;border-radius:2px;padding:2px 5px}
.lk .lkCard.on{outline:2px solid #eaf8ff;outline-offset:-1px}
.lkInfo{flex:none;min-height:52px}.lkInfo h3{margin:0 0 3px;font-size:16px;letter-spacing:.06em}.lkInfo h3 small{font:italic 800 13px Arial;color:var(--rk);margin-right:6px}.lkInfo p{margin:0;font-size:13px;line-height:1.5;color:#c4d4dc}
.lk .lkDo{height:44px;font-size:16px;border-color:#ff7a5a;background:linear-gradient(90deg,#ff6038,#f0391f)}.lk .lkDo:disabled{background:#152836;border-color:#3d5566;color:#a5b9c4;cursor:default}
body.lkOn .info,body.lkOn #testRig,body.lkOn #inspectBar,body.lkOn #serviceLog,body.lkOn #testReadout,body.lkOn #inspect>.close{display:none!important}body.lkOn #spin{left:4vw;right:auto;bottom:4vh}
#draw{position:absolute;inset:0;z-index:40;background:#03080d;color:#eef6fa;font-family:Arial,"Hiragino Sans",sans-serif;overflow:hidden}#draw[hidden],#draw [hidden]{display:none!important}
#draw .bg{position:absolute;inset:0;background:linear-gradient(90deg,#03080dee 0,#03080da0 42%,#03080d30 75%),url(skins/crate.webp) 60% center/cover}
#draw video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#03080d}
.drHome{position:absolute;inset:0;padding:max(18px,env(safe-area-inset-top)) max(5vw,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) max(5vw,env(safe-area-inset-left));display:flex;flex-direction:column;justify-content:space-between}
.drHead{display:flex;align-items:center;gap:14px}.drHead h2{margin:0;font-size:clamp(22px,3.4vw,38px);letter-spacing:.16em;flex:1}.drHead h2 small{display:block;font:600 12px monospace;letter-spacing:.2em;color:#ffb65a}
#draw button{height:44px;padding:0 16px}#draw .sq{width:44px;padding:0}#draw svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2}
.drText{margin:0;max-width:min(560px,88vw);font-size:14px;line-height:1.75;color:#cfdde4}.drText b{color:#ffd08a}
.drKeys{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}#draw .drKeys button{height:58px;min-width:150px;flex-direction:column;gap:3px;font-size:17px;border-color:#ffb65a;background:#3a2412ee}#draw .drKeys button small{font:700 13px monospace;color:#ffd08a}#draw .drKeys .ten{background:linear-gradient(90deg,#ff6038,#f0391f);border-color:#ffc0a0}#draw .drKeys .ten small{color:#fff0d8}#draw button:disabled{opacity:.42}
#draw .skip{position:absolute;right:max(4vw,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));background:#06121bb0;z-index:3}
.drShow{position:absolute;inset:0;--rk:#7fb6d8;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at var(--cx,50%) 46%,color-mix(in srgb,var(--rk) 42%,#0a1119) 0,#070d14 62%);overflow:hidden}
.drShow::before{content:"";position:absolute;left:var(--cx,50%);top:46%;width:230vmax;height:230vmax;margin:-115vmax;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--rk) 34%,transparent) 0 5deg,transparent 7deg 17deg);-webkit-mask:radial-gradient(circle,#000 6%,transparent 46%);mask:radial-gradient(circle,#000 6%,transparent 46%);animation:drTurn 46s linear infinite;opacity:.75}
@keyframes drTurn{to{transform:rotate(1turn)}}
.drFlash{position:absolute;inset:0;background:#fff;animation:drFlash .75s ease-out forwards;pointer-events:none;z-index:9}@keyframes drFlash{to{opacity:0}}
.drOne{position:relative;display:flex;align-items:center;gap:min(5vw,56px);padding:0 max(5vw,env(safe-area-inset-left))}
.drOne{margin-bottom:min(9vh,52px)}.drBig{position:relative;height:min(66vh,74vw);aspect-ratio:.86;border:2px solid var(--rk);box-shadow:0 0 0 5px #05090dcc,0 0 60px color-mix(in srgb,var(--rk) 70%,transparent);overflow:hidden;animation:drIn .62s cubic-bezier(.12,1.3,.3,1) both}.drBig img{width:100%;height:100%;object-fit:cover;display:block}
.drBig::after{content:"";position:absolute;inset:-20%;background:linear-gradient(115deg,transparent 42%,#ffffffb8 50%,transparent 58%);transform:translateX(-90%);animation:drGleam 1.5s .45s ease-out forwards}@keyframes drGleam{to{transform:translateX(90%)}}
@keyframes drIn{from{transform:scale(1.7) rotate(3deg);opacity:0;filter:brightness(4)}}
.drWords{max-width:min(420px,42vw);animation:drSide .5s .35s ease-out both}@keyframes drSide{from{transform:translateX(46px);opacity:0}}
.drWords i{font:italic 900 clamp(44px,8vw,92px)/1 Arial;color:var(--rk);text-shadow:0 0 26px color-mix(in srgb,var(--rk) 60%,transparent)}.drWords small{display:block;font-size:14px;color:#b9cad3;letter-spacing:.1em;margin-top:8px}.drWords h3{margin:4px 0 8px;font-size:clamp(24px,3.6vw,40px);letter-spacing:.08em}.drWords p{margin:0;font-size:14px;line-height:1.7;color:#d7e3e9}
.drTag{display:inline-block;margin-top:10px;font:700 14px Arial;padding:5px 11px;border-radius:2px;background:#83efe0;color:#06201d}.drTag.old{background:#22333f;color:#ffd08a}
.drFoot{position:absolute;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));display:flex;justify-content:center;gap:12px;z-index:3}
.drGrid{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:min(1.3vw,14px);width:min(92vw,calc((100vh - 130px)*2.25),1100px);margin-bottom:52px}
.drCard{position:relative;aspect-ratio:.86;border:1.5px solid var(--rk);background:#0a1722;overflow:hidden;animation:drFlip .42s var(--at) cubic-bezier(.2,.9,.3,1.1) both;box-shadow:0 0 18px color-mix(in srgb,var(--rk) 45%,transparent)}.drCard.SSR{box-shadow:0 0 34px var(--rk)}.drCard img{width:100%;height:100%;object-fit:cover;display:block}
@keyframes drFlip{from{transform:rotateY(90deg) scale(1.15);filter:brightness(3)}}
.drCard span{position:absolute;left:0;right:0;bottom:0;padding:16px 3px 4px;font-size:clamp(10px,1.25vw,14px);text-align:center;background:linear-gradient(0deg,#050c12f0 35%,#050c1200);white-space:nowrap}.drCard u{position:absolute;right:3px;top:3px;font:700 clamp(9px,1vw,12px) Arial;text-decoration:none;background:#83efe0;color:#06201d;border-radius:2px;padding:2px 4px}.drCard u.old{background:#101c25e0;color:#ffd08a}
.drRates{position:absolute;inset:0;z-index:20;background:#060d14;overflow:auto;padding:max(20px,env(safe-area-inset-top)) max(6vw,env(safe-area-inset-right)) 30px max(6vw,env(safe-area-inset-left))}.drRates *{touch-action:pan-y}.drRates h3{letter-spacing:.1em;margin:0 0 10px}.drRates table{border-collapse:collapse;font-size:14px;width:100%;max-width:760px}.drRates td,.drRates th{border-bottom:1px solid #2c4454;padding:6px 8px;text-align:left}.drRates td:last-child,.drRates th:last-child{text-align:right;font-family:monospace}.drRates th,.drRates td{white-space:nowrap}.drRates p{font-size:14px;line-height:1.75;max-width:760px;color:#cfdde4}
.payday{margin:.7em 0;font-size:15px;color:#ffd9a1}.payday b{font:700 20px monospace;color:#ffd08a}.payday span{color:#c4d4dc;font-size:13px}
/* the highest rank: a frame that runs through the colours, and foil that shifts */
.UR{--hue:linear-gradient(100deg,#ffd76a,#ff9ac8 28%,#a78bff 50%,#7fe0ff 72%,#a6ffcf)}
b.UR,i.UR,small.UR{background:var(--hue);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important;animation:urRun 5s linear infinite;padding-right:.12em}@keyframes urRun{to{background-position:200% 0}}
.lkCard.UR em,.drCard.UR em{background:var(--hue)}
.lk .lkCard.UR,.drCard.UR,.drBig.UR{border-color:#e9d8ff;box-shadow:0 0 16px #b48cff90}
.lkCard.UR::after,.drCard.UR::after,.drBig.UR::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 18%,#ff8ad83d 34%,#8ae8ff4d 45%,#fff2b855 52%,#b6ff9a33 60%,transparent 78%);background-size:280% 100%;mix-blend-mode:screen;animation:urFoil 4.6s linear infinite;pointer-events:none;z-index:1}@keyframes urFoil{from{background-position:140% 0}to{background-position:-140% 0}}
.lkCard.no.UR::after{display:none}
.drCard.UR{box-shadow:0 0 14px #ffd76a,0 0 40px #b48cff}.drBig.UR{box-shadow:0 0 0 5px #05090dcc,0 0 0 7px #ffd76a,0 0 90px #b48cffd0,0 0 150px #7fe0ff70}
.drShow.UR::before{background:repeating-conic-gradient(from 0deg,#ffd76a66 0 5deg,transparent 7deg 17deg,#ff9ac866 17deg 22deg,transparent 24deg 34deg,#8fb4ff66 34deg 39deg,transparent 41deg 51deg,#a6ffcf66 51deg 56deg,transparent 58deg 68deg);animation-duration:28s}
.drCard span small{display:block;font-size:.82em;color:#a9bcc6}
@media(orientation:portrait){.lk{left:0;width:auto;top:auto;height:54vh;border-left:0;border-top:1px solid #54718788;background:linear-gradient(0deg,#07121bf7,#0a1a26ee);padding-left:14px}body.lkOn #spin{bottom:56vh}
 #draw video{top:50%;height:58vh;transform:translateY(-50%);-webkit-mask:linear-gradient(#0000,#000 9%,#000 91%,#0000);mask:linear-gradient(#0000,#000 9%,#000 91%,#0000)}.drRates table{font-size:13px}.drRates td,.drRates th{padding:6px 4px}
 .lkTabs button{font-size:12px}.drOne{flex-direction:column;gap:16px;margin-bottom:60px;text-align:center}.drBig{height:min(46vh,92vw)}.drWords{max-width:86vw}.drGrid{grid-template-columns:repeat(3,1fr);width:min(92vw,62vh);}.drGrid .drCard:last-child:nth-child(10){grid-column:2}.drHome{gap:14px}.drText{margin-top:auto}#draw .drKeys button{flex:1}#draw .bg{background:linear-gradient(0deg,#03080df5 8%,#03080d90 55%,#03080d40),url(skins/crate.webp) 52% 30%/cover}}
@media(min-height:600px) and (orientation:landscape){.lkRow{display:grid;grid-template-columns:repeat(3,1fr);align-content:start;grid-auto-rows:max-content;gap:9px;overflow:hidden auto}.lk .lkCard{height:auto;max-height:none;width:100%}.lk .lkRow *{touch-action:pan-y}.lkInfo h3{font-size:18px}.lkInfo p{font-size:14px}}
@media(max-height:520px) and (orientation:landscape){.lk{gap:6px}.lkTop h2{font-size:15px}.lkTop button,.lkTop .lkX{height:32px}.lkTop .lkX{width:32px}.lkTabs button{height:32px}.lkRole button{height:27px}.lkInfo{min-height:44px}.lkInfo h3{font-size:15px}.lkInfo p{font-size:12px}.lk .lkDo{height:38px;font-size:15px}#lkKeys button{height:36px}.drText{font-size:13px;line-height:1.6}#draw .drKeys button{height:52px}}
@media(prefers-reduced-motion:reduce){.UR,.UR::before,.UR::after{animation:none!important}.drShow::before,.drBig,.drBig::after,.drWords,.drCard{animation-duration:.01s;animation-delay:0s}}
`
export class Locker{
 // `game()` gives the engine once it is there, `enter` opens the hangar, `view` turns the hangar's camera,
 // `play` sounds a cue, `sound()` tells whether sound is wanted.
 constructor({title,screen,game,enter,view,leave,play,sound,role,setRole,toast}){
  Object.assign(this,{game,enter,view,leave,play,sound,role,setRole,toast});this.store=new Store();this.tab='mech';this.pick=null;this.open=false
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st)
  this.keys=document.createElement('div');this.keys.id='lkKeys';title.append(this.keys)
  this.panel=document.createElement('section');this.panel.className='lk';this.panel.hidden=true;this.panel.setAttribute('aria-label','着せ替え');screen.append(this.panel)
  this.stage=document.createElement('section');this.stage.id='draw';this.stage.hidden=true;this.stage.setAttribute('aria-label','補給ガチャ');screen.append(this.stage)
  for(const el of [this.keys,this.panel,this.stage]){
   for(const k of ['pointerdown','pointermove','pointerup','wheel'])el.addEventListener(k,e=>e.stopPropagation(),{passive:true})
   el.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(b||el===this.stage)e.stopPropagation();if(b&&!b.disabled)this.act(b.dataset.lk);else if(el===this.stage)this.act('tap')})
  }
  this.badge()
 }
 badge(){this.keys.innerHTML=`<button class="go" data-lk="draw">${svg.box}補給ガチャ${this.store.free?'<i>無料</i>':''}</button><button data-lk="wear">${svg.shirt}着せ替え</button>`}
 // ---- what is worn, and what is being tried on ----
 outfit(){return this.store.d.wear}
 // Files that a worn skin needs besides the game's own.
 bodies(role){return [skin(this.store.d.wear.mech[role])?.body].filter(Boolean)}
 dress(){
  const w=JSON.parse(JSON.stringify(this.store.d.wear))
  if(this.open&&this.pick!==undefined){if(Array.isArray(w[this.tab]))w[this.tab][this.role()]=this.pick;else w[this.tab]=this.pick}
  const g=this.game();g?.wear(w)
  // A machine with a shape of its own comes in its own file: say so while it is on the way.
  const id=skin(w.mech[this.role()])?.body;if(!g?.bodies||!id||id===this.came)return
  this.due=id;const done=()=>{if(this.due===id)this.due=null;this.came=id;if(this.open)this.paint()};g.bodies(this.role()).then(done,done)
 }
 async show(tab){
  if(tab)this.tab=tab;this.pick=this.store.worn(this.tab,this.role())
  await this.enter();this.open=true;document.body.classList.add('lkOn');this.panel.hidden=false;this.view(this.tab);this.dress();this.paint(true)
 }
 hide(){if(!this.open)return;this.open=false;document.body.classList.remove('lkOn');this.panel.hidden=true;this.pick=undefined;this.dress();this.view(null)}
 paint(scroll){
  const s=this.store,k=this.tab,r=this.role(),worn=s.worn(k,r),list=[null,...fitting(k,r).map(q=>q.id)],q=skin(this.pick),by=Array.isArray(s.d.wear[k]),own=s.has(this.pick),price=q&&RANK[q.rare].price,whole=k==='arms'&&skin(s.d.wear.mech[r]),note=k==='mech'&&q?.body?(this.due===q.body?'機体を読み込み中…':'機体の形と武器がまるごと変わる。性能は同じ。'):whole?.body?`いまの機体「${whole.name}」は専用の武器を持つので、武器のスキンは映らない。`:''
  const card=id=>{const e=skin(id),has=s.has(id);return `<button class="lkCard ${e?.rare||''}${has?'':' no'}${id===this.pick?' on':''}" data-lk="pick:${id||''}" style="--rk:${e?RANK[e.rare].color:'#8fa5b2'}" aria-label="${esc(e?.name||'標準')}${has?'':'（未入手）'}"><img src="${pic(id,k,r)}" alt="" draggable="false" loading="lazy">${e?`<em>${e.rare}</em>`:''}${id===worn?'<u>装備中</u>':''}${has?'':svg.lock.replace('<svg','<svg class="lkLock"')}<span>${esc(e?.name||'標準')}</span></button>`}
  const old=this.panel.querySelector('.lkRow'),at=[old?.scrollLeft||0,old?.scrollTop||0]
  this.panel.innerHTML=`<div class="lkTop"><h2>着せ替え</h2><b>${num(s.d.p)} P</b><button class="lkGo" data-lk="draw">ガチャ</button><button class="lkX" data-lk="close" aria-label="閉じる">${svg.x}</button></div>
   <div class="lkTabs">${KINDS.map(([id])=>`<button data-lk="tab:${id}" aria-pressed="${id===k}">${short[id]}</button>`).join('')}</div>
   ${by?`<div class="lkRole">${ORDER.map(i=>`<button data-lk="role:${i}" aria-pressed="${i===r}">${suits[i].jp}</button>`).join('')}</div>`:''}
   <div class="lkRow">${list.map(card).join('')}</div>
   <div class="lkInfo" style="--rk:${q?RANK[q.rare].color:'#8fa5b2'}"><h3>${q?`<small class="${q.rare}">${q.rare}</small>`:''}${esc(q?.name||'標準')}</h3><p>${esc(q?.text||'支給されたままの姿。')}${note?`<br><b>${esc(note)}</b>`:''}</p></div>
   ${own?`<button class="lkDo" data-lk="put" ${this.pick===worn?'disabled':''}>${this.pick===worn?'装備中':by?suits[r].jp+'に装備する':'装備する'}</button>`:`<button class="lkDo" data-lk="swap" ${s.d.p<price?'disabled':''}>${s.d.p<price?`未入手　${num(price)} P で交換できる`:`${num(price)} P で交換する`}</button>`}`
  const row=this.panel.querySelector('.lkRow');if(scroll)row.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'center'});else{row.scrollLeft=at[0];row.scrollTop=at[1]}
 }
 act(a){
  const [k,v]=a.split(':'),s=this.store
  if(k==='wear'){this.show().catch(()=>{});return}
  if(k==='close'){this.play('ready');this.hide();this.leave();return}
  if(k==='tab'){this.tab=v;this.pick=s.worn(v,this.role());this.view(v);this.dress();this.paint(true);return}
  if(k==='role'){this.setRole(+v);this.pick=s.worn(this.tab,+v);this.view(this.tab);this.dress();this.paint(true);return}
  if(k==='pick'){this.pick=v||null;this.dress();this.paint();return}
  if(k==='put'){s.put(this.tab,this.role(),this.pick);this.play('equip');this.dress();this.paint();return}
  if(k==='swap'){
   if(this.sure!==this.pick){this.sure=this.pick;const b=this.panel.querySelector('.lkDo');b.textContent='もう一度押すと交換';clearTimeout(this.wait);this.wait=setTimeout(()=>{this.sure=null;if(this.open)this.paint()},2600);return}
   this.sure=null;clearTimeout(this.wait);if(s.swap(this.pick)){this.play('power');s.put(this.tab,this.role(),this.pick);this.dress();this.paint()}return
  }
  if(k==='draw'){this.home();return}
  if(k==='back'){this.stage.hidden=true;this.stage.innerHTML='';this.reel?.pause();this.reel=null;this.now=null;this.badge();if(this.open){this.pick=s.worn(this.tab,this.role());this.dress();this.paint()}return}
  if(k==='towear'){this.act('back');this.show().catch(()=>{});return}
  if(k==='rates'){this.rates();return}
  if(k==='shut'){this.stage.querySelector('.drRates')?.remove();return}
  if(k==='pull'){this.pull(+v);return}
  if(k==='skip'||k==='tap'){this.now?.();return}
  if(k==='try'){const q=skin(v);this.act('back');if(q.role!==undefined&&q.role!==this.role())this.setRole(q.role);this.show(q.kind).then(()=>{this.pick=v;this.dress();this.paint(true)}).catch(()=>{});return}
 }
 // ---- the draw ----
 home(){
  const s=this.store,d=s.d,left=SURE-d.n,top=TOP-d.m;this.now=null;this.stage.hidden=false
  this.stage.innerHTML=`<div class="bg"></div><div class="drHome"><div class="drHead"><h2><small>SUPPLY DROP</small>補給ガチャ</h2><span class="drPts">${num(d.p)} P</span><button data-lk="rates">確率</button><button class="sq" data-lk="back" aria-label="閉じる">${svg.x}</button></div>
   <div><p class="drText">見た目が変わるスキンが届く。性能は変わらない。補給ポイントは戦うと貯まる。課金はない。<br><b>10回</b>なら SR 以上が必ず1つ。<b>SSR</b> 以上はあと <b>${left}回</b>、<b class="UR">UR</b> はあと <b>${top}回</b> 以内に必ず出る。<br><b class="UR">UR</b> は装飾と光の演出つき。機体の形ごと変わるものもある。</p>
   <div class="drKeys"><button data-lk="pull:1" ${s.free||d.p>=COST?'':'disabled'}>1回<small>${s.free?'今日は無料':COST+' P'}</small></button><button class="ten" data-lk="pull:10" ${d.p>=COST*10?'':'disabled'}>10回<small>${num(COST*10)} P</small></button></div></div></div>`
 }
 rates(){
  const n=Object.fromEntries(Object.keys(RANK).map(r=>[r,SKINS.filter(q=>q.rare===r).length])),pct=x=>(x*100).toFixed(x<.1?1:0)+'%'
  this.stage.insertAdjacentHTML('beforeend',`<div class="drRates"><div class="drHead"><h3 style="flex:1">確率と決まり</h3><button class="sq" data-lk="shut" aria-label="閉じる">${svg.x}</button></div>
   <p>R ${pct(RANK.R.chance)}　／　SR ${pct(RANK.SR.chance)}　／　SSR ${pct(RANK.SSR.chance)}　／　UR ${pct(RANK.UR.chance)}<br>同じレア度の中では、持っていないものが3倍出やすい。<br>10回まとめて引くと、SR 以上が出なかった時は最後の1回が SR になる。<br>SSR 以上が ${SURE-1}回続けて出なかったら、次は SSR 以上。UR が ${TOP-1}回続けて出なかったら、次は必ず UR。<br>持っているものが出たら、ポイントが戻る（R ${RANK.R.back} ／ SR ${RANK.SR.back} ／ SSR ${RANK.SSR.back} ／ UR ${RANK.UR.back}）。<br>欲しいものは、着せ替え画面でポイントと交換もできる（R ${RANK.R.price} ／ SR ${num(RANK.SR.price)} ／ SSR ${num(RANK.SSR.price)} ／ UR ${num(RANK.UR.price)}）。</p>
   <table><tr><th>レア度</th><th>種類</th><th>名前</th><th>基本の確率</th></tr>${['UR','SSR','SR','R'].flatMap(r=>SKINS.filter(q=>q.rare===r).map(q=>`<tr><td style="color:${RANK[r].color}">${r}</td><td>${short[q.kind]}${q.role===undefined?'':'・'+whose(q).slice(0,-1)}</td><td>${esc(q.name)}</td><td>${(RANK[r].chance/n[r]*100).toFixed(2)}%</td></tr>`)).join('')}</table></div>`)
 }
 pull(n){
  const got=this.store.draw(n);if(!got){this.toast('補給ポイントが足りない');return}
  const top=best(got)
  for(const e of got)new Image().src=pic(e.q.id)
  let over=false;const next=()=>{if(over)return;over=true;clearTimeout(stop);film.pause();film.removeAttribute('src');film.load();film.remove();this.reel=null;n===1?this.one(got,0):this.ten(got)}
  this.stage.innerHTML='<button class="skip" data-lk="skip">スキップ ▸▸</button>'
  const film=this.reel=document.createElement('video');film.playsInline=true;film.setAttribute('playsinline','');film.disablePictureInPicture=true;film.muted=!this.sound();film.preload='auto'
  film.onended=film.onerror=next;let stop=setTimeout(next,11000);film.src='movies/crate-'+top+'.mp4';this.stage.prepend(film);this.now=next
  const roll=()=>film.play().catch(e=>{if(e.name==='NotAllowedError'&&!film.muted){film.muted=true;return roll()}if(e.name!=='AbortError')next()});roll()
 }
 foot(again,extra=''){return `<div class="drFoot">${extra}<button data-lk="draw">${again}</button><button data-lk="back">閉じる</button></div>`}
 // One prize fills the screen; `then` goes on to whatever follows it.
 one(got,i,then=null){
  const {q,fresh,back}=got[i],kind=KINDS.find(e=>e[0]===q.kind)[1]+(whose(q)?'　'+whose(q)+'専用':'');this.now=null
  this.stage.innerHTML=`<div class="drShow ${q.rare}" style="--rk:${RANK[q.rare].color};--cx:${innerWidth>innerHeight?'36%':'50%'}"><div class="drOne"><div class="drBig ${q.rare}"><img src="${pic(q.id)}" alt=""></div><div class="drWords"><i class="${q.rare}">${q.rare}</i><small>${kind}</small><h3>${esc(q.name)}</h3><p>${esc(q.text)}</p><span class="drTag${fresh?'':' old'}">${fresh?'NEW':'持っている　＋'+back+' P'}</span></div></div>${then?'':this.foot('ガチャに戻る',`<button data-lk="try:${q.id}">着せ替えで見る</button>`)}<div class="drFlash"></div></div>`
  this.play(HIGH.includes(q.rare)?'win':q.rare==='SR'?'power':'equip')
  if(then){const at=performance.now();this.now=()=>{if(performance.now()-at>650)then()}}
 }
 ten(got){
  const stars=got.map((e,i)=>HIGH.includes(e.q.rare)?i:-1).filter(i=>i>=0).sort((a,b)=>HIGH.indexOf(got[a].q.rare)-HIGH.indexOf(got[b].q.rare)),grid=()=>{
   this.now=null;this.stage.innerHTML=`<div class="drShow ${best(got)}" style="--rk:${RANK[best(got)].color}"><div class="drGrid">${got.map(({q,fresh,back},i)=>`<div class="drCard ${q.rare}" style="--rk:${RANK[q.rare].color};--at:${(i*.09).toFixed(2)}s"><img src="${pic(q.id)}" alt=""><em>${q.rare}</em><u class="${fresh?'':'old'}">${fresh?'NEW':'+'+back+'P'}</u><span>${whose(q)?`<small>${whose(q)}</small>`:''}${esc(q.name)}</span></div>`).join('')}</div>${this.foot('ガチャに戻る','<button data-lk="towear">着せ替え</button>')}<div class="drFlash"></div></div>`;this.play('swap')}
  const go=k=>k<stars.length?this.one(got,stars[k],()=>go(k+1)):grid();go(0)
 }
}
