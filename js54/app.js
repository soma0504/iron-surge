import {Beat,Pace,Lead} from './pace.js'
import {measure} from './gauge.js'
import {optics,controls} from './ignition.js'
import {contactBounds,placeLabels} from './contact-labels.js'
import {hitDisplay,markDisplay} from './incoming.js'
import {Trigger} from './trigger.js'
import {controlLayout} from './control-layout.js'
import {telescope} from './lens.js'
import {Battle,settings} from './battle.js'
import {layout} from './fields.js'
import {lobby,rules,raidRules,huntRules,hudMarkup,chart,scores,teamHUD} from './squad.js'
import {OPEN,doorstep} from './raid.js'
import {alive} from './hunt.js'
import {fateScreen} from './fate.js'
import {pairing} from './link.js'
import {testRig,rigStep} from './studio.js'
import {infantry,onFoot,switchSidearm,suitLift} from './foot.js'
import {Locker,wages} from './locker.js'
const $=s=>document.querySelector(s), id=n=>document.getElementById(n)
for(let i=0;i<31;i++){let el=document.createElement('i');el.style.cssText='left:'+(36+Math.random()*37)+'%;top:'+(82+Math.random()*22)+'%;animation-delay:-'+Math.random()*6+'s;animation-duration:'+(2+Math.random()*5)+'s';id('motes').append(el)}
import {v,T,clamp,up,ease,TAU} from './parts.js'
import {suits,roleOf,weaponFor,allowed,nextGun} from './roles.js'
import {roster,indicate} from './roster.js'
import {playLaunch,playLive,lively,prepare} from './launch.js'
import {playStroll} from './stroll.js'
import {Book,Tale} from './saga.js'
import {openBook,chapterEnd} from './records.js'
import {curtain} from './curtain.js'
import {scenes} from './scenes.js'
import {Sortie,Voices,MISSIONS} from './sortie.js'
import {headset} from './radio.js'
import {enable,engine,play,listen,demo,music,setMusic} from './sound.js'
const act=n=>$('[data-do="'+n+'"]'),show=(n,visible)=>{const el=id(n);if(el.hidden===!!visible)el.hidden=!visible},put=(n,msg)=>{if(id(n).textContent!=msg)id(n).textContent=msg}
const s={mode:'title',time:0,elapsed:0,cam:0,first:true,hatch:1,kneel:0,headX:0,headY:0,orbit:.44,elevation:-.12,zoom:1,demo:false,range:300,look:false,night:false,force:true,quality:'auto',motion:true,sound:true,music:2,fps:false,sensitivity:1}
let squad=settings(),room=null,selecting=false
try{squad=settings(JSON.parse(localStorage.getItem('is07-team')||'{}'))}catch{}
let picking='',pending=0,returnFocus=null
const hangar=id('frameBay')
function tag(){
 const q=suits[squad.role]
 $('#title footer .tag').innerHTML='<span class="redbars"></span> '+q.id+' &nbsp; / &nbsp; '+q.name
}
tag()
function pick(role=squad.role){
 release()
 picking=selecting?'team':s.mode==='inspect'?'bay':'home'
 pending=roleOf(role)
 returnFocus=document.activeElement
 for(const n of ['title','teams','inspect'])id(n).inert=true
 hangar.innerHTML=roster(picking)
 indicate(hangar,pending);show('frameBay',true)
 act('choose'+pending).focus({preventScroll:true})
}
function commit(a){
 const from=picking
 picking='';show('frameBay',false)
 for(const n of ['title','teams','inspect'])id(n).inert=false
 if(location.hash==='#suits')history.replaceState(null,'',location.pathname+location.search)
 returnFocus?.focus?.({preventScroll:true})
 if(a==='cancelSuit')return
 squad.role=pending;tag()
 try{localStorage.setItem('is07-team',JSON.stringify(squad))}catch{}
 if(a==='suitTeam')return briefing()
 if(a==='suitInspect'){selecting=false;show('teams',false);dispatch('inspect');return}
 if(from==='team')return briefing()
 if(from==='bay'){game.combat.fit(pending);review(false);s.force=true;return}
 toast(suits[pending].jp+'　'+suits[pending].name+' を選択')
}
id('hud').insertAdjacentHTML('beforeend',hudMarkup())
function leaveRoom(){room?.close();room=null}
function briefing(){
 dismiss(true);leaveRoom();mode('title')
 selecting=true;show('title',false);show('teams',true)
 id('teams').innerHTML=lobby(squad)
 if(!game)prepare(locker.bodies(squad.role))
 chart(id('tactics'),layout(squad.field,squad.rule==='raid'),squad)
}
function deploy(link=null){
 if(loading)return
 if(link){squad=link.config;tag()}
 try{localStorage.setItem('is07-team',JSON.stringify(squad))}catch{}
 selecting=false;show('teams',false)
 s.infantryStart=s.practice=s.chaseStart=false;s.sortieGun=0
 enter('live',true)
}
function disconnected(){
 if(loading){leaveRoom();id('skipLaunch').click();return}
 briefing();toast('ホストとの通信が終了したよ')
}
const prefs=['quality','motion','sound','music','fps','sensitivity']
try{let cfg=JSON.parse(localStorage.getItem('is07-prefs')||'{}');for(let k of prefs)if(k in cfg)s[k]=cfg[k]}catch{}
let game,loading,modal='',previous='',lastFrame=0,debt=0,fpsStart=0,frames=0,fps=0,lastAdjust=0,ready=false,toastTimer,until=0,actionHint='',latestDrag=0,down={},moveId,lookId,lookStart,held=new Map(),axis={x:0,z:0},markers=[],skip=false
const inputs={slow:false,x:0,z:0,yaw:0,pitch:0,boost:false,fire:false}
function save(){
 id('soundIcon').setAttribute('href',s.sound?'#speaker':'#mute')
 try{localStorage.setItem('is07-prefs',JSON.stringify(Object.fromEntries(prefs.map(k=>[k,s[k]]))))}catch{}
if(game){if(!walkabout)fresh();else if(fitted!==s.quality)game.tour.fit(s.quality);fitted=s.quality}
}
let fitted=''
if(!(s.music>=0&&s.music<4))s.music=2
save();setMusic(s.music)
const ended=()=>!!finale||modal==='win'||modal==='lost'
// The score follows the screen: hangar until the controls are live, silence under the launch film.
setInterval(()=>music(loading&&!id('launchMovie').hidden?'':walkabout?walkabout.W?.S.alarm?'battle':'hangar':['live','walk','unload'].includes(s.mode)&&!ended()?'battle':'hangar',.1,{still:!!modal&&s.mode!=='title'&&!ended(),over:ended()}),100)
// The wardrobe. In the hangar it moves the machine aside and turns the camera to what is being tried on.
let payday=null
const locker=new Locker({title:id('title'),screen:id('screen'),game:()=>game,sound:()=>s.sound,play:e=>play(e),toast:m=>toast(m),role:()=>squad.role,
 setRole(n){squad.role=roleOf(n);tag();try{localStorage.setItem('is07-team',JSON.stringify(squad))}catch{}if(game){game.combat.fit(squad.role);review(false);s.force=true}},
 async enter(){if(s.mode==='inspect'&&game)return;dismiss(true);s.chaseStart=s.practice=s.infantryStart=false;await enter('inspect');if(s.mode!=='inspect')throw Error('closed')},
 leave(){dispatch('back')},view:fitting})
