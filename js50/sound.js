// Sound. Effects come from one recorded strip, music from two parts of the same piece that
// are kept in step, so the brass and heavy drums can rise and fall with the fighting.
// Instrument recordings: VSCO 2 Community Edition, Versilian Studios (CC0). Score and effects made for this game.
import {T,clamp} from './parts.js'
import {formOf} from './forms.js'
const RATE=32000,LEAD=.35 // the strip and the score are unpacked at 32 kHz to spare phone memory
let ctx,master,fx,cabin,inner,score,duck,muffle,bank,table,zero=0,loops={},voices=[],world=null
const last={},turn={},seen=new WeakMap(),clock=()=>ctx?ctx.currentTime:0
const lerp=(p,v,k=.08)=>p.setTargetAtTime(v,clock(),k)

// ---- loading ------------------------------------------------------------------
function unpack(data){
 const O=window.OfflineAudioContext||window.webkitOfflineAudioContext
 let c;try{c=new O(2,1,RATE)}catch{c=new O(2,1,44100)}
 return new Promise((ok,no)=>{const p=c.decodeAudioData(data,ok,no);p?.catch?.(()=>{})})
}
const get=n=>fetch(new URL('audio/'+n,document.baseURI)).then(r=>{if(!r.ok)throw Error(n+' '+r.status);return r})
const effects=(async()=>{
 const [meta,data]=await Promise.all([get('effects2.json').then(r=>r.json()),get('effects2.mp3').then(r=>r.arrayBuffer())])
 const b=await unpack(data),a=b.getChannelData(0);let i=0
 // A marker pulse stands .1 s into the strip. Decoders put different amounts of silence in front.
 const n=b.sampleRate*.6;let top=0;for(let k=0;k<n;k++)if(Math.abs(a[k])>top)top=Math.abs(a[k])
 while(i<n&&Math.abs(a[i])<top*.5)i++
 zero=i/b.sampleRate-.1;table=meta;bank=b;if(ctx)start()
})().catch(e=>console.warn('sound',e))

// ---- the desk -----------------------------------------------------------------
export function enable(yes){
 try{
  if(!ctx&&yes){
   ctx=new (window.AudioContext||window.webkitAudioContext)()
   const node=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g}
   const press=(th,ratio,knee,at,re,to)=>{const c=ctx.createDynamicsCompressor();c.threshold.value=th;c.ratio.value=ratio;c.knee.value=knee;c.attack.value=at;c.release.value=re;c.connect(to);return c}
   // The browser's compressors add make-up gain of their own; the trims in front take it back out.
   master=ctx.createGain();master.gain.value=0;master.connect(press(-3,20,0,.001,.1,ctx.destination))
   const glue=node(.56,press(-12,2.6,8,.006,.14,master))
   cabin=ctx.createBiquadFilter();cabin.type='lowpass';cabin.frequency.value=19000;cabin.Q.value=.3;cabin.connect(glue)
   fx=node(1,cabin);inner=node(1,glue)
   muffle=ctx.createBiquadFilter();muffle.type='lowpass';muffle.frequency.value=19000;muffle.Q.value=.4;duck=node(1,master);muffle.connect(duck);score=node(0,muffle)
   if(bank)start()
  }
  if(ctx){if(yes&&ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});master.gain.cancelScheduledValues(clock());lerp(master.gain,yes?.84:0,.03)}
 }catch(e){console.warn('sound',e)}
}
// The browser may hold audio back until a touch, and phones stop it after a call.
addEventListener('pointerdown',()=>{if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})},true)
document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})})
function loop(name){
 const [at,len]=table[name],s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=bank;s.loop=true;s.loopStart=zero+at-.05;s.loopEnd=s.loopStart+len
 g.gain.value=0;s.connect(g);g.connect(name==='wind'?fx:inner);s.start(0,s.loopStart+Math.random()*len);return loops[name]={s,g}
}
function start(){if(!loops.jet)for(const n of ['jet','idle','wind'])loop(n)}

