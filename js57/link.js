// Direct local connections only. No account list, signalling service or third-party
// relay. Invitations are single-use offers. Only the host simulates hits and points.
import {tidy} from './locker.js'
import {v,clamp} from './parts.js'
import {shortAngle} from './combat.js'
import {stepDrive} from './kinetics.js'
import {told,hear} from './incoming.js'
import {settings} from './battle.js'
import {suitLift,switchSidearm} from './foot.js'
import {fields} from './fields.js'
import {ruleName} from './hunt.js'
import {shutters,census} from './raid.js'
import {roleOf,suits,allowed} from './roles.js'
const id=n=>document.getElementById(n)
const btn=(a,t)=>'<button class="thin" data-do="net'+a+'">'+t+'</button>'
const pos=p=>[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)]
const value=(n,a=-1,b=1)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,a,b):0
const empty={x:0,z:0,yaw:0,pitch:0,boost:false,fire:false}
function ice(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
  let end=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}
  let check=()=>{if(pc.iceGatheringState==='complete')end()}
  let timer=setTimeout(end,5000)
  pc.addEventListener('icegatheringstatechange',check)
 })
}
function pack(pc){return 'IS7.'+btoa(JSON.stringify({type:pc.localDescription.type,sdp:pc.localDescription.sdp}))}
function parse(data,type){
 const raw=data.replace(/\s/g,'')
 if(!raw.startsWith('IS7.')||raw.length>26000)throw Error('code')
 const v=JSON.parse(atob(raw.slice(4)))
 if(v.type!==type||typeof v.sdp!=='string'||!v.sdp.includes('m=application')||/m=(audio|video)/.test(v.sdp))throw Error('code')
 return {type,sdp:v.sdp}
}
export function pairing(config,callback,notice,stopped){
 let room=new Link(config,callback,notice,stopped)
 room.show()
 return room
}
const parts=['yaw','pitch','hp','shield','guard','ready','pace','cycle','slash','recoil','heat','energy','dead','grace','wait','holding','weapon','forward','strafe']
parts.push('cargo','role','delay','sensorDelay','veilDelay','rifleCycle','fired','form','toss')
const flags=['ground','air','jet','jam','brace','link','servicing','cloaked','leftShot']
const stats=['ko','assist','caps','down','link','damage']
const suit=['yaw','pitch','hp','energy','weapon','reload','recoil','cycle','pace','forward','strafe','flash','speed','strideSpeed','moveF','moveX','lean','turn','flight','climb','thrust','landing','touchdown','brake','aiming']
function serialize(c){
 let m=c.me,u=c.pilot
 const pilot=c.foot?[pos(u.p),pos(u.vel),suit.map(k=>+(u[k]||0).toFixed(3)),
  +u.ground+2*!!u.air+4*!!u.jet+8*!!c.path,u.mag]:null
 return [pos(m.p),pos(m.vel),parts.map(k=>+(m[k]||0).toFixed(3)),
  flags.reduce((x,k,i)=>x+(m[k]?1<<i:0),0),stats.map(k=>Math.round(m.stats[k])),
  !m.hp&&c.slain?(c.slain.by+2)*4+2*c.slain.foot+c.slain.hull:0,c.damage,c.blocked,c.hit,c.tracer,pilot,told(c)]
}
export class Link{
 constructor(config,callback,notice,stopped,now=()=>performance.now()){
  this.now=now
  this.config={...config};this.begin=callback;this.notice=notice;this.stopped=stopped
  this.panel=id('pairing');this.slot=0;this.peers=new Map();this.guest=false
  this.status='menu';this.acc=0;this.buffer=null;this.current=null;this.live=false
  this.ready=false;this.closed=false
 }
 has(i){return this.peers.has(i)}
 show(state='menu'){
  if(this.closed||this.live)return
  this.status=state
  const p=this.panel,c=this.config
  const input='<textarea aria-label="受け取ったコード" spellcheck="false" placeholder="受け取ったコードを貼り付け" id="pairInput"></textarea>'
  const output='<textarea readonly aria-label="送信用コード" id="pairOut"></textarea>'+btn('Copy','コードをコピー')
  const lead='<p>同じWi-Fiで、このゲームを開ける端末同士を接続。参加者とだけコードを交換してね。接続できない回線ではAI戦で遊べるよ。</p>'
  let h='<small>LOCAL LINK</small><h2>通信対戦</h2>'
  if(state==='menu')h+=lead+btn('Host','部屋をつくる')+btn('Guest','招待で参加')
  if(state==='room'){
   const total=c.a+c.b,full=this.peers.size===total-1
   h+='<p>'+ruleName[c.rule]+'　'+fields[c.field].name+'　'+c.a+' 対 '+c.b+'<br>接続中 '+(this.peers.size+1)+'人 ／ '+total+'枠　残りはAI</p>'
   for(const side of [0,1]){
    const start=side?c.a:0,count=side?c.b:c.a
    let text='',free=false
    for(let j=start;j<start+count;j++){
     const used=this.peers.has(j)
     if(j&&!used)free=true
     text+=(j===0?'自分':used?'参加':'AI')+'　'
    }
    h+='<b style="color:'+(side?'#ff9b83':'#7df4e3')+'">'+(side?'敵軍　':'味方　')+text+'</b>'
    h+=free?btn('Invite'+side,(side?'敵軍':'味方')+'に招待'):'<br>'
    h+='<br>'
   }
   if(this.peers.size)h+='<button class="primary" data-do="netLaunch">通信対戦を開始</button>'
   if(!full)h+='<p>1人ずつ招待しよう。接続が完了すると参加人数が増えるよ。</p>'
  }
  if(state==='offer')h+='<p>① 招待コードを相手に渡す</p>'+output+'<p>② 相手の返信コードを入力</p>'+input+btn('Accept','接続する')+btn('Cancel','招待をやめる')
  if(state==='guest')h+='<p>ホストから受け取った招待コードを入力</p>'+input+btn('Answer','返信コードを作る')
  if(state==='answer')h+='<p>この返信コードをホストに渡してね。ホストが接続すると自動で待機室に移るよ。</p>'+output+btn('Cancel','やり直す')
  if(state==='joined')h+='<p>'+ruleName[c.rule]+'　'+fields[c.field].name+'　'+c.a+' 対 '+c.b+'</p><p>参加完了　'+(this.slot>=c.a?'レッド':'ブルー')+'部隊<br>ホストの出撃を待っています。</p>'
  if(state==='busy')h+='<p>接続を準備中…</p>'+btn('Cancel','キャンセル')
  if(state==='wait')h+='<p>相手の端末と接続中…</p>'+btn('Cancel','キャンセル')
  p.innerHTML='<div class="dialog"><div class="netInner">'+h+'<div id="pairMessage" role="status"></div>'+btn('Leave','退出して編成に戻る')+'</div></div>'
  p.hidden=false
  if(id('pairOut'))id('pairOut').value=pack(this.pending.pc)
 }
 cancel(){
  if(this.pending){const p=this.pending;this.pending=null;clearTimeout(p.timeout);p.pc.close()}
 }
 close(){
  this.closed=true;this.cancel()
  for(const p of this.peers.values())p.pc.close()
  this.peers.clear();this.panel.hidden=true
 }
 create(slot){
  this.cancel()
  const pc=new RTCPeerConnection({iceServers:[]})
  const p=this.pending={pc,slot,controls:{...empty}}
  const bind=ch=>{
   p.channel=ch
   ch.onopen=()=>{
    if(this.closed||p!==this.pending)return pc.close()
    clearTimeout(p.timeout);this.pending=null;this.peers.set(slot,p)
    if(!this.guest){this.send(p,{k:'seat',config:this.config,slot});this.show('room')}
   }
   ch.onmessage=({data})=>{
    if(this.closed||!this.peers.has(slot)||typeof data!=='string'||data.length>64000)return
    try{this.onPacket(p,JSON.parse(data))}catch{}
   }
   ch.onclose=()=>{
    if(this.closed||!this.peers.has(slot))return
    this.peers.delete(slot)
    if(this.guest){
      const ended=this.current?.local.result
      this.close()
      if(!ended)this.stopped()
    }else if(this.live){
      let ai=this.current?.controllers[slot]
      if(ai)this.replacePilot(ai)
      this.notice('通信が切れた機体をAIに交代')
    }else if(!this.pending)this.show('room')
   }
  }
  if(this.guest)pc.ondatachannel=e=>bind(e.channel)
  else bind(pc.createDataChannel('IS7',{ordered:true}))
  p.timeout=setTimeout(()=>{
    if(this.pending!==p||this.closed)return
    this.cancel();this.show(this.guest?'guest':'room');this.warn('接続できなかったよ。同じWi-Fiか確認してね。')
  },120000)
  return p
 }
 warn(text){
  const el=id('pairMessage')
  if(el){
   el.textContent=text
   if(!this.peers.size&&!text.includes('コピー'))el.insertAdjacentHTML('beforeend',btn('Offline','この編成でAI戦を始める'))
  }
 }
 async click(action){
  try{
   if(action==='Copy'){
    const out=id('pairOut')
    out.select();out.setSelectionRange(0,out.value.length)
    try{await navigator.clipboard.writeText(out.value);this.warn('コピーしたよ')}catch{this.warn('選択したコードを長押ししてコピーしてね')}
    return
   }
   if(action==='Host'){this.guest=false;return this.show('room')}
   if(action==='Guest'){this.guest=true;return this.show('guest')}
   if(action==='Cancel'){this.cancel();return this.show(this.guest?'guest':'room')}
   if(action==='Accept'){
    const answer=parse(id('pairInput').value,'answer')
    const pending=this.pending
    await pending.pc.setRemoteDescription(answer)
    if(this.pending===pending)this.show('wait')
    return
   }
   if(action==='Launch'&&this.peers.size){
    this.cancel();this.live=true;this.panel.hidden=true
    for(let p of this.peers.values())this.send(p,{k:'begin'})
    return this.begin(this)
   }
   if(!/^Invite[01]$/.test(action)&&action!=='Answer')return
   if(!globalThis.RTCPeerConnection){this.warn('この端末では直接通信が利用できないよ');return}
   const offer=this.guest?parse(id('pairInput').value,'offer'):null
   this.show('busy')
   let slot=action==='Invite1'?this.config.a:this.guest?0:1
   while(this.has(slot))slot++
   const p=this.create(slot),pc=p.pc
   if(offer)await pc.setRemoteDescription(offer)
   await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
   await ice(pc)
   if(this.pending!==p)return
   if(!pc.localDescription.sdp.includes('a=candidate:'))throw Error('no ice')
   this.show(offer?'answer':'offer')
  }catch(e){
   if(this.closed)return
   if(this.status==='busy'){this.cancel();this.show(this.guest?'guest':'room')}
   this.warn(e.message==='no ice'?'この回線では直接接続の候補を取得できなかったよ':'接続できなかったよ。新しいコードを確認してね。')
  }
 }
 send(p,d){
  const ch=p?.channel
  if(ch?.readyState!=='open'||d.k==='frame'&&d.winner<0&&ch.bufferedAmount>=18000)return
  try{ch.send(JSON.stringify(d))}catch{ch.close()}
 }
 onPacket(p,d){
  if(!d||typeof d!=='object')return
  if(this.guest){
   if(d.k==='seat'&&!this.live){
    this.config=settings({...d.config,role:this.config.role});this.slot=d.slot
    if(!Number.isInteger(d.slot)||d.slot<1||d.slot>=this.config.a+this.config.b)return this.close()
    this.show('joined')
   }
   if(d.k==='begin'&&!this.live&&this.slot){
    this.live=true;this.panel.hidden=true;this.begin(this)
   }
   if(d.k==='wear'&&Array.isArray(d.list)){this.worn=d.list.slice(0,16);this.array()}
   if(d.k==='frame'&&this.current){
    const n=this.current.all.length
    if(!Array.isArray(d.units)||d.units.length!==n||!Array.isArray(d.zones)||d.zones.length!==this.current.zones.length||
       !Array.isArray(d.score)||d.score.length!==2||!d.score.every(Number.isFinite)||!Number.isFinite(d.t)||
       ![-1,0,1].includes(d.winner)||!d.units.every(a=>Array.isArray(a)&&Array.isArray(a[4])&&a[4].length===stats.length&&a[4].every(Number.isFinite)))return
    this.buffer=d
    if(d.winner>=0)this.receive(this.current,0,empty)
   }
   return
  }
  if(d.k==='ready'){
   if(this.ready||p.ready)return
   p.role=roleOf(d.role);p.wear=tidy(d.wear)
   this.current?.controllers[p.slot]?.fit(p.role)
   p.ready=true;return
  }
  if(!this.current||this.current.local.result)return
  const c=this.current.controllers[p.slot],m=c?.me
  if(!m||c.bot)return
  if(d.k==='order'){this.current.command(d.i,p.slot);return}
  if(!c.actor.hp)return
  if(d.k==='drive'){
   p.controls={x:value(d.x),z:value(d.z),pitch:0,yaw:0,fire:!!d.fire,boost:!!d.boost,slow:!!d.slow,focus:!!d.focus}
   p.last=this.now()
   if(!c.path&&!!d.foot===c.foot){
    c.actor.yaw=value(d.yaw,-Math.PI,Math.PI);c.actor.pitch=value(d.pitch,-1.13,1.17)
    if(d.shot&&!c.foot&&c.weapon===2)p.shot={yaw:m.yaw,pitch:m.pitch,time:this.now()}
   }
  }
  if(d.k==='action'){
   if(d.a==='exit'&&!c.foot||d.a==='board'&&c.foot){this.current.transfer(c);return}
   if(c.foot){
    if(d.a==='route')this.current.guide(c)
    if(d.a==='cancelRoute')c.path=null
    if(d.a==='ascend')suitLift(c)
    if(d.a==='weapon')switchSidearm(c)
    if(d.a==='side0'||d.a==='side1')switchSidearm(c,+d.a[4])
    if(d.a==='reloadGun')p.reload=true
    return
   }
   if(d.a==='ascend')c.flight()
   if(d.a==='guard')c.guard()
   if(d.a==='sensor')c.sensor()
   if(/^arm[0-3]$/.test(d.a))c.setGun(+d.a[3])
  }
 }
 start(b){
  this.current=b
  if(this.guest)this.send(this.peers.get(0),{k:'ready',role:b.local.me.role,wear:this.wear})
  this.array()
  this.startedAt=this.now()
 }
 array(){
  if(!this.current||!this.worn)return
  this.current.controllers.forEach((c,i)=>{if(i!==this.slot&&this.worn[i])c.me.wear=tidy(this.worn[i])})
  // Paint nobody has seen yet is prepared now, not in the middle of the fight.
  if(this.worn.some((w,i)=>i!==this.slot&&w))this.current.fresh=true
 }
 waiting(){
  if(this.ready)return false
  if(this.guest)return !this.buffer
  if([...this.peers.values()].every(p=>p.ready)||this.now()-this.startedAt>45000){
   for(let p of this.peers.values())if(!p.ready){
    this.replacePilot(this.current.controllers[p.slot]);p.pc.close()
   }
   this.ready=true
   // Who wears what: told once to everybody, and only for the eye.
   const list=[];list[0]=this.wear;for(const [slot,p] of this.peers)list[slot]=p.wear
   this.worn=list;for(const p of this.peers.values())this.send(p,{k:'wear',list});this.array()
  }
  return !this.ready
 }
 action(a){if(this.guest)this.send(this.peers.get(0),{k:'action',a})}
 sendCommand(i){this.send(this.peers.get(0),{k:'order',i})}
 replacePilot(c){
  c.bot=true;c.fireTarget=null;c.path=null
  if(c.foot&&!c.battle.raid&&!c.battle.hunt){c.foot=false;c.battle.refreshTargets()}
  if(c.foot)c.me.onFootSince=c.battle.time
  c.me.nextThink=0;c.me.air=false;c.me.brace=false
 }
 control(c){
  const p=this.peers.get(c.squad)
  const input=p&&this.now()-p.last<470?p.controls:empty
  if(p?.shot){
   const q=p.shot;p.shot=null
   if(!c.foot&&c.weapon===2&&this.now()-q.time<470){
    c.me.yaw=q.yaw;c.me.pitch=q.pitch
    return {...input,shot:true}
   }
  }
  if(p?.reload){p.reload=false;return {...input,reload:true}}
  return input
 }
 publish(b,dt){
  this.acc+=dt
  if(this.acc<.05&&b.winner<0)return
  this.acc=0
  const data={k:'frame',t:b.time,score:b.score,extra:b.extra,order:b.order,winner:b.winner,
    zones:b.zones.map(({owner,meter,contested,loader,resetAt,alarm,guns})=>({owner,meter,contested,loader,resetAt,...(guns?{alarm,arms:guns.map(g=>[g.hp,+g.yaw.toFixed(2),+g.pitch.toFixed(2),+g.lock.toFixed(2),g.mark??-1])}:{})})),sweep:b.sweep,relays:b.relays.map(q=>q.ready),units:b.controllers.map(serialize),
    shots:b.missiles.slice(0,64).map(q=>[q.type,pos(q.p),pos(q.vel),q.hostile,(q.n||0)*16+(q.look||0)]),events:b.events.splice(0)}
  for(let p of this.peers.values()){
   const hits=b.controllers[p.slot]?.hits||[]
   this.send(p,{...data,incoming:hits.filter(([,t])=>b.time-t<1.15)})
  }
 }
 receive(b,dt,input){
  const data=this.buffer,c=b.local,m=c.me
  if(data){
   this.buffer=null
   b.time=data.t;b.score=data.score;b.order=data.order;b.extra=data.extra;b.winner=data.winner
   for(const [i,z] of b.zones.entries()){
    const {arms,...rest}=data.zones[i]||{};Object.assign(z,rest)
    if(z.guns&&Array.isArray(arms))z.guns.forEach((g,n)=>{const a=arms[n];if(Array.isArray(a))[g.hp,g.yaw,g.pitch,g.lock,g.mark]=a})
   }
   if(b.raid)shutters(b)
   if(Array.isArray(data.sweep))b.sweep=data.sweep
   if(Array.isArray(data.relays))b.relays.forEach((q,i)=>q.ready=data.relays[i]||0)
   for(let i=0;i<b.all.length;i++){
    const u=b.all[i],state=b.controllers[i],a=data.units[i]
    const returning=!u.hp&&a[2][2]>0
    if(!u.hp||!a[2][2]||u.p.distanceToSquared(v(...a[0]))>15**2)u.p.fromArray(a[0])
    u.goalPos=v(...a[0]);u.vel.fromArray(a[1])
    for(let [j,k] of parts.entries())if(u!==m||j>1||returning||state.foot||!this.ready)u[k]=a[2][j]
    for(let [j,k] of flags.entries())u[k]=!!(a[3]&(1<<j))
    for(let [j,k] of stats.entries())u.stats[k]=a[4][j]
    u.role=roleOf(u.role);u.max=suits[u.role].hp
    if(!allowed(u.role,u.weapon))u.weapon=suits[u.role].slots[0]
    state.t=b.time;state.weapon=u.weapon
    const prevFoot=state.foot,previousPath=state.path,p=state.pilot,f=a[10]
    state.foot=!!f;state.path=f&&!!(f[3]&8)
    if(f){
     p.goalPos=v(...f[0]);p.vel.fromArray(f[1])
     if(!prevFoot||p.p.distanceToSquared(p.goalPos)>36)p.p.copy(p.goalPos)
     for(const [j,k] of suit.entries())if(state!==c||!prevFoot||j>1||previousPath||state.path)p[k]=f[2][j]
     p.ground=!!(f[3]&1);p.air=!!(f[3]&2);p.jet=!!(f[3]&4);p.mag=f[4]
    }
    if(c===state){
     c.hits=data.incoming||[]
     if(a[6]>c.damage+.03)c.emit('hurt')
     if(a[9]>c.tracer){if(c.foot)c.emit(p.weapon?'launch':'burst');else{c.emit('fire',u.weapon);c.muzzleFlash=.1;if(u.weapon===2)u.hold=2.6}}
     if(a[8]>c.hit+.02)c.emit('impact')
     hear(c,a[11])
    }
    if(a[5]>0)state.slain={by:(a[5]>>2)-2,foot:!!(a[5]&2),hull:!!(a[5]&1)}
    state.damage=a[6];state.blocked=a[7];state.hit=a[8];state.tracer=a[9]
   }
   b.missiles=data.shots.map(([type,x,y,red,tag])=>({type,p:v(...x),vel:v(...y),hostile:red!==!!b.side,...(tag>=16?{n:tag>>4,look:tag&15}:{})}))
   for(let [event,x,y] of data.events)if(['beam','swing','explode','struck','cleave','slam','splash','trace'].includes(event))c.emit(event,v(...x),Array.isArray(y)?v(...y):y)
   b.refreshTargets();if(b.raid)census(b);b.refresh(true);this.ready=true
   if(b.winner>=0)c.result=b.side===b.winner?'win':'lost'
  }
  if(!this.ready||c.result)return
  c.shoulder(dt,c.foot?{}:input)
  c.muzzleFlash=Math.max(0,c.muzzleFlash-dt)
  // Rounds go on flying between two messages.
  for(const q of b.missiles)q.p.addScaledVector(q.vel,dt)
  for(let u of b.all){
   if(u.goalPos){u.p.lerp(u.goalPos,1-Math.exp(-dt*27));u.goalPos.addScaledVector(u.vel,dt)}
   if(u.toss>0)u.toss+=dt
   stepDrive(u,dt)
  }
  for(const state of b.controllers)if(state.foot){
   const u=state.pilot
   u.p.lerp(u.goalPos,1-Math.exp(-dt*33));u.goalPos.addScaledVector(u.vel,dt)
  }
  const a=c.actor
  if(!c.path){a.yaw+=input.yaw*dt*(c.foot?2.21:1.71);a.pitch=clamp(a.pitch+input.pitch*dt,-1.13,1.17)}
  this.acc+=dt
  if(this.acc>.037||input.shot||this.focus!==input.focus||this.fire!==input.fire||this.boost!==input.boost){
   this.focus=input.focus
   this.fire=input.fire;this.boost=input.boost;this.acc=0
   this.send(this.peers.get(0),{k:'drive',x:input.x,z:input.z,foot:c.foot,yaw:shortAngle(a.yaw),pitch:a.pitch,fire:input.fire,boost:input.boost,slow:!!input.slow,focus:!!input.focus,shot:!!input.shot})
  }
 }
}