function fitting(tab){
 const tall=innerWidth<innerHeight;s.inspectCabin=false;s.pan=null
 if(!tab){review(false);return}
 const own=tab==='suit'||tab==='gun';review(own)
 s.pan=tall?[0,.54,own?1.75:1.62]:[-.48,0,1.06]
 if(tab==='mech'){s.orbit=-.52;s.elevation=tall?.09:.01}
 if(tab==='arms'){s.previewGun=squad.role===2?2:suits[squad.role].slots[0];if(squad.role===1){s.orbit=-.62;s.elevation=.09;s.zoom=s.zoomTarget=tall?.86:.80}else{testPose('aim');s.focus=3;s.orbit=1.17;s.elevation=.06;s.zoom=s.zoomTarget=.40}}
 if(tab==='suit'){s.orbit=-.6;s.elevation=tall?.12:.045;s.zoom=s.zoomTarget=tall?.70:.84}
 if(tab==='gun'){s.focus=4;s.orbit=.62;s.elevation=.11;s.zoom=s.zoomTarget=.58}
 if(tab==='cabin'){s.inspectCabin=true;s.headX=tall?0:-.42;s.headY=tall?-.80:-.36;s.force=true}
 latestDrag=s.time;put('spin',tab==='cabin'?'ドラッグで見回す':'ドラッグで回転')
}
addEventListener('resize',()=>{if(locker.open)fitting(locker.tab)})
function toast(msg,time=2700){put('toast',msg);clearTimeout(toastTimer);toastTimer=setTimeout(()=>put('toast',''),time)}
// Opened from the home screen the game already fills the display, so the button has nothing to do.
if(navigator.standalone||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches&&!document.fullscreenElement)for(const b of document.querySelectorAll('[data-do="full"]'))b.hidden=true
// ---- out of action, and the end of a match ------------------------------------
// The battle goes on by its own rules; this only decides what the player is shown meanwhile.
const fate=fateScreen(id('fate')),SHOCK=.75,HOLD=1.9
let downed=null,finale=null,footing=false,hullUp=true
const night='grayscale(1) sepia(.88) hue-rotate(85deg) saturate(2.8) brightness(1.55) contrast(1.18)'
// The GPU picture is graded in the pipeline. The plain renderer gets the same mood from a filter.
function tint(){
 const q=s.stage&&s.stage.t>=s.stage.cut?s.stage.kind:'',want=q?game?.still||q==='win'?'':'grayscale(.7) contrast(1.16) brightness(.82)':s.night?night:'',el=id('viewport')
 if(el.dataset.look!==want){el.dataset.look=want;el.style.filter=want}
}
function clearFate(){
 downed=finale=null;s.stage=null;footing=false;hullUp=true;fate.clear();id('hud').classList.remove('down','over');tint()
}
function shotDown(c){
 const b=c.battle,m=c.me,q=m.hp>0?null:b?c.slain:{hull:true},pilot=b?!!q&&!q.hull:c.foot&&!c.pilot.hp,k=q&&q.by>=0?b?.controllers[q.by]?.me:null
 // On foot there is no cockpit to lose: the picture leaves the pilot at once.
 const who=pilot?'pilot':'mech',cut=footing?0:SHOCK
 downed={t:0,cut,whole:m.wait||0,out:false}
 s.stage={kind:'down',dead:true,who,t:0,cut,p:(pilot?c.pilot.p:m.p).clone(),yaw:pilot?c.pilot.yaw:m.yaw}
 release();play('down');put('notice','')
 fate.down({text:pilot?'パイロット戦闘不能':footing?'乗機を破壊された':'機体大破',
  by:k?(k.side===m.side?'味方 ':'敵 ')+k.code+' '+suits[roleOf(k.role)].jp+(q.foot?' のパイロット':''):q?.by===-1?'自動砲':'',foot:footing})
 id('hud').classList.add('down')
}
function verdictLine(c,win){
 const b=c.battle
 if(tale)return b?b.verdict(win):win?MISSIONS.bay.win:MISSIONS.bay.lost
 if(!b)return win?'湾岸地区を奪還した':c.foot?'パイロット戦闘不能':'機体大破'
 const top=Math.max(...b.score),full=top>=b.target-1e-7
 if(b.raid)return full?win?'敵のデータを奪いきった':'自軍のデータを奪われた':'時間切れ　奪取率で決着'
 return full&&!b.extra?win?b.target+'点に先に届いた':'敵が先に'+b.target+'点に届いた':b.extra?'延長戦で決着':'時間切れ　得点で決着'
}
function beginFinale(c){
 const which=c.result,win=which==='win',b=c.battle,unit_=b?.raid?'%':''
 payday=c.practice?null:wages(win,c.me.stats,!!b);if(payday)locker.store.earn(payday.reduce((a,e)=>a+e[1],0))
 finale={which,t:0,cut:downed?0:.42,landed:false}
 release();play(which);id('hud').classList.remove('down');id('hud').classList.add('over')
 if(downed&&!win)s.stage.kind='lost' // the wreck stays in the picture
 else{
  // Look up at our own machine, or at whoever on our side is still standing.
  const mate=alive(c)||!b?null:b.teams[b.side].find(u=>u.hp>0),foot=!mate&&c.foot,u=mate||c.actor
  s.stage={kind:which,who:foot?'pilot':'mech',t:0,cut:finale.cut,p:u.p.clone(),yaw:u.yaw,dead:!mate&&!u.hp}
 }
 downed=null
 fate.close(which,{line:verdictLine(c,win),ours:b&&!tale?b.score[b.side]+unit_:null,theirs:b&&!tale?b.score[1-b.side]+unit_:null})
}
function endFinale(){
 const which=finale.which
 finale=null;fate.clear();id('hud').classList.remove('over');openDialog(which)
}
// Once per picture, after the battle has moved on.
function followFate(dt){
 const c=game.combat,b=c.battle
 if(!['live','walk'].includes(s.mode))return
 if(finale){
  finale.t+=dt;s.stage.t+=dt
  if(!finale.landed&&finale.t>=finale.cut){finale.landed=true;fate.land();play('slab')}
  if(finale.t>4.2)endFinale()
  return
 }
 const gone=b?!alive(c):c.result==='lost'
 if(gone&&!downed)shotDown(c)
 else if(downed&&!gone){downed=null;s.stage=null;id('hud').classList.remove('down');fate.up();s.force=true}
 else if(downed){downed.t+=dt;s.stage.t+=dt}
 if(downed){
  if(!downed.out&&downed.t>=downed.cut){downed.out=true;fate.outside()}
  downed.whole=Math.max(downed.whole,c.me.wait||0)
  fate.wait(b&&!c.result?c.me.wait:null,downed.whole)
 }else{
  if(b&&c.foot&&hullUp&&!c.me.hp)fate.jolt()
  footing=c.foot;hullUp=c.me.hp>0
 }
 // A match lost with the player's own machine lets the blow sink in first.
 if(c.result&&(!downed||downed.t>=HOLD))beginFinale(c)
}
function status(msg,duration=2.3){put('notice',msg);until=s.time+duration}
function emit(name,b,c){
 if(name=='status')status(b)
 if(name=='wave')status(b===3?'指揮機を撃破せよ':'敵機を捕捉  /  第 '+b+' 波')
 play(name,b,c)
}
const drawHits=hitDisplay(id('incoming')),drawMark=markDisplay(id('markers'),(...a)=>slide(...a))
const glass=telescope(s,{sound:n=>play(n)})
const layoutEditor=controlLayout(()=>openDialog('settings'))
const trigger=new Trigger()
const isRifle=()=>s.mode==='live'&&game?.combat.weapon===2&&!game.combat.foot&&game.combat.me.hp>0&&!game.combat.result&&!modal&&!picking
let rackTimer=0,fireDrag=null,fireDrags=new Map()
function abortAim(){trigger.cancel();fireDrag=null;s.scope=false;inputs.focus=inputs.shot=false}
function release(){abortAim();glass.drop();clearTimeout(rackTimer);down={};axis.x=axis.z=0;moveId=lookId=null;held.clear();fireDrags.clear();id('nub').style.transform='';inputs.fire=inputs.boost=false;s.tapFire=s.reloadTap=false;s.tapBoost=0}
function toggleNight(){
 s.night=!s.night;tint()
}
function mode(next){
 const ignition=s.mode==='boot'&&next==='live'
 layoutEditor.setMode(next)
 if(ignition){
  for(const el of document.querySelectorAll('#crosshair,#mission,#notice,#move,#actions button,#shieldKey,#topControls button:not([data-do="pause"])')){
   el.animate?.([{opacity:0},{opacity:1}],{duration:el.id==='crosshair'?180:390,easing:'ease-out'})
  }
 }
 s.mode=next;s.elapsed=0;s.force=true;until=0;put('notice','');put('floorGuide','');release()
 show('title',next=='title');show('inspect',next=='inspect');show('hud',next!='title'&&next!='inspect')
 if(next=='title'){clearFate();engine(false);if(s.night)toggleNight();id('fade').style.opacity=0}
 if(next=='off')play('thud')
 if(next=='boot')play('boot')
 if(next=='live'){s.headX=s.headY=0;s.look=false;play('ready');status(isRifle()?'攻撃を長押し → 指を動かして照準 → 離して発射':s.cam===1?'加速を長押しで発進　武器名で切替':s.practice?'射撃演習　標的からの反撃なし':'右計器をタップで切替　長押しで武器一覧',3.45)}
 if(next=='walk')status('歩行と走行を切替　飛行中は加速で前傾',3)
}
function testPose(name){
 const q=s.bench
 q.pose=q.pose===name?'idle':name
 q.round=-1;q.time=0;s.frozen=false;s.burst=null
 act('freeze').textContent='一時停止'
 for(let [cmd,mode] of [['testAim','aim'],['testBoost','boost'],['testHit','hit'],['walk','walk']]){
   act(cmd).setAttribute('aria-pressed',String(q.pose===mode))
 }
 if(q.pose!=='idle')s.open=false
 if(q.pose==='idle'&&!s.note){s.orbit=-.409;s.elevation=-.031}
 if(q.pose==='aim'){s.orbit=s.previewGun===3?-.262:1.012;s.elevation=.043}
 if(q.pose==='boost'){s.orbit=2.08;s.elevation=.025}
 if(q.pose==='hit'){s.orbit=-.294;s.elevation=-.053}
 latestDrag=s.time
}
// Each field note is tied to a point on a moving plate in local metres.
const records=[
 {part:'shield',at:[-1.6,2.08,0],yaw:-1.26,pitch:.09,zoom:.303,title:'第七埠頭の盾',
  story:'避難船をかばった盾に、斜めの傷が三本。いちばん深い傷は裏板の手前で止まっていた。'},
 {part:'pauldronL',at:[-.04,.44,-1.23],yaw:.22,pitch:.12,zoom:.245,title:'色の違う左肩',
  story:'左肩の装甲が割れた。僚機の予備装甲を切り出し、ボルト四本で留めた。'},
 {part:'pauldronL',at:[-.48,-.02,-1.38],yaw:-.17,pitch:-.04,zoom:.195,title:'三本の白線',
  story:'避難船の入港を知らせる無線が入るたび、整備長が左肩に白線を引いた。三隻とも、着いた。'}
]
function recordView(index){
 const note=records[index]
 s.note=note;s.logIndex=index
 show('serviceLog',!!note)
 id('inspect').classList.toggle('logView',!!note)
 act('service').setAttribute('aria-expanded',String(!!note))
 s.open=false;s.focus=0;s.zoomTarget=note?.zoom??1
 s.orbit=note?.yaw??-.409;s.elevation=note?.pitch??-.031
 act('closeup').textContent='拡大'
 latestDrag=s.time
 if(!note)return
 testPose('idle')
 put('recordNo','IS-07   /   整備記録   0'+(index+1)+'  /  03')
 put('recordTitle',note.title);put('recordBody',note.story)
 act('serviceNext').textContent=index===records.length-1?'最初の記録':'次の記録'
}
const pilotMoves={walk:['walk','歩行'],testAim:['run','走行'],testBoost:['fly','ホバリング'],testHit:['dash','高速飛行']}
function demoPilot(a){
 const k=pilotMoves[a]?.[0]
 s.pilotMode=k&&s.pilotMode!==k?k:'idle'
 s.frozen=false;act('freeze').textContent='一時停止'
 s.bench.time=0;s.zoomTarget=1;s.focus=0;act('closeup').textContent='拡大'
 for(const [key,[mode]] of Object.entries(pilotMoves))act(key).setAttribute('aria-pressed',String(s.pilotMode===mode))
 s.orbit=({walk:1.13,run:1.34,fly:2.38,dash:1.72,idle:-.62})[s.pilotMode]
 s.elevation=.062;latestDrag=s.time
}
function review(pilot){
 const q=suits[squad.role]
 s.bench=testRig();s.frozen=false;s.burst=null;s.inspectCabin=false;s.pan=null;put('spin','ドラッグで回転');recordView(-1)
 id('inspect').classList.toggle('pilotBay',pilot)
 act('pose').hidden=pilot
 // The two rebuilt machines have no Blender file of their present shape.
 const file=$('#inspectBar a');file.hidden=true
 const launch=act('chaseStart');launch.textContent=pilot?'パイロット出撃':'操縦席視点で出撃';launch.setAttribute('aria-label',launch.textContent)
 act('closeup').textContent='拡大';s.focus=0;s.zoomTarget=1
 testPose('idle');put('testReadout','')
 s.inspectPilot=pilot;s.previewGun=pilot?0:q.slots[0];s.pilotMode='idle';s.open=false
 s.zoom=1;s.orbit=pilot?-.6:-.409;s.elevation=pilot?.045:-.031;latestDrag=s.time
 if(pilot)game.combat.pilot.p.set(0,0,-12)
 $('.info h2').textContent=pilot?'PS-03':q.id
 $('.info b').textContent=pilot?'ASTER':q.name
 $('.info div').innerHTML=pilot?'全高 1.82 m<br>推進器 4 基':q.jp+'　HP '+q.hp+'<br>全高 '+q.height.toFixed(1)+' m　'+q.mass.toFixed(1)+' t'
 act('service').hidden=pilot||squad.role!==0
 act('previewPilot').textContent=pilot?'機体':'パイロット'
 act('pose').textContent=pilot?'噴射':'ハッチ開閉'
 for(const [name,[mode,label]] of Object.entries(pilotMoves))act(name).textContent=pilot?label:({walk:'歩行',testAim:s.previewGun===3?'斬撃':'構え',testBoost:'ブースト',testHit:'被弾'})[name]
 act('previewGun').textContent=pilot?infantry[0].jp:weaponFor(squad.role,s.previewGun).jp
}
async function enter(next,team=false,helmetView=false){
 if(loading)return
 hush()
 const joining=room
 let movie
 dismiss(true);clearFate()
 loading=true;show('loading',true);put('toast','');id('progress').value=.05
 try{
  if(team&&reel)movie=(game?game.film:lively())?playLive(s.sound):playLaunch(squad.role,s.sound)
  if(!game){
   let {createEngine}=await import('./render.js')
   game=await createEngine(id('viewport'),p=>{id('progress').value=p;movie?.load?.(p*.35)},emit)
   game.wear(locker.outfit())
   fresh()
  }
  game.wear(locker.outfit());await game.bodies?.(squad.role)
  if(joining&&joining!==room){
   loading=false;show('loading',false);disconnected();return
  }
  game.resize(s.quality)
  game.combat.reset(s.practice,squad.role);game.fx.clear();release()
  Object.assign(s,{first:true,cam:0,look:false,headX:0,headY:0,orbit:.41,elevation:-.095,hatch:next==='inspect'?0:1,kneel:0,demo:false,zoom:1,range:300,time:0,open:false})
  if(team){
   id('progress').value=.87
   if(movie?.show&&!movie.done){game.wear(locker.outfit());pace.use('film-'+s.quality,1,1.1);show('loading',false);await movie.show(game,{role:squad.role,quality:s.quality,pace});show('loading',true);fresh()}
   await movie?.finished
   if(joining&&joining!==room){
    loading=false;show('loading',false);disconnected();return
   }
   if(tale){if(tale.step.sortie==='home')await game.summon?.();new Sortie(game.combat,tale.step.sortie,tale.save)}else new Battle(game.combat,squad,room?.slot||0,room)
   await game.bodies?.(squad.role,game.combat.battle)
   id('radarPanel').classList.remove('large');id('radarPanel').setAttribute('aria-label','戦術マップの拡大')
  }
  if(s.night)toggleNight()
  review(false);s.pilot=game.combat.pilot
  if(next==='inspect'&&helmetView){
    s.focus=2
    s.zoom=s.zoomTarget=innerWidth < innerHeight ? .285 : .232
    s.orbit=-.375;s.elevation=.052
    act('closeup').textContent='手元'
  }
  s.range=squad.role===2?500:300
  if(next==='live'){
   s.cam=0;s.hatch=0;s.first=false
   if(!team&&allowed(squad.role,s.sortieGun))game.combat.me.weapon=game.combat.weapon=s.sortieGun
  }
  if(next==='walk'){onFoot(game.combat,v(0,0,-10.8),0);s.kneel=1;s.first=false}
  mode(next)
  if(tale)game.combat.mercy=tale.save.easy?.5:0
  if(tale)voices=new Voices(tale.step.sortie,game.combat,tale.save,(...a)=>radio.say(...a))
  if(tale&&team)status(MISSIONS[tale.step.sortie].goal,4)
  else if(team)status(game.combat.battle.raid?'敵の保管庫に忍び込み、データを奪え':game.combat.battle.hunt?'敵を撃破せよ　'+game.combat.battle.target+'点先取':room?'通信対戦　味方と拠点を確保せよ':'3拠点を確保　200点先取',3.3)
  id('progress').value=.96
  if(next==='board')play('board')
  lastFrame=0;debt=0;fpsStart=0;frames=0;fps=0
  game.draw(s,0);ui();show('loading',false)
  if(team&&room){room.wear=locker.outfit();room.start(game.combat.battle)}
  if(!ready){ready=true;requestAnimationFrame(frame)}
 }catch(e){failure(e,team)}
 finally{movie?.finish()}
 loading=false
}
// A walk through the carrier. It has a loop and controls of its own (stroll.js); the title waits behind it.
let walkabout=null
async function explore(){
 if(loading||walkabout)return
 if(!lively()){toast('この端末のブラウザーでは艦内探索を表示できない');return}
 dismiss(true);clearFate();release();loading=true;show('title',false)
 const walk=walkabout=playStroll({sound:s.sound,quality:s.quality,role:squad.role,pace,get game(){return game},choose(role){squad.role=role;tag();try{localStorage.setItem('is07-team',JSON.stringify(squad))}catch{}}})
 try{
  if(!game){const {createEngine}=await import('./render.js');game=await createEngine(id('viewport'),p=>walk.progress(p*.3),emit);game.wear(locker.outfit());fresh()}
  game.wear(locker.outfit());game.resize(s.quality);await game.bodies?.();await walk.show()
 }catch(e){console.error('ship',e);walk.finish();toast('艦に入れなかった。もう一度試してね')}
 finally{walkabout=null;loading=false;mode('title');fresh()}
}
// ---- the story ----------------------------------------------------------------------------------------
// It goes back and forth between the ship (stroll.js with scenes.js) and the sorties (sortie.js); saga.js keeps
// the place. While it is on, `tale` holds it, and the ordinary buttons of a battle lead back into it.
let tale=null,voices=null,afterSortie=null,reel=true
const book=new Book(),radio=headset(id('hud'))
function hush(){voices?.clear();voices=null;radio.clear()}
function closeTale(why){hush();const f=afterSortie;afterSortie=null;f?.(why)}
function fight(again=false){
 const key=tale.step.sortie;reel=!again // the launch is shown once, not before every new try
 squad.role=tale.save.role;tag();tale.keep()
 s.practice=s.infantryStart=s.chaseStart=false;s.sortieGun=0
 return new Promise(end=>{afterSortie=end;enter(key==='bay'?'board':'live',key!=='bay').then(()=>{reel=true;if(again&&tale&&s.mode==='board'){s.hatch=0;mode('live')}})})
}
async function aboardShip(opening){
 mode('title');loading=true;show('title',false)
 const walk=walkabout=playStroll({sound:s.sound,quality:s.quality,role:tale.save.role,pace,ready:opening||Promise.resolve(),get game(){return game},choose(role){squad.role=role;tag();try{localStorage.setItem('is07-team',JSON.stringify(squad))}catch{}},
  story:ui=>scenes(ui,tale,{store:locker.store,settings:()=>openDialog('settings')})})
 try{
  if(!game){const {createEngine}=await import('./render.js');game=await createEngine(id('viewport'),p=>walk.progress(p*.3),emit);fresh()}
  game.wear(locker.outfit());game.resize(s.quality);await game.bodies?.();await walk.show()
 }catch(e){console.error('ship',e);walk.finish('error')}
 finally{walkabout=null;loading=false;fresh()}
 return walk.why
}
async function story(){
 if(loading||walkabout||tale)return
 if(!lively()){toast('この端末のブラウザーではストーリーモードを表示できない。迎撃任務を始めるね',4200);dispatch('start');return}
 const pick=await openBook(book,{role:squad.role});if(!pick)return
 if(pick.solo){dispatch('start');return}
 tale=new Tale(book,pick.save);tale.keep(pick.save.place);squad.role=tale.save.role;tag();prepare(locker.bodies(squad.role))
 let why=''
 try{
  for(;;){
   const q=tale.step,c=tale.chapter
   // Between two chapters: the words on black hide the loading of what follows.
   let opening=null;if(!tale.save.step)opening=curtain(c.crawl||[],{card:c}).done
   if(!q){
    const last=tale.save.ch===5,pay=last?1000:300;locker.store.earn(pay);const done={...tale.save};tale.clock();done.time=tale.save.time;const over=tale.turn();mode('title');show('title',false)
    why=await chapterEnd(c,done,{pay,last:over,kept:book.kept});if(over||why==='title')break;continue
   }
   if(q.sortie){
    if(opening)await opening
    show('title',false);why=await fight(why==='again')
    if(why==='win'){tale.save.tries=0;tale.advance(null)}
    else if(why==='again')tale.save.tries++
    else if(why==='ship'&&tale.save.step){ // back to the hatch the player left by
     while(tale.save.step>0&&!tale.step.suit)tale.save.step--;tale.keep({zone:'hangar',p:[2,0,14.6],yaw:.1})}
    else break
   }else{why=await aboardShip(opening);if(why==='title'||why==='error')break}
  }
 }catch(e){console.error('story',e);why='error'}
 hush();tale=null;afterSortie=null;mode('title')
 if(why==='error')toast('物語を続けられなかった。「つづきから」でもう一度試してね',4200)
}
function failure(e,team=!!game?.combat.battle){
 if(tale){team=false;closeTale('title')}
 const stage=loading?'ゲームを開始できなかった':'ゲームが中断された'
 const message=e?.message||String(e)
 console.error(e);leaveRoom();mode('title');show('loading',false);loading=false
 const advice=team?'編成に戻ってもう一度出撃してね。':'もう一度ホームから試してね。'
 id('content').innerHTML=headline(team?'TEAM BATTLE':'IRON SURGE',stage)+
  '<p>'+(/boundingSphere/.test(message)?'3Dモデルの表示に失敗したよ。':'')+advice+'</p>'+
  (team?button('teams','編成に戻る','primary'):button('back','ホームに戻る','primary'))+
  button('reload','再読み込み')+'<details><summary>エラーの詳細</summary><p id="errorText"></p></details>'
 put('errorText',[game?.backend,message].filter(Boolean).join(' / '))
 previous='';modal='error';show('modal',true)
 $('.dialog .close').hidden=false;$('.dialog').scrollTop=0
}
const BGM=['OFF','小','中','大']
const button=(k,t,c='thin')=>'<button data-do="'+k+'" class="'+c+'">'+t+'</button>'
const row=(a,b)=>'<div class="row"><b>'+a+'</b><span>'+b+'</span></div>'
const headline=(en,ja)=>'<small>'+en+'</small><h2>'+ja+'</h2>'
// The points of the battle, once, on the page with the result.
function paySlip(){return payday?`<p class="payday">補給ポイント <b>+${payday.reduce((a,e)=>a+e[1],0)}</b><br><span>${payday.map(e=>e[0]+' '+e[1]).join('　')}　／　所持 ${locker.store.d.p} P</span></p>`:''}
function openDialog(type){
 if(modal==='layout'&&type!=='settings')layoutEditor.close(false,false)
 release();engine(false)
 if(modal==='pause')previous='pause'
 modal=type;id('modal').style.zIndex=walkabout?1400:'';show('modal',true);$('.dialog').scrollTop=0;$('.dialog .close').hidden=type=='win'||type=='lost'
 let h='',c=game?.combat
 if(type==='rules'){
  h=(squad.rule==='raid'?raidRules:squad.rule==='hunt'?huntRules(squad):rules)+button('dismiss','戻る')
 }else if(type==='armory'){
  h=headline(c.suit.id+'  /  '+c.suit.jp,'武器を選択')+'<div class="gunGrid">'+c.suit.slots.map((i,n)=>{
   const w=weaponFor(c.me.role,i)
   return '<button data-do="arm'+i+'" aria-pressed="'+(c.weapon===i)+'"><small>0'+(n+1)+'　'+w.title+'</small><b>'+w.jp+'</b><span>'+w.type+'　'+w.reach+' m</span></button>'
  }).join('')+'</div>'
 }else if(type=='guide'){
  h=headline('PILOT MANUAL','操作ガイド')+'<p>「ストーリーモード」は、母艦カザキリの中で人と話し、出撃して進む全6話の物語。区切りごとに自動で記録され、艦の中ではいつでも3つの枠にセーブできる。「パイロット出撃」は歩兵から始まり、敵の3波を迎え撃つ。スマホは横向きがおすすめ。</p>'+
  row('移動','左スティック ／ WASD')+row('照準','手動で狙う。画面をドラッグ ／ 矢印キー')+row('攻撃','赤い照準ボタンを長押し ／ F')+row('命中','照準に4本の線と与えたダメージ、敵の残りHP。橙は背面で1.25倍、青は盾で防がれた、赤は撃破')+row('武器変更','右の GUN HEAT 計器か外部視点の武器名 ／ Q・1〜3')+row('直接選択','右計器を長押し ／ 上の 01〜03 をタップ')+row('シールド','左の盾マーク ／ G')+row('加速・飛行','加速を長押し ／ Shift　飛行 ／ Space')+row('視点切替','カメラ ／ C　操縦者 → 肩越し → 追従 → 旋回')+row('機体を見る','構え・斬撃・ブースト・被弾を再生。拡大→接写→手元で握りを確認')+row('見回す','目のマーク ／ V　上下左右にドラッグ')+row('乗り降り','着地して出口マーク ／ E')+
  '<p>丸いレーダーで表示距離、左の BOOST 計で飛行を切り替え。推進剤は飛行と加速で減り、どちらもやめると回復する（落ちている間も戻る）。天井のスイッチで暗視・視点切替・降機ができるよ。盾は正面120度の攻撃を防ぎ、格納中に回復。射撃演習では反撃のない標的を何度でも狙えるよ。</p>'+
  '<h3>機体選択</h3>'+row('近距離型','焼き刃で31 m以内を三連撃。ブースト中と、離してから0.7秒以内は、一回転して周りを薙ぐ。散弾砲は一度に7発')+row('中距離型','ライフルで制圧し、背中の大砲で撃ち抜く。大砲は約1.6秒に1発で、着弾点の周りにも当たる。26 m以内は光刃')+
  row('狙撃銃','攻撃 ／ F を長押しで4倍スコープ。指を滑らせて狙い、離すと1発。短押しは等倍で発射')+row('二丁拳銃','武器変更で長銃を背中に収納。攻撃長押しで左右交互に連射')+row('感知弾','センサー弾 ／ R。壁や地面に設置。敵が16 m以内に入ると爆発。再使用は7秒後。左手で投げるので、投げ終わるまで約1秒は撃てない')+row('光学迷彩','遠距離型の盾の位置 ／ G。移動時は高速化。攻撃・被弾・燃料切れで解除')+row('支援型','盾を展開して射撃・加速を止め、85 m以内の味方を修理。被弾しなければ自機も回復')+
  '<h3>パイロット戦闘</h3><p>降りたあとも戦闘は続くよ。自機から14 m以内で「再搭乗」。パイロットのHPがゼロになると作戦失敗。演習も降機して遊べるよ。</p>'+
  row('歩行・走行','速度ボタン ／ T。歩行は最高1.75 m/s。走行はスティックの倒し方で歩きから走りへ。飛行中は加速で前傾')+row('武器変更','下部の武器名 ／ Q・1・2')+row('再装填','弾数をタップ ／ R　残弾ゼロで自動')+row('スコープ','スコープボタン ／ V・右クリック。軽く押すと構えたまま、長押しなら離すまで。そのまま指を滑らせて狙える。構えている間は歩みが遅くなり、加速で解除')+row('K-9','手動照準の連射式。スコープは等倍で、銃を目の高さに構えて光る点を合わせる')+row('AT-2','直進式の対メカ弾。照準器は×4・×8の熱線映像で、機体と人が白く光る')+row('スーツ','飛行で浮上、加速で噴射。どちらも推進剤を使い、やめると回復')+row('視点切替','背後 → 一人称 → 旋回')
 }else if(type=='settings'){
  h=headline('SYSTEM','設定')+row('描画品質','<select id="quality" aria-label="描画品質"><option value="auto">自動調整</option><option value="low">軽量</option><option value="max">高画質</option></select>')+
  (walkabout?'':row('操作ボタン',button('controlLayout','配置・大きさを変更','toggle')))+
  row('視点感度','<input id="sens" aria-label="視点感度" type="range" step=".1" min=".4" max="2" value="'+s.sensitivity+'">')+
  [['motion','機体の揺れ'],['sound','サウンド'],['music','BGM の音量'],['fps','FPS 表示']].map(([k,t])=>row(t,button(k,k==='music'?BGM[s.music]:s[k]?'ON':'OFF','toggle'))).join('')+
  (game?.renderer.pipe&&!room&&(s.mode==='live'||s.mode==='walk')?row('動作の重さ',button('weigh','測る','toggle')):'')+
  '<p>'+(game?'描画方式　'+game.backend+'　 /　'+(fps||'—')+' FPS':'描画方式は搭乗時に決まる。自動調整と高画質では、重い場面だけ描く細かさを下げて、動きのなめらかさを保つよ。')+'</p><p>BGM はこのゲームのためのオリジナル曲。楽器の録音素材　VSCO 2 Community Edition / Versilian Studios（CC0）</p>'
 }else if(type=='pause'){
  if(tale){
   h=headline('第'+tale.chapter.no+'話','一時停止')+'<p class="taleGoal">目的　'+MISSIONS[tale.step.sortie].goal+'</p>'+button('dismiss','戦場に戻る','primary')+button('taleRetry','この任務を最初から')+button('taleShip',tale.save.step?'艦に戻る':'ストーリーをやめる')+button('guide','操作ガイド')+button('settings','設定')+button('back','タイトルに戻る')+'<p>ここまでの物語は記録されているよ。次は、この任務の最初から始まる。</p>'
  }else if(c?.battle){
   const b=c.battle
   h=headline(b.map.en,room?'戦闘続行中':'一時停止')+button('dismiss','戦場に戻る','primary')+scores(b)+button('settings','設定')+button('teams','離脱して編成に戻る')+button('back','タイトルに戻る')+(b.raid?raidRules:b.hunt?huntRules(b.config):rules)
  }else h=headline('PAUSED','一時停止')+button('dismiss','再開','primary')+(c?.practice?row('標的撃破',c.kills+' 機　ドローン '+c.droneKills+' 機')+row('発射数',c.rounds+' 回')+button('practice','演習をやり直す'):'')+button('guide','操作ガイド')+button('settings','設定')+button('back','タイトルに戻る')
 }else if(tale&&(type==='win'||type==='lost')){
  const n=tale.save.tries
  h='<div class="taleEnd">'+headline(type==='win'?'MISSION COMPLETE':'MISSION FAILED',type==='win'?'任務達成':'任務失敗')+'<p>'+verdictLine(c,type==='win')+'</p>'+paySlip()+(type==='win'?button('taleNext','物語を進める','primary'):
   button('taleRetry','もう一度','primary')+(tale.save.easy?'':button('taleEasy','やさしくして、もう一度'))+(tale.save.step?button('taleShip','艦に戻る'):'')+button('back','タイトルに戻る')+(n>1&&!tale.save.easy?'<p>「やさしい」では、受けるダメージが約半分になるよ。難しさは、艦のメニューでいつでも戻せる。</p>':''))+'</div>'
 }else if(type=='win'||type=='lost'){
  if(c.battle){
   h=headline(c.battle.map.en,type==='win'?'勝利':'敗北')+paySlip()+scores(c.battle)+
    (room?'':button('deploy','同じ編成で再戦','primary'))+button('teams','編成に戻る')+button('back','タイトルに戻る')
  }else h=headline(type==='win'?'MISSION COMPLETE':'MISSION FAILED',type==='win'?'湾岸地区を奪還':c.foot?'パイロット戦闘不能':'機体大破')+paySlip()+
   row('撃破数',c.kills+' / 6')+row('歩兵で撃破',c.footKills+' 機　ドローン '+c.droneKills+' 機')+row('パイロット HP',Math.ceil(c.pilot.hp)+' / 100')+row('シールドで防いだ弾',c.parries+' 発')+row('制圧した敵部隊',c.completed+' / 3')+row('行動時間',Math.floor(c.t/60)+'分 '+Math.floor(c.t%60)+'秒')+row('残存装甲',Math.ceil(c.me.hp)+' / '+c.me.max)+
   button('retry','再出撃','primary')+button('back','タイトルに戻る')
 }
 if(type==='guide'||type==='settings')h+=button('dismiss',previous?'一時停止に戻る':'閉じる')
 id('content').innerHTML=h
 if(type=='settings'){
  id('quality').value=s.quality;id('quality').onchange=e=>{s.quality=e.target.value;save()}
  id('sens').oninput=e=>{s.sensitivity=+e.target.value;save()}
 }
}
// Find out on the device itself what holds the game up. The table is meant to be sent as a screenshot.
let weighing=false
const per=t=>(t/Math.max(1,diary.n)).toFixed(1)
async function weigh(){
 if(weighing||!game||modal!=='settings')return
 weighing=true;id('content').innerHTML=headline('CHECK','測定中…')+'<p id="weighStep">15秒くらい、そのまま待ってね。</p>';$('.dialog .close').hidden=true;await new Promise(f=>setTimeout(f,250))
 let r=null;try{r=await measure(game,s,ui,t=>put('weighStep','測っているもの　'+t))}catch(e){console.error(e)}
 weighing=false;$('.dialog .close').hidden=false;lastFrame=0
 if(modal!=='settings')return
 id('content').innerHTML='<h2 class="weighHead">動作の重さ<small>1コマにかかる時間（ミリ秒）。この画面をスクショで送ってね</small></h2>'+(r?'<div class="weigh">'+r.rows.map(([n,m])=>'<div><span>'+n+'</span><b>'+m+'</b></div>').join('')+'</div><p class="weighNote">対戦中 '+(pace.mean<.5?Math.round(1/pace.mean)+' FPS':'—')+'　計算 '+per(diary.sim)+' 命令 '+per(diary.draw)+' 表示 '+per(diary.ui)+'　間隔 '+['g1','g2','g3','g4'].map(k=>Math.round(diary[k]/Math.max(1,diary.n)*100)).join('/')+'%　画面の更新 '+r.beat+' 回/秒　先回り '+(game.canLead&&lead.on(s.quality)?'入':'切')+(lead.saved[s.quality]?.plain?'（'+lead.saved[s.quality].plain+'/'+lead.saved[s.quality].ahead+'）':'')+'　描画品質 '+({auto:'自動調整',low:'軽量',max:'高画質'})[s.quality]+'　細かさ '+game.fine+'%　'+r.note.map(t=>t.replace(/[<>&]/g,'')).join('　')+'</p>':'<p>この端末では測れなかったよ。</p>')+button('dismiss',previous?'一時停止に戻る':'閉じる')
 $('.dialog').scrollTop=0
}
function dismiss(force=false){
 if(weighing)return

 if(modal==='layout'){layoutEditor.close(false,!force);if(!force)return}
 if(!force&&(modal==='win'||modal==='lost'))return
 let prev=previous;modal='';previous='';show('modal',false)
 if(!force&&prev)openDialog(prev)
 lastFrame=0
}
function board(){
 const c=game.combat
 if(c.battle){c.battle.transfer(c);return}
 if(s.pilot.p.distanceTo(c.me.p)>14){status('機体から14 m以内に近づこう');return}
 c.foot=false;c.drone=null;c.damage=c.shake=0
 s.from=s.pilot.p.clone().add(v(0,1.66,0));s.first=false;s.cam=0;s.look=false;mode('board');play('board')
}
function dismount(){
 if(game.combat.battle){game.combat.battle.transfer(game.combat);return}
 let {me:m}=game.combat
 if(m.air||!m.ground||m.jet){status('着地してから降りよう');return}
 const c=game.combat
 let end=null
 for(let a of [0,.79,-.79,1.57,-1.57,Math.PI]){
  let p=m.p.clone().add(v(0,0,-10.8).applyAxisAngle(up,a+m.yaw))
  let eye=p.clone().add(v(0,1.66,0))
  if(!c.clear(m.p.clone().add(v(0,2,0)),eye)||Math.abs(p.x)>204||p.z>12||p.z<-447)continue
  if(m.p.y>.3){status('地面まで降りてから降機しよう');return}
  end=p;break
 }
 if(!end){status('開けた場所に移動してから降りよう');return}
 onFoot(c,end,m.yaw);s.cam=0
 s.from=end.clone().add(v(0,1.66,0));s.look=false;s.headX=s.headY=0
 mode('unload');play('board')
}
function dispatch(a){
 if(a==='power'&&s.mode!=='off')return
 enable(s.sound)
 if(finale)return
 if(!['fire','boost'].includes(a))play('tap')
 if(picking){
  if(/^choose[0-3]$/.test(a)){pending=+a.slice(-1);indicate(hangar,pending)}
  else if(['cancelSuit','applySuit','suitInspect','suitTeam'].includes(a))commit(a)
  return
 }
 if(a==='suits'){pick();return}
 if(a==='teams'){briefing();return}
 if(a==='home'){leaveRoom();selecting=false;show('teams',false);mode('title');return}
 if(a==='deploy'){if(!room)deploy();return}
 if(a==='dismiss'){dismiss();return}
 if(a==='rules'){openDialog('rules');return}
 if(a==='connect'&&selecting){
   leaveRoom();room=pairing(squad,deploy,status,disconnected);return
 }
 if(a==='netOffline'&&selecting){leaveRoom();deploy();return}
 if(a==='netLeave'){leaveRoom();return}
 if(a.startsWith('net')){room?.click(a.slice(3));return}
 if(selecting&&['control','raid','hunt'].includes(a)){squad.rule=a;briefing();return}
 if(selecting&&/^arena[0-2]$/.test(a)){squad.field=+a[5];briefing();return}
 if(selecting&&/^size[ab][2-5]$/.test(a)){squad[a[4]]=+a[5];briefing();return}
 if(a==='diagram'){
  const b=game?.combat.battle
  if(!b)return
  const large=id('radarPanel').classList.toggle('large')
  id('radarPanel').setAttribute('aria-label',large?'戦術マップを閉じる':'戦術マップの拡大')
  chart(id('tacticalRadar'),b.map,b.config,b);return
 }
 if(/^order[0-3]$/.test(a)){game?.combat.battle?.command(a[5]==='3'?-1:+a[5]);return}
 if(a==='reload'){location.reload();return}
 if(a==='music'){
  s.music=(s.music+1)%4;setMusic(s.music);save();if(modal==='settings')$('#content [data-do="music"]').textContent=BGM[s.music];return
 }
 if(a==='sound'||a==='motion'||a==='fps'){
  s[a]=!s[a];enable(s.sound);save()
  if(modal==='settings')$('#content [data-do="'+a+'"]').textContent=s[a]?'ON':'OFF'
  if(a==='sound'&&s.sound)play('ready')
  return
 }
 if(a==='weigh'){weigh();return}
 if(a==='controlLayout'){release();modal='layout';show('modal',false);layoutEditor.open(s.mode==='walk'?'pilot':'mech');return}
 if(a==='settings'||a==='guide'||a==='pause'){openDialog(a);return}
 if(a==='full'){
  if(document.fullscreenElement)document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('横向きでプレイしてね'))
  else toast('共有ボタン →「ホーム画面に追加」。できたアイコンから開くと全画面になるよ',7000)
  return
 }
 if(a==='stroll'){explore();return}
 if(a==='story'){story();return}
 if(tale&&a.startsWith('tale')){if(a==='taleEasy'){tale.save.easy=true;tale.keep()}dismiss(true);closeTale({taleNext:'win',taleRetry:'again',taleEasy:'again',taleShip:'ship'}[a]);return}
 if(a==='back'){if(tale){dismiss(true);closeTale('title')}locker.hide();dismiss(true);leaveRoom();show('teams',false);selecting=false;mode('title');return}
 if(['start','inspect','retry','practice','sortie'].includes(a)){
  const retry=a==='retry'
  if(!retry){s.chaseStart=false;s.practice=a==='practice';s.infantryStart=a==='sortie'}
  enter(a==='inspect'?'inspect':s.infantryStart?'walk':s.chaseStart?'live':'board').then(()=>{if(retry&&s.mode==='board'){s.hatch=0;mode('live')}});return
 }
 if(modal==='armory'&&/^arm[0-3]$/.test(a))dismiss()
 if(!game||modal)return
 let c=game.combat
 if(a==='service'){recordView(0);return}
 if(a==='serviceNext'){recordView((s.logIndex+1)%records.length);return}
 if(a==='whole'){recordView(-1);return}
 if(s.note&&s.mode==='inspect'&&a!=='freeze')recordView(-1)
 if(a==='chaseStart'){
   if(s.inspectPilot){dispatch('sortie');return}
   s.practice=s.infantryStart=false;s.chaseStart=true;s.sortieGun=s.previewGun;enter('live');return
 }
 if(a==='previewPilot'){review(!s.inspectPilot);return}
 if(a==='previewGun'){
   s.previewGun=s.inspectPilot?(s.previewGun+1)%infantry.length:nextGun(squad.role,s.previewGun)
   if(!s.inspectPilot)act('testAim').textContent=s.previewGun===3?'斬撃':'構え'
   if(!s.inspectPilot&&s.bench.pose==='aim')testPose('idle')
   act('previewGun').textContent=(s.inspectPilot?infantry[s.previewGun]:weaponFor(squad.role,s.previewGun)).jp
   return
 }
 if(s.inspectPilot&&pilotMoves[a]){demoPilot(a);return}
 if(a==='freeze'){
   s.frozen=!s.frozen;act(a).textContent=s.frozen?'再生':'一時停止';return
 }
 if(a==='closeup'){
   s.focus=(s.focus+1)%(s.inspectPilot?3:4)
   s.zoomTarget=[1,.565,.286,.223][s.focus]
   if(s.focus===3){s.orbit=1.17;s.elevation=.048}
   act(a).textContent=(s.inspectPilot?['拡大','接写','全身']:['拡大','接写','手元','全身'])[s.focus];latestDrag=s.time;return
 }
 if(['testHit','testBoost','walk','testAim'].includes(a)&&!s.inspectPilot){
    testPose(({testAim:'aim',testHit:'hit',testBoost:'boost',walk:'walk'})[a]);return
 }
 if(a==='pose'){if(s.bench.pose!=='idle')testPose('idle');s.frozen=false;act('freeze').textContent='一時停止';s.open=!s.open;play('thud');return}
 if(a==='context'||a==='power'){
  if(s.mode==='board'){s.hatch=0;s.kneel=0;mode('off')}
  else if(s.mode==='boot'){s.hatch=0;mode('live')}
  else if(s.mode==='off')mode('boot')
  else if(s.mode==='walk')board()
  else if(s.mode==='live'&&a==='context')dismount()
  return
 }
 if(s.mode==='walk'){
   if(a==='stride'){inputs.slow=!inputs.slow;status(inputs.slow?'歩行　足元を調整':'走行　スティックで速度調整',1.1);return}
   if(a==='camera'){
    s.cam=(s.cam+1)%3;s.orbit=-c.pilot.yaw-.52;s.elevation=.1
    status(['背後視点','一人称視点','旋回視点　ドラッグで回転'][s.cam],1.55)
   }
   if(a==='route'){c.battle?.guide(c);return}
   if(room?.guest&&['ascend','weapon','reloadGun'].includes(a)){room.action(a);return}
   if(a==='ascend')suitLift(c)
   if(a==='weapon')switchSidearm(c)
   if(a==='reloadGun')s.reloadTap=true
   if(a==='scope')glass.set(!glass.want)
   if(a==='glassPower')glass.turn()
     return
 }
 if(s.mode!='live')return
 if(downed)return
 if(a==='camera'){s.cam=[3,2,0,4,1][s.cam];s.look=false;s.headX=s.headY=0;s.orbit=-c.me.yaw+.54;s.elevation=-.18;s.force=true;status(['操縦席','追従視点','外部カメラ  /  ドラッグで回転','操縦者カメラ','肩越しカメラ'][s.cam],1.4)}
 if(a==='look'){s.cam=0;s.look=!s.look;s.headX=s.headY=0;s.force=true;status(s.look?'ドラッグで足下や後ろも見える  /  目のマークで戻る':'正面視点')}
 if(c.battle&&!c.actor.hp)return
 if(a==='weapon'||a==='exit'||/^arm[0-3]$/.test(a)||a==='sensor')abortAim()
 if(room?.guest&&['ascend','guard','sensor'].includes(a)){room.action(a);return}
 if(room?.guest&&(/^arm[0-3]$/.test(a)||a==='weapon')){room.action(a==='weapon'?'arm'+c.nextGun:a);return}
 if(a==='exit')dismount()
 if(a==='ascend')c.flight()
 if(a==='guard')c.guard()
 if(a==='sensor')c.sensor()
 if(/^arm[0-3]$/.test(a))c.setGun(+a[3])
 if(a==='weapon')c.setGun(c.nextGun)
 if(a==='range'){s.range=s.range==300?125:s.range==125?500:300;status('レーダー  '+s.range+' m')}
 if(a==='night')toggleNight()
 if(a==='telemetry')status('装甲 '+Math.ceil(c.me.hp)+' / '+c.me.max+'　速度 '+Math.round(c.me.vel.length()*3.6)+' km/h　高度 '+Math.round(c.me.p.y)+' m')
}
const instantAction=a=>a==='ascend'||a==='sensor'||a==='guard'
// A phone sends no click for a second finger while the first one holds the stick. A tap of such a finger on
// any other button is therefore turned into one, and should the phone send its own after all, that is dropped.
let second=null,ghost=null
document.addEventListener('pointerdown',e=>{
 const b=e.pointerType==='touch'&&!e.isPrimary&&e.target.closest?.('button')
 second=b&&!b.disabled&&!['fire','boost','scope'].includes(b.dataset.do)&&!instantAction(b.dataset.do)?{id:e.pointerId,b}:second
},true)
for(const k of ['pointerup','pointercancel'])document.addEventListener(k,e=>{
 if(second?.id!==e.pointerId)return
 const {b}=second,r=b.getBoundingClientRect();second=null
 if(k==='pointercancel'||!b.isConnected||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return
 b.click();ghost={b,at:performance.now()}
})
document.addEventListener('click',e=>{if(e.isTrusted&&ghost&&performance.now()-ghost.at<500&&ghost.b.contains(e.target)){ghost=null;e.stopImmediatePropagation();e.preventDefault()}},true)
document.addEventListener('click',e=>{
 if(finale){if(finale.t>finale.cut+.8&&e.target.closest('#fate'))endFinale();return}
 const control=e.target.closest('[data-do]'),a=control?.dataset.do
 if(!a||['fire','boost'].includes(a))return
 // Physical pointers already activated these actions on pointerdown.
 // Keep keyboard/assistive activation (a click with no pointer) working.
 if((instantAction(a)||a==='scope')&&(e.detail!==0||e.pointerType||control.disabled))return
 dispatch(a)
})
document.addEventListener('contextmenu',e=>e.preventDefault())
function stick(e){
 let b=id('move').getBoundingClientRect(),x=(e.clientX-b.x-b.width/2)/b.width,z=(e.clientY-b.y-b.height/2)/b.height,r=Math.max(.335,Math.hypot(x,z))
 axis.x=x/r;axis.z=z/r
 id('nub').style.transform='translate('+axis.x*(id('move').offsetWidth||b.width)*.3+'px,'+axis.z*(id('move').offsetWidth||b.width)*.3+'px)'
}
document.addEventListener('pointerdown',e=>{
 if(loading||picking||modal||!game||s.mode=='title'||finale)return
 const control=e.target.closest('[data-do]'),a=control?.dataset.do
 // Secondary touch pointers may not generate a click while the move stick
 // is held. Dispatch these discrete actions immediately, without touching
 // movement or fire pointer ownership.
 if(instantAction(a)){
  if(e.button!==0||control.disabled||!['live','walk'].includes(s.mode))return
  e.preventDefault()
  dispatch(a);return
 }
 if(a==='scope'){
  if(e.button!==0||s.mode!=='walk')return
  e.preventDefault();glass.down(e.pointerId,performance.now());fireDrags.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0})
  e.target.closest('button').setPointerCapture(e.pointerId);return
 }
 if(a==='fire'||a==='boost'){
   if(a==='fire'&&isRifle()){
    if(!trigger.press(e.pointerId,performance.now()))return
    fireDrag={x:e.clientX,y:e.clientY,moved:0};s.look=false
   }else{
    if(a==='fire'){s.tapFire=true;fireDrags.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0})}else s.tapBoost=s.time+.23
    held.set(e.pointerId,a)
   }
   e.target.closest('button').setPointerCapture(e.pointerId);return
 }
 if(a||e.target.closest('a'))return
 if(e.target.closest('#move')){
  if(moveId!=null)return
  moveId=e.pointerId;id('move').setPointerCapture(e.pointerId);stick(e);return
 }
 if(lookId==null){
  lookId=e.pointerId;lookStart={x:e.clientX,y:e.clientY,moved:0};e.target.setPointerCapture(e.pointerId)
  if(s.mode==='live'&&s.cam===0&&!s.scope){
    const control=game.pit.pick(game.cam,e.clientX,e.clientY)
    if(control==='weapon'||/^arm[0-3]$/.test(control)){
      clearTimeout(rackTimer)
      rackTimer=setTimeout(()=>{
        if(!modal&&lookId===e.pointerId&&lookStart.moved<12&&s.mode==='live'&&s.cam===0){
          play('tap');openDialog('armory')
        }
      },390)
    }
  }
 }
})
document.addEventListener('pointermove',e=>{
 if(modal||!game||finale)return
 if(e.pointerId===moveId){stick(e);return}
 const firing=e.pointerId===trigger.owner||fireDrags.has(e.pointerId)
 const drag=e.pointerId===trigger.owner?fireDrag:fireDrags.get(e.pointerId)??(e.pointerId===lookId?lookStart:null)
 if(!drag)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY
 if(drag.moved<3)return
 let f=s.sensitivity*2.85/Math.max(innerWidth,innerHeight*.88)
 if(s.scope||drag===fireDrag)f*=.228
 else if(s.mode==='walk')f*=glass.slow()
 dx*=f;dy*=f
 if(!s.scope&&!glass.want&&drag!==fireDrag&&(s.mode==='inspect'||s.cam===2&&(s.mode==='live'||s.mode==='walk'))){
  if(s.mode==='inspect'&&s.inspectCabin){s.headX=clamp(s.headX-dx*1.6,-2.6,2.6);s.headY=clamp(s.headY-dy*1.35,-1.22,.72);return}
  s.orbit+=dx*1.64;s.elevation=clamp(s.elevation+dy,-.32,.69);latestDrag=s.time
  // In free-orbit views a fire drag also changes the actor's manual aim.
  if(!firing||s.mode==='inspect')return
 }
 if(!s.scope&&!firing&&s.mode==='live'&&s.look){
  s.headX=clamp(s.headX-dx*1.6,-2.6,2.6);s.headY=clamp(s.headY-dy*1.35,-1.22,.72)
 }else if(s.mode==='walk'||s.mode==='live'){
  const u=s.mode==='walk'?s.pilot:game.combat.me
  if(game.combat.path&&drag.moved>12){game.combat.path=null;room?.action('cancelRoute')}
  u.yaw-=dx;u.pitch=clamp(u.pitch-dy,-1.21,1.31)
 }
})
function pointerDone(e){
 glass.up(e.pointerId,performance.now(),fireDrags.get(e.pointerId)?.moved||0)
 if(e.pointerId===trigger.owner){
   trigger.release(e.pointerId,e.type==='pointerup'&&isRifle())
   fireDrag=null;s.scope=false
 }
 if(e.pointerId===moveId){moveId=null;axis.x=axis.z=0;id('nub').style.transform=''}
 if(e.pointerId===lookId){
  clearTimeout(rackTimer);lookId=null
  if(e.type==='pointerup'&&lookStart?.moved<10&&s.mode==='walk'&&(s.cam!==2||glass.on)&&e.button!==2)s.tapFire=true
  if(e.type==='pointerup'&&lookStart?.moved<10&&s.cam===0&&['live','off'].includes(s.mode)){
   let which=s.scope?null:game.pit.pick(game.cam,e.clientX,e.clientY)
   if(which)dispatch(which)
   else if(which==null&&s.mode==='live'&&!s.look&&!isRifle()){s.tapFire=true}
  }
 }
 held.delete(e.pointerId);fireDrags.delete(e.pointerId)
}
for(let k of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(k,pointerDone)
// With a mouse the right button holds the sight up, and the wheel changes its power.
for(const [k,up] of [['mousedown',true],['mouseup',false]])document.addEventListener(k,e=>{if(e.button===2&&s.mode==='walk'&&!modal&&!loading&&!finale&&(!up||!e.target.closest?.('button')))glass.set(up)})
document.addEventListener('wheel',e=>{if(!picking&&s.mode==='walk'&&glass.tele&&e.deltaY){glass.turn(e.deltaY<0?1:-1);return}if(!picking&&s.mode=='inspect'){s.zoomTarget=clamp(s.zoomTarget+e.deltaY*.00076,s.note ? .15 : .215,1.32);latestDrag=s.time}})
document.addEventListener('keydown',e=>{
 if(loading)return
 if(picking){if(e.code==='Escape')dispatch('cancelSuit');return}
 if(selecting){
   if(e.code==='Escape'){if(room)dispatch('netLeave');else if(modal)dismiss();else dispatch('home')}
   return
 }
 if(finale){if(!e.repeat&&['Enter','Space','Escape'].includes(e.code)&&finale.t>finale.cut+.8){e.preventDefault();endFinale()}return}
 if(!locker.stage.hidden){if(e.code==='Escape'&&!e.repeat)locker.act('back');return}
 if(e.code=='Escape'&&!e.repeat){if(locker.open){locker.act('close');return}if(modal)dismiss();else if(s.mode==='inspect')dispatch(s.note?'whole':'back');else if(s.mode!=='title')openDialog('pause');return}
 if(modal==='armory'&&/^[1-4]$/.test(e.key)){armKey(e);return}
 if(modal||loading)return
 if(s.mode==='title'){if(e.code==='Enter'&&!e.repeat&&document.activeElement===document.body)dispatch('story');return}
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyF'&&isRifle()){trigger.press('F',performance.now());s.look=false;return}
 down[e.code]=true
 if(e.code.startsWith('Digit')&&s.mode==='live'&&+e.key>=1&&+e.key<=4)armKey(e)
 if(game?.combat.battle&&['KeyZ','KeyX','KeyB','KeyH'].includes(e.code))dispatch('order'+['KeyZ','KeyX','KeyB','KeyH'].indexOf(e.code))
 if(s.mode==='walk'&&/^Digit[12]$/.test(e.code)){if(room?.guest)room.action('side'+(+e.key-1));else switchSidearm(game.combat,+e.key-1)}
 let a=({KeyT:'stride',KeyU:'route',KeyR:s.mode==='live'?'sensor':'reloadGun',KeyE:'context',KeyG:'guard',KeyC:'camera',KeyQ:'weapon',KeyV:s.mode==='walk'?'scope':'look',Space:'ascend',KeyN:'night',KeyP:'pause'})[e.code]
 if(a)dispatch(a)
})
document.addEventListener('keyup',e=>{
 if(e.code==='KeyF')trigger.release('F',isRifle())
 delete down[e.code]
})
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();if(!modal&&!finale&&s.mode!='inspect'&&s.mode!='title')openDialog('pause')}})
function sim(dt){
 const c=game.combat
 s.time+=dt;s.elapsed+=dt
 const time=s.elapsed
 if(finale)return
 if(s.mode==='inspect'){
  s.zoom+=(s.zoomTarget-s.zoom)*dt*10
  if(s.frozen)return
  if(!s.note&&lookId==null&&s.time-latestDrag>7&&!(locker.open&&(locker.tab==='arms'||locker.tab==='gun')))s.orbit+=dt*(s.bench.pose==='idle'?.091:.037)
  s.hatch+=((s.open?1:0)-s.hatch)*dt*6
  if(s.inspectPilot)s.bench.time+=dt
  else rigStep(Object.assign(s.bench,{weapon:s.previewGun,role:squad.role}),dt,(p,blocked)=>{
    s.burst=p
    play(blocked?'block':'hurt')
  })
 }else if(s.mode==='board'){
   s.hatch=1-ease((time-2.18)/1.03)
   s.kneel=s.first?0:1-ease((time-2.11)/1.15)
   if(time>3.38)mode('off')
 }else if(s.mode==='boot'){
   if(time>=optics&&time-dt<optics)play('optics')
   if(time>=controls)mode('live')
 }
 else if(s.mode==='unload'){
   s.kneel=ease((time-.48)/1.27);s.hatch=ease((time-.43)/.97)
   if(time>2.42)mode('walk')
 }else if(s.mode==='walk'||s.mode==='live'){
  if(room?.live&&room.waiting()){status('参加者の機体を準備中',.5);return}
  if(s.mode==='live'&&!isRifle())abortAim()
  inputs.shot=trigger.consume()
  c.tick(dt,inputs)
  if(c.battle){
   s.kneel=clamp(s.kneel+(c.foot?dt/1.05:-dt/.6));s.hatch=ease(s.kneel*1.4)
  }
  inputs.shot=false
  if(!c.me.hp&&s.mode==='live')abortAim()
  if(c.battle&&c.foot!==(s.mode==='walk')){
   s.cam=0;s.look=false;s.pilot=c.pilot
   if(!c.foot&&!(c.me.hp&&!(c.me.grace>0)))s.hatch=s.kneel=0
   mode(c.foot?'walk':'live')
   if(c.battle.raid){
    status(c.foot?'扉から中へ　データは2階の中央':c.me.hp?c.me.grace>0?'新しい機体で再出撃':'再搭乗完了':'',2.8)
   }else if(c.battle.hunt&&!c.battle.tale)status(c.foot?'空の機体を壊されると敵に2点':c.me.hp?c.me.grace>0?'代わりの機体で再出撃':'再搭乗完了':'',2.8)
   else status(c.foot?'緑の明かりが建物の入口　機体の近くで再搭乗':c.me.hp?'再搭乗完了':'',2.5)
  }
 }
}
const teamLabels=[]
// Moving things on the glass are shifted as finished pictures instead of being laid out anew.
const glides='translate' in document.documentElement.style
function slide(el,x,y){if(glides){const t=x.toFixed(1)+'px '+y.toFixed(1)+'px';if(el.slid!==t){el.slid=t;el.style.translate=t}}else{el.style.left=x+'px';el.style.top=y+'px'}}
if(glides)document.documentElement.classList.add('glides')
function paintMarker(i,x,y,label,ratio,cls){
 let m=markers[i]
 if(!m){m=document.createElement('div');id('markers').append(m);m.innerHTML='<i></i><span></span><b></b>';markers.push(m)}
 m.hidden=false
 if(m.className!=='marker '+cls)m.className='marker '+cls
 slide(m,x,y)
 if(m.children[1].textContent!==label)m.children[1].textContent=label
 const wide=ratio>0?Math.max(1,Math.round(ratio*100))+'%':'0%';if(m.wide!==wide){m.wide=wide;m.children[2].style.width=wide}
}
function mark(i,pos,label,ratio=0,cls='',actor=null){
 const q=pos.clone().project(game.cam)
 let x=q.x,y=q.y
 if(q.z>1||q.z<0){x=x>0?-1:1;y=.03}
 const px=clamp(.5+x*.5,.06,.94)*innerWidth,py=clamp(.5-y*.5,.18,.61)*innerHeight
 if(!game.combat.battle)return paintMarker(i,px,py,label,ratio,cls)
 const body=actor?contactBounds(actor,q,game.cam,innerWidth,innerHeight):null
 teamLabels.push({body,label,ratio,cls,friendly:!!cls,x:px,y:py})
}
function paintTeamLabels(aim){
 placeLabels(teamLabels,innerWidth,innerHeight,aim)
 let n=0
 for(const {box,cls,body,compact,label,ratio} of teamLabels){
  if(!box)continue
  const style=body?cls+(compact?' contact compact':' contact'):cls
  paintMarker(n++,(box.left+box.right)/2,(box.top+box.bottom)/2,compact?'':label,compact?0:ratio,style)
 }
 return n
}
function ui(){
 let c=game.combat,m=c.me,phase=s.mode,live=phase=='live',foot=phase=='walk',pilot=live&&s.cam===0,manual=pilot&&s.look,scan=s.scope||glass.tele||manual||s.cam===2&&!glass.near||live&&s.cam===3
 if(phase==='inspect'){
   put('testReadout',s.inspectPilot?({walk:'歩行　1.75 m/s',run:'走行　5.6 m/s',fly:'滞空',dash:'加速　24 m/s',idle:''})[s.pilotMode]:s.bench.caption);return
 }
 if(phase==='title')return
 const active=live||foot
 show('optic',!!s.scope);glass.paint(c,foot)
 const ranger=live&&m.role===2,sniper=ranger&&c.weapon===2
 const aiming=active&&c.sight()
 if(s.scope){
   const ready=!m.jam&&m.delay<=0
   put('rangeText',(aiming.distance>=c.gun.reach?'≥ ':'')+Math.round(aiming.distance)+' m　/　'+(m.jam?'冷却中':!ready?'装填 '+m.delay.toFixed(1)+'s':'離して発射'))
   id('optic').classList.toggle('cooling',!ready)
 }
 id('hud').classList.toggle('scoped',!!s.scope)
 show('sensorKey',ranger&&!manual)
 if(ranger){
  put('sensorLabel',m.sensorDelay>0?Math.ceil(m.sensorDelay)+'秒':'感知弾')
  id('sensorKey').disabled=m.sensorDelay>0
 }
 show('triggerLabel',sniper)
 if(sniper)put('triggerLabel',m.jam?'冷却中':m.delay>0?m.delay.toFixed(1)+'s':s.scope?'発射':m.sniping&&m.drawn<.9?'構え中':'長押し')
 id('hud').classList.toggle('external',live&&(s.cam===1||s.cam===2))
 id('hud').classList.toggle('crew',live&&s.cam>=3)
 id('hud').classList.toggle('foot',foot)
 let n=0
 teamLabels.length=0
 const team=active&&!!c.battle
 show('matchHUD',team&&!manual)
 id('hud').classList.toggle('team',team)
 show('mission',active&&!manual&&!team);show('move',active&&!manual);show('actions',active&&!manual)
 show('shieldKey',live&&!manual)
 const shield=id('shieldKey'),percent=Math.ceil(ranger?m.energy:m.shield)+'%',defending=!!(ranger?m.cloaked:m.brace)
 put('shieldPct',ranger?(m.veilDelay>0?m.veilDelay.toFixed(1)+'s':m.cloaked?'迷彩中':'迷彩'):percent)
 const label=ranger?'光学迷彩':'シールド'
 if(shield.getAttribute('aria-label')!==label){
   shield.querySelector('use').setAttribute('href',ranger?'#eye':'#shield')
   shield.setAttribute('aria-label',label)
 }
 if(shield.getAttribute('aria-pressed')!==String(defending)){
   shield.classList.toggle('active',defending)
   shield.setAttribute('aria-pressed',String(defending))
 }
 if(shield.style.getPropertyValue('--charge')!==percent)shield.style.setProperty('--charge',percent)
 show('blockFlash',live&&c.blocked>0);if(c.blocked>0)id('blockFlash').style.opacity=c.blocked*2.65
 show('crosshair',active&&!scan&&!(foot&&glass.on));show('dataStrip',live&&(!pilot||s.scope))
 act('camera').hidden=!active
 for(let name of ['exit','look'])if(act(name).hidden===live)act(name).hidden=!live
 if(team)act('exit').hidden=!live||!m.hp||manual
 act('look').classList.toggle('active',manual)
 act('ascend').classList.toggle('active',c.actor.air)
 const fly=act('ascend').querySelector('small'),altLabel=c.actor.air?'降下':team&&c.actor.sub>.5?'浮上':'飛行'
 if(fly.textContent!==altLabel)fly.textContent=altLabel
 show('fps',s.fps)
 if(s.fps)put('fps',(fps?fps+' FPS':'—')+(game.fine?'　細かさ '+game.fine+'%':'　'+game.backend))
 if(live&&(!pilot||s.scope)){
  const reloading=ranger&&!sniper&&m.rifleCycle>0
  const heat=m.jam?'冷却中':Math.ceil(m.heat)+'%'
  put('dataStrip','HP '+Math.ceil(m.hp)+'   /   '+(m.servicing?'修理中':'BOOST '+Math.ceil(m.energy)+'%')+'\n'+c.gun.jp+'   '+heat+(reloading?'  /  狙撃 '+(Math.ceil(m.rifleCycle*10)/10).toFixed(1)+'s':''))
 }
 if(s.time>until)put('notice','')
 const incomingCount=drawHits(c,game.cam,active)
 id('damage').style.opacity=active&&!incomingCount?c.damage:0
 let context='',hint=''
 if(phase==='off'){context='<svg><use href="#start"/></svg>POWER';hint='右手側の電源をタップ'}
 if(phase==='board'||phase==='boot'){context='スキップ'}
 const extract=live&&team&&c.battle.raid&&!!m.hp&&m.ground&&!m.air&&!m.jet&&!s.scope&&!manual&&
   c.battle.time>=OPEN-3&&doorstep(c.battle,m.p)<30
 id('context').classList.toggle('extract',!!extract)
 if(extract)context='降機'
 show('suit',foot);show('strideKey',foot)
 if(foot){
   const u=c.pilot,distance=m.p.distanceTo(u.p),w=infantry[u.weapon]
   const slow=!!inputs.slow
   put('paceMode',u.jet?'加速':u.air?'飛行':slow?'歩行':'走行')
   put('paceSpeed',(u.speed||0).toFixed(1)+' m/s')
   if(id('strideKey').getAttribute('aria-pressed')!==String(slow))id('strideKey').setAttribute('aria-pressed',String(slow))
   if(team?c.battle.canBoard(c):distance<=14)context='再搭乗'
   else if(team&&c.battle.canRecall(c))context='本部へ再出撃'
   else if(!scan&&m.hp>0&&(!team||u.p.y>=0))mark(n++,m.p.clone().add(v(0,11,0)),c.suit.id+'  '+Math.round(distance)+' m',0,'way')
   put('health',Math.ceil(u.hp));put('fuel',Math.ceil(u.energy))
   id('hpFill').style.setProperty('--value',u.hp+'%')
   id('fuelFill').style.setProperty('--value',u.energy+'%')
   put('gunName',w.title+'  '+w.jp)
   put('ammo',u.reload>0?u.reload.toFixed(1)+'s':u.mag[u.weapon]+' / '+w.size)
   id('suit').classList.toggle('loading',u.reload>0)
 }
 const sightAt=[innerWidth/2,innerHeight/2]
 if(active){
  const u=c.actor
  let aim=null
  if(!scan){
    const point=aiming.point.project(game.cam)
    const x=clamp((1+point.x)*.5,.03,.97),y=clamp((1-point.y)*.5,.04,.96)
    slide(id('crosshair'),sightAt[0]=x*innerWidth,sightAt[1]=y*innerHeight)
    if(team)aim={x:x*innerWidth,y:y*innerHeight}
  }
  if(team){
    teamHUD(c.battle,mark,put,show,scan,game.cam,n)
    n=paintTeamLabels(aim)
  }else if(c.stage===0){
   put('wave',foot?'PILOT   /   03':c.practice?'TRAINING   /   07':'HANGAR  07')
   put('objective',c.practice?'正面から演習場へ':'正面ゲートへ進め')
   if(!scan&&u.p.z>-31)mark(n++,v(0,foot?6.64:17.4,-43),'出撃  '+Math.round(u.p.distanceTo(v(0,0,-43)))+' m',0,'way')
  }else{
   put('wave',c.practice?'TRAINING   /   07':(foot?'PILOT   /   ':'WAVE   ')+'0'+c.stage+'  /  03')
   put('objective',c.practice?'標的撃破  '+c.kills+(foot?'　ドローン '+c.droneKills:'　発射  '+c.rounds):'敵機を撃破  '+c.kills+' / 6')
   if(!scan)for(let e of c.targets){
    if(e.hp<=0)continue
    mark(n++,e.p.clone().add(v(0,e.drone?1.77:21,0)),(e.boss?'ACE  ':'')+(e.drone?'UAV  ':'')+Math.round(e.p.distanceTo(u.p))+' m',e.hp/e.max)
   }
  }
 }
 // Our own hits: at the sight, or where the target stands when a view has none.
 drawMark(c,active,who=>{
  if(!scan||s.scope||glass.tele||!who?.p)return sightAt
  const q=who.p.clone().add(v(0,who.pilot?1:9,0)).project(game.cam)
  return q.z<0||q.z>1||Math.abs(q.x)>.9||Math.abs(q.y)>.8?sightAt:[(1+q.x)*.5*innerWidth,(1-q.y)*.5*innerHeight]
 })
 if(innerHeight>innerWidth&&pilot&&s.elapsed<6&&!manual)hint='横向きで計器が見やすくなるよ'
 for(let j=n;j<markers.length;j++)markers[j].hidden=true
 put('floorGuide',hint)
 show('context',!!context)
 if(actionHint!==context){
   id('context').innerHTML=context;actionHint=context
   id('context').classList.toggle('power',phase==='off')
   id('context').classList.toggle('reboard',foot)
   id('context').classList.toggle('skip',phase==='board'||phase==='boot')
 }
}
const pressed=(...keys)=>keys.some(x=>down[x])?1:0
let lastStill='',stillFrames=0
const beat=new Beat(),pace=new Pace()
// Start a setting with the size that held the last time.
function fresh(){game.resize(s.quality,game.ratio,(...sizes)=>pace.use(s.quality,...sizes))}
function frame(now){
 requestAnimationFrame(frame)
 if(next)advance()
 if(!loading&&!finale&&room?.live&&game?.combat.result&&modal&&modal!==game.combat.result)dismiss(true)
 if(!game||picking||!locker.stage.hidden||modal&&(!room?.live||game.combat.result)||loading||s.mode=='title'||document.hidden){late=null;lastFrame=0;fpsStart=0;frames=0;return}
 if(lastFrame&&now-lastFrame<14.5)return
 // What was drawn ahead since the last beat goes onto the screen first, and the signs over it with it.
 if(game.canLead)game.show()
 if(late!==null){id('fade').style.opacity=late;late=null;const t=performance.now();ui();s.force=false;diary.ui+=performance.now()-t}
 let raw=(now-lastFrame)*.001,dt=lastFrame?Math.min(game.combat.battle ? .32 : .15,beat.step(raw)):.01666
 if(!lastFrame){beat.reset();pace.clear()}
 else if(game.canLead&&s.mode==='live'&&lead.watch(raw,s.quality,pace)){}
 else if(game.still&&s.quality!=='low'&&s.mode!=='inspect'){const q=pace.frame(raw,now);if(q)game.size(q);game.climb(raw)}
 if(lastFrame&&s.mode==='live'&&raw<.4){for(const k in diary)diary[k]*=.996;diary.n++;diary['g'+Math.min(4,Math.max(1,Math.round(raw*60)))]++}
 lastFrame=now
 const hold=s.mode==='inspect'&&s.frozen
 if(hold){
   // Only redraw a suspended model when the camera, viewport or loadout changes.
   const key=[innerWidth,innerHeight,s.orbit,s.elevation,s.zoomTarget,s.previewGun,s.pilotMode].join('/')
   if(key!==lastStill||Math.abs(s.zoomTarget-s.zoom)>=.0001)stillFrames=0
   // The temporal pass needs a number of frames of the held pose before the picture is complete.
   else if(++stillFrames>game.still)return
   if(!game.still)game.resize(s.quality==='auto'?'max':s.quality)
   lastStill=key;fpsStart=now;frames=0
 }else if(lastStill){
   lastStill='';fpsStart=now;frames=0;if(!game.still)game.resize(s.quality)
 }
 if(!fpsStart)fpsStart=now
 if(now-fpsStart>=1000){
  fps=Math.round(frames*1000/(now-fpsStart));frames=0;fpsStart=now
  if(game.still){ // the graphics card is looked after by the pace keeper
  }else if(s.quality==='auto'&&now-lastAdjust>1700){
   let scale=clamp(game.ratio*(fps<50?.81:fps>=58?1.052:1),.46,1.13)
   if(Math.abs(scale-game.ratio)>.018){game.resize('auto',scale);lastAdjust=now}
  }
 }
 next={now,raw,dt}
 // Phones hold the next beat back until the card has finished the last picture. Drawing within the beat,
 // script, orders and card would work one after the other. So the beat only shows what is ready, and
 // the next picture is begun right after it, while the card is still at work.
 if(game.canLead&&lead.on(s.quality)&&s.mode!=='inspect'&&!game.empty){game.ahead(true);next.ahead=true;bell.port2.postMessage(0)}
 else{if(game.canLead)game.ahead(false);advance()}
}
const lead=new Lead(),bell=new MessageChannel();let next=null,late=null
// What the frames of the battle were spent on, the last few seconds counting most (weigh).
const diary={n:0,sim:0,draw:0,ui:0,g1:0,g2:0,g3:0,g4:0}
bell.port1.onmessage=()=>{if(next)advance()}
// The world moves on by one frame and its picture is drawn.
function advance(){
 const {now,raw,dt,ahead}=next;next=null
 if(!game||picking||modal&&(!room?.live||game.combat.result)||loading||s.mode==='title')return
 frames++;const t0=performance.now()
 inputs.x=axis.x+pressed('KeyD')-pressed('KeyA')
 inputs.z=axis.z+pressed('KeyS')-pressed('KeyW')
 // The sight opens when the rifle has come off the back.
 s.scope=trigger.update(isRifle(),now)&&(game?.combat.me.drawn??1)>=.9
 inputs.focus=trigger.owner!==null
 s.boosting=inputs.boost;glass.step(dt,game.combat,s.mode==='walk'&&!modal&&!finale&&!downed&&!game.combat.result&&game.combat.pilot.hp>0)
 if(s.mode==='walk')inputs.focus=glass.want
 const factor=s.scope?.22:s.mode==='walk'?glass.slow():1
 inputs.yaw=(pressed('ArrowLeft')-pressed('ArrowRight'))*factor
 inputs.pitch=(pressed('ArrowUp')-pressed('ArrowDown'))*factor
 inputs.reload=!!s.reloadTap;s.reloadTap=false
 inputs.fire=!isRifle()&&(!!s.tapFire||!!pressed('KeyF')||[...held.values()].includes('fire'))
 inputs.boost=s.tapBoost>s.time||!!pressed('ShiftLeft','ShiftRight')||[...held.values()].includes('boost')
 try{
  // Keep the camera reveal visible even if a slow frame spans the entire sweep.
  const step=['board','boot','unload'].includes(s.mode)&&raw>dt&&raw<2?raw:dt
  debt+=s.mode==='boot'&&s.elapsed+step>=optics?Math.min(step,Math.max(.14,optics-s.elapsed)):step
  while(debt>=1/120-1e-5){sim(1/120);debt-=1/120}
  if(tale&&voices)voices.step(dt,s.mode)
  const t1=performance.now();s.tapFire=false;followFate(dt)
  if(modal){debt=0;return}
  tint();let alpha=game.draw(s,dt);const t2=performance.now();diary.sim+=t1-t0;diary.draw+=t2-t1;if(ahead)late=alpha;else{id('fade').style.opacity=alpha;ui();s.force=false}
  engine((s.mode==='live'||s.mode==='boot'||s.mode==='walk')&&!downed&&!finale,game.combat.actor,!game.combat.foot&&(s.cam===0||s.cam===3))
  listen(game.combat,s.mode==='live'||s.mode==='walk')
  if(s.mode==='inspect'&&!s.inspectPilot)demo(s.bench)
 }catch(e){failure(e)}
}

// Private links can start at the hangar. Keep sound activation on the first tap.
// Inspection links preview a particular helmet without writing the saved loadout.
const featured=suits.findIndex(q=>location.hash==='#head-'+q.id)
if(featured!==-1){
 squad.role=featured;tag()
 enter('inspect',false,true)
}
if(location.hash==='#hangar')enter('inspect')
if(location.hash==='#teams')briefing()
if(location.hash.startsWith('#ship'))explore()
if(location.hash==='#story')story()
if(location.hash==='#city'){squad.field=1;briefing()}
function armKey(e){
 const slot=game.combat.suit.slots[+e.key-1]
 if(slot!==undefined)dispatch('arm'+slot)
}
if(location.hash==='#suits')pick(2)

if(location.hash==='#raid'){squad.rule='raid';briefing()}
if(location.hash==='#hunt'){squad.rule='hunt';briefing()}
if(location.hash==='#pilot')enter('inspect').then(()=>{if(s.mode==='inspect'){review(true);demoPilot('walk')}})