// ---- one sound ----------------------------------------------------------------
// far: metres to the source. Distance takes away level, then the highs, and the sound arrives late.
function hit(name,{gain=1,rate=1,pan=0,far=0,wait=0,bus=fx,vary=.03,reach=70}={}){
 if(!ctx||!bank||ctx.state!=='running'&&ctx.state!=='suspended')return
 let key=name;if(!table[name]){let n=0;while(table[name+n])n++;if(!n)return;turn[name]=((turn[name]??-1)+1+(n>2&&Math.random()<.4?1:0))%n;key=name+turn[name]}
 const now=clock();gain/=1+(Math.max(0,far-8)/reach)**1.35
 if(gain<.012)return
 voices=voices.filter(v=>v.end>now)
 if(voices.length>=32){const q=voices.reduce((a,b)=>a.level<b.level?a:b);if(q.level>gain)return;try{q.s.stop()}catch{};voices.splice(voices.indexOf(q),1)}
 const [at,len,level]=table[key],s=ctx.createBufferSource(),g=ctx.createGain();rate*=1+(Math.random()*2-1)*vary
 s.buffer=bank;s.playbackRate.value=rate;g.gain.value=level*gain
 let out=s;if(far>30){const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=.3;f.frequency.value=Math.max(420,17000*Math.exp(-far/210));out.connect(f);out=f}
 if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);out.connect(p);out=p}
 out.connect(g);g.connect(bus)
 const when=now+wait+(far>40?Math.min(.8,(far-40)/340):0);s.start(when,zero+at,len)
 const v={s,level:level*gain,end:when+len/rate};voices.push(v);s.onended=()=>{g.disconnect()};return v
}
// Small struck steel, worked out once: partials that die at their own pace, with a click in front.
const TICK={hit:[[[2350,.55,.016],[3520,.34,.012],[5230,.2,.008]],.07],back:[[[2790,.5,.022],[4180,.36,.016],[6240,.2,.01],[2790,.42,.02,.05],[4180,.3,.014,.05]],.13],
 block:[[[540,.5,.034],[815,.4,.028],[1390,.26,.016]],.12],kill:[[[2350,.42,.018],[3520,.26,.014],[128,.85,.075],[196,.4,.05],[1175,.3,.11,.07],[1760,.2,.09,.07]],.42]},made={}
function tick(kind){
 if(!ctx||!TICK[kind]||kind==='hit'&&!every('tick',60)||kind==='block'&&!every('tock',110)||kind==='back'&&!every('tuck',90))return
 let b=made[kind]
 if(!b){const [parts,len]=TICK[kind],r=ctx.sampleRate;b=made[kind]=ctx.createBuffer(1,Math.ceil(len*r),r);const a=b.getChannelData(0)
  for(const [f,g,die,at=0] of parts)for(let i=Math.floor(at*r);i<a.length;i++){const t=i/r-at;a[i]+=g*Math.sin(Math.PI*2*f*t)*Math.exp(-t/die)*Math.min(1,t*4000)}
  for(let i=0;i<r*.004;i++)a[i]+=(Math.random()*2-1)*.3*(1-i/(r*.004))
  for(let i=1;i<=r*.006;i++)a[a.length-i]*=i/(r*.006)}
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=kind==='kill'?.56:.42;s.connect(g);g.connect(inner);s.start();s.onended=()=>g.disconnect()
}
const every=(k,ms)=>{const n=performance.now();if(n-(last[k]??-1e9)<ms)return false;last[k]=n;return true}
// Where a point lies from the player: distance, and how far to the left or right.
function place(p){
 const m=world?.actor;if(!m||!p?.isVector3)return {far:0}
 const x=p.x-m.p.x,y=p.y-m.p.y-8,z=p.z-m.p.z,d=Math.hypot(x,z),far=Math.hypot(d,Math.max(0,Math.abs(y)-8)),side=(x*Math.cos(m.yaw)-z*Math.sin(m.yaw))/(d||1)
 return {far,pan:side*.85*clamp((d-3)/22)}
}
function dip(to,back){if(duck){const g=duck.gain,t=clock();g.cancelScheduledValues(t);g.setTargetAtTime(to,t,.02);g.setTargetAtTime(1,t+.12,back)}}

// ---- weapons ------------------------------------------------------------------
const GUN=[['rifle','cannon',,'beam'],['shotgun',,,'swing'],['pistol',,'sniper'],['pulse','rocket',,'beam']]
let tail
function gun(role,n,o={}){
 const k=GUN[role]?.[n];if(!k||n===3)return
 hit(k,{reach:k==='sniper'||k==='cannon'?210:k==='shotgun'||k==='rocket'?150:135,gain:k==='shotgun'?1.22:k==='sniper'||k==='rocket'||k==='cannon'?1:1.15,...o,rate:(o.rate||1)*(role===3&&n===1?1.12:1)})
 if(o.far)return
 if(k==='cannon'){dip(.32,.8);hit('reload',{bus:inner,wait:.62,gain:.8,rate:.72})}
 else if(k==='sniper')dip(.35,.7);else if(k!=='rifle'&&k!=='pulse'&&k!=='pistol')dip(.55,.45)
 else{ // the last round of a burst is left ringing across the ground
  if(tail&&tail.at>clock()){try{tail.s.stop()}catch{};tail.end=0}
  tail=hit('rifle_tail',{wait:.13,gain:k==='rifle'?1:.6,rate:k==='rifle'?1:1.15});if(tail)tail.at=clock()+.12
 }
}
const blade=p=>{ // whose sword is at p
 let best,d=30;for(const u of world?.battle?.all||[world?.me])if(u?.slash>0){const q=u.p.distanceTo(p);if(q<d){d=q;best=u}}return best}
function thrown(o={}){hit('equip',{...o,rate:.78,gain:.9,vary:.03});hit('lift',{...o,rate:1.55,gain:.34,wait:.28});hit('swing',{...o,rate:1.28,gain:.55,wait:.46})}
export function play(event,n,o){
 if(!ctx||!bank)return
 const my=world?.me,at=()=>place(n)
 switch(event){
 case 'fire':gun(my?.role??0,n);break
 case 'swing':{const u=blade(n);if(u?.cloaked)break;hit(u?.role===1?'swing':'beam',{...at(),reach:45,rate:u&&formOf(u).id===1?.86:1});if(u===my)hit('lift',{gain:.3,rate:1.25});break}
 case 'cleave':{const u=blade(n),f=u&&formOf(u),big=f&&(f.id===0&&u.slash*f.dur>.6||f.id===4);last.cleave=performance.now();hit(big?'cleave3':'cleave'+Math.floor(Math.random()*3),{...at(),reach:75});if(u===my)dip(big?.4:.6,.4);break}
 case 'slam':hit('slam',{...at(),reach:95});break
 case 'explode':{const q=at(),small=n?.isVector3&&o;hit(small?'burst':'explode',{...q,reach:small?120:210,rate:small&&o<.3?1.35:1,gain:small&&o<.3?.6:1});if(q.far<130)dip(small?.7:.42,.7);break}
 case 'spark':{const q=at();if(q.far<140&&every('miss',45))hit('miss',{...q,reach:55,vary:.12});break}
 case 'impact':if(performance.now()-(last.cleave||-1e9)>90&&every('hit',55))hit('hit',{vary:.08,gain:my&&!world.foot&&world.weapon<3?1:.7});break
 // Our own shot has told: a tick that stands clear of the guns.
 case 'mark':tick(n);break
 case 'struck':{const q=at();if(q.far<140&&every('miss',45))hit('miss',{...q,reach:55,vary:.12});break}
 case 'block':hit('block',{...at(),reach:80,vary:.06});break
 case 'hurt':if(every('hurt',90)){hit('hurt',{bus:inner,vary:.07,rate:world?.foot?1.7:1,gain:world?.foot?.45:1});dip(.6,.4)}break
 case 'hostile':if(!world?.battle)hit('rifle',{far:n||80,reach:120,rate:.85});break // in a team battle listen() places each gun
 case 'splash':hit('splash',{...at(),reach:80,rate:o<1?1.6:1,gain:o<1?.4:1});break
 case 'step':hit('step',{bus:inner,vary:.06});break
 // The engines turned against the way, and the two feet that end it.
 case 'brake':hit('lift',{bus:inner,rate:1.42,gain:.62,vary:.05});break
 case 'plant':hit('step',{bus:inner,rate:.8,gain:1.5,vary:.04});hit('thud',{bus:inner,rate:1.25,gain:.42,wait:.02});break
 case 'sightUp':hit('equip',{bus:inner,rate:1.32,gain:.55,vary:.03});break
 case 'sightDown':hit('equip',{bus:inner,rate:1.12,gain:.4,vary:.03});break
 case 'click':hit('tap',{bus:inner,rate:1.5,gain:.8,vary:.03});break
 case 'footstep':hit('boot',{vary:.08});break
 case 'land':hit('boot',{gain:2.2,rate:.7});hit('equip',{gain:.3});break
 case 'thud':hit('thud',{bus:inner});dip(.7,.4);break
 case 'lift':hit('lift',{rate:world?.foot?1.7:1,gain:world?.foot?.4:1,bus:inner});break
 case 'burst':hit('carbine',{vary:.05});break
 case 'launch':hit('launcher',{rate:world?.foot?1:.9});break
 // A charge is taken off the hip, swung and let go.
 case 'toss':thrown({bus:inner});break
 case 'guard':case 'unguard':case 'equip':case 'reload':case 'board':case 'optics':case 'ready':case 'tap':case 'wave':hit(event,{bus:inner,vary:event==='tap'?.04:0});break
 case 'sentry':hit('carbine',{...at(),reach:34,rate:.82,gain:.8});break
 case 'alarm':for(let i=0;i<3;i++)hit('wave',{bus:inner,rate:1.3,gain:.8,vary:0,wait:i*.34});break
 case 'gate':hit('thud',{...at(),reach:120,rate:.7});hit('equip',{...at(),reach:120,rate:.6,wait:.2});break
 case 'boot':hit('power',{bus:inner,vary:0});break
 case 'win':case 'lost':ending(event);break
 // Our own machine gives out: a blow through the hull, then the power running down.
 case 'down':hit('explode',{bus:inner,gain:.8,rate:.78,vary:0});hit('hurt',{bus:inner,rate:.55,vary:0});hit('power',{bus:inner,rate:.42,gain:.9,wait:.22,vary:0});dip(.22,1.5);break
 case 'slab':hit('thud',{bus:inner,rate:.62,gain:1.4,vary:0});hit('equip',{bus:inner,rate:.5,gain:.7,wait:.03,vary:0});break
 }
}

// ---- every frame --------------------------------------------------------------
// Everyone else's guns and footfalls are read off the machines themselves, so they work the same online.
const tossing=new WeakMap()
export function listen(combat,on){
 world=combat
 if(!ctx||!bank||!on||!combat?.battle)return
 const w=combat.weapon;if(last.gun!==undefined&&last.gun!==w&&last.gunOf===combat.me.role&&!combat.foot)hit('swap',{bus:inner,gain:combat.me.role===2?.6:1});last.gun=w;last.gunOf=combat.me.role
 for(const u of combat.battle.all){
  if(u.toss>0&&!(tossing.get(u)>0)&&(u!==combat.me||combat.battle.guest)){const o=place(u.p);if(u===combat.me||o.far<140)thrown(u===combat.me?{bus:inner}:{...o,reach:45})}
  tossing.set(u,u.toss||0)
  if(u===combat.me)continue
  const q=seen.get(u)||{r:u.recoil,c:u.cycle,j:u.jet};seen.set(u,q)
  if(u.hp>0){
   if(u.recoil>q.r+.25&&u.weapon!==3)gun(u.role,u.weapon,place(u.p))
   if(u.ground&&u.pace>.4&&Math.floor(q.c*2)!==Math.floor(u.cycle*2)){const o=place(u.p);if(o.far<95)hit('step',{...o,reach:26,gain:1.1,vary:.06})}
   if(u.jet&&!q.j){const o=place(u.p);if(o.far<130)hit('lift',{...o,reach:40,gain:.8})}
  {const d=!!(u.drive?.plant>.5);if(d&&!q.d){const o=place(u.p);if(o.far<95)hit('step',{...o,reach:34,gain:1.8,rate:.8})}q.d=d}
  }
  // Pilots on foot carry their own weapons.
  const k=combat.battle.controllers[u.id],p=k.foot?k.pilot:null
  if(p&&p.recoil>(q.f||0)+.25)hit(p.weapon?'launcher':'carbine',{...place(p.p),reach:p.weapon?80:45})
  q.f=p?p.recoil:0
  q.r=u.recoil;q.c=u.cycle;q.j=u.jet
 }
}
// The hangar's sword demonstration swings with sound too.
export function demo(q){
 if(q.weapon!==3||!q.attack){last.demo=0;return}
 const f=formOf(q),t=q.attack*f.dur,was=last.demo||0;last.demo=t
 for(const c of f.cuts)if(was<c.at[0]&&t>=c.at[0]||t<was&&t>=c.at[0])hit(q.role===1?'swing':'beam',{rate:f.id===1?.86:1})
}
export function engine(on,m,inside=false){
 if(!ctx||!loops.jet)return
 const man=!!m?.pilot,v=m?m.vel.length():0,L=(k,g,r=1)=>{lerp(loops[k].g.gain,on?g*table[k][2]:0,.09);lerp(loops[k].s.playbackRate,r,.12)}
 L('jet',m?.jet?man?.4:1:m?.air?man?.28:.5:0,(man?1.5:.86)+Math.min(.34,v/230));L('idle',man?0:inside?1:.55,1+Math.min(.12,v/420));L('wind',(inside?.45:1)*(1+Math.min(1.4,v/50)))
 const deep=(m?.sub||0)>.85
 lerp(cabin.frequency,deep?700:inside?7200:19000,.07);wet=deep
}

// ---- music --------------------------------------------------------------------
const PIECE={hangar:{parts:['hangar'],len:3067826/44100,gain:.52},battle:{parts:['battle-low','battle-high'],len:3848727/44100,gain:.5}},SIZE=[0,.5,1,1.7]
const files={};let now=null,volume=2,heat=0,hot=0,hush=0,wet=false
const track=n=>files[n]??=get(n+'.mp3').then(r=>r.arrayBuffer()).then(unpack).catch(e=>{delete files[n];console.warn('music',e)})
export function setMusic(v){volume=v}
function fade(t,k){for(const p of t.parts){lerp(p.g.gain,0,k);p.s.stop(clock()+k*6)}}
async function change(name){
 if(now)fade(now,name?.55:.25)
 const me=now={name,parts:[]};if(!name)return
 const P=PIECE[name],b=await Promise.all(P.parts.map(track))
 for(const n of Object.keys(files))if(!P.parts.includes(n)&&!['win','lost'].includes(n))delete files[n] // one piece in memory at a time
 if(now!==me||b.some(x=>!x)){if(now===me){now=null;last.score=performance.now()+12000}return}
 const at=clock()+.08;heat=0
 me.parts=b.map((x,i)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=x;s.loop=true;s.loopStart=LEAD/2;s.loopEnd=LEAD/2+P.len;g.gain.value=0;s.connect(g);g.connect(score);s.start(at,LEAD);lerp(g.gain,i?0:1,.12);return {s,g}})
}
let sting
async function ending(which){hush=clock()+(which==='win'?8.6:10);change('');const b=await track(which);if(!b||!ctx||!hush)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=.8*SIZE[volume];s.connect(g);g.connect(master);s.start(clock()+.25);sting={parts:[{s,g}]}}
// The sound of the launch film: one recording as long as the film. Its start is given with the film's clock.
let filmReel=null,filmNow=null
export const loadFilm=()=>filmReel??=get('launch.mp3').then(r=>r.arrayBuffer()).then(unpack).catch(e=>{filmReel=null;console.warn('film',e)})
export async function playFilm(clockNow){
 const b=await loadFilm();if(!ctx||!b||ctx.state!=='running')return
 const t=clockNow();if(t<0||t>b.duration-.1)return
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=1.12;s.connect(g);g.connect(master);s.start(0,t);stopFilm();filmNow={parts:[{s,g}]}
}
export function stopFilm(){if(filmNow)fade(filmNow,.05);filmNow=null}
export const dropFilm=()=>{stopFilm();filmReel=null}
// scene: '' for silence (the launch film has its own sound), 'hangar' or 'battle'
export function music(scene,dt,{still=false,over=false}={}){
 if(!ctx||ctx.state!=='running')return
 if(hush&&!over){hush=0;if(sting)fade(sting,.15);sting=null} // off to the next fight before the last chord has died
 if(scene===''&&volume&&bank)PIECE.battle.parts.forEach(track) // fetched behind the launch film
 const want=volume&&clock()>hush?scene:volume?(now?.name??''):''
 if((now?.name??'')!==want&&!(clock()<hush)&&every('score',400))change(want)
 else if(!volume&&now?.name)change('')
 lerp(score.gain,(PIECE[now?.name]?.gain??.5)*SIZE[volume]*(still?.6:1),.15);lerp(muffle.frequency,still||wet?620:19000,.12)
 if(now?.name!=='battle'||!world)return
 // Heat: shots given or taken in the last few seconds, a rival close by, or the end drawing near.
 const c=world,t=c.battle?.time??c.t,m=c.me
 if(c.hit>0||c.damage>.4||c.blocked>0||c.muzzleFlash>0||m.slash>0||c.battle&&(c.battle.time>(c.battle.limit||300)-45||Math.max(...(c.battle.score||[0]))>c.battle.target*.88))hot=t+7
 if(every('near',500)&&(c.enemies||[]).some(e=>e.hp>0&&!e.cloaked&&e.p.distanceTo(c.actor.p)<120))hot=Math.max(hot,t+3)
 if(hot>t+10)hot=0
 const goal=t<hot?1:0;heat+=(goal-heat)*(1-Math.exp(-dt/(goal>heat?.7:2.6)))
 if(now.parts[1])lerp(now.parts[1].g.gain,heat**1.5,.05)
}
export const sounding=()=>({ready:!!bank,film:filmNow?filmNow.parts[0].s.buffer.duration:0,zero,voices:voices.length,now:now?.name,playing:now?.parts.length,heat,state:ctx?.state,ctx,master,score,fx,files:Object.keys(files)})

// ---- aboard the carrier (stroll.js) -----------------------------------------------------------------
export function aboard(e,x){
 if(!ctx||!bank)return
 switch(e){
 case 'foot':hit('boot',{gain:.30+.05*Math.min(6,x||2),vary:.09});break
 case 'open':hit(x?.slow?'thud':'swap',{gain:x?.slow?.5:.34,rate:x?.slow?.6:.72});if(!x?.slow)hit('lift',{gain:.12,rate:1.6});break
 case 'close':hit('swap',{gain:.26,rate:.62});hit('thud',{gain:.16,rate:1.5,wait:.32});break
 case 'call':hit('ready',{gain:.3});break
 case 'lift':hit('tap',{gain:.5});break
 case 'ride':hit('lift',{gain:.34,rate:.6});break
 case 'arrive':hit('ready',{gain:.4});hit('thud',{gain:.2,rate:1.2});break
 case 'sit':case 'stand':hit('equip',{gain:.2,rate:.7});break
 case 'land':hit('thud',{gain:.35});break
 case 'tap':hit('tap',{gain:.4});break
 // Somebody on the radio, and a voice under the noise.
 case 'radio':hit('swap',{bus:inner,gain:.24,rate:1.9,vary:.04});break
 case 'noise':hit('rifle_tail',{bus:inner,gain:.9,rate:1.7});hit('rifle_tail',{bus:inner,gain:.6,rate:2.4,wait:.5});break
 }
}
export function hum(q){if(!ctx||!loops.jet)return;for(const n of ['idle','jet','wind'])lerp(loops[n].g.gain,q?.[n]||0,.25);lerp(loops.idle.s.playbackRate,q?.lift?.82:.62,.3)}
