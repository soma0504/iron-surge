// The story aboard: carries out the steps of a chapter (script.js) in the carrier the player walks through
// (tour.js, stroll.js). It says where to go next, lets people talk with a camera on whoever speaks, and writes
// down how far the player has come after every step.
import {T} from './parts.js'
import {ROOMS,DECKS,DOORS} from './ship.js'
import {PLACES} from './tales.js'
import {ERRANDS} from './script.js'
import {curtain,rollCall} from './curtain.js'
import {face} from './faces.js'
import {saveSheet} from './records.js'
import {lasted} from './saga.js'
import {aboard} from './sound.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
// ---- the way through the ship -----------------------------------------------------------------------
// Rooms are joined by doors, the lift joins the decks, and the stairs in the hangar lead up to its gallery.
const UP='hangar+',nodeOf=(zone,y)=>zone==='hangar'&&y>5?UP:zone,ways=new Map(),STAIR={foot:[16.4,0,17.2],top:[17,ROOMS.lobbyB.y,19.5]}
{
 const join=(a,b,p,cost,kind)=>{for(const [m,n,q] of [[a,b,p[0]],[b,a,p[1]]]){if(!ways.has(m))ways.set(m,[]);ways.get(m).push({to:n,p:q,cost,kind})}}
 for(const d of DOORS){if(!d.a||!d.b||d.kind==='lock')continue;const m=(d.from+d.to)/2,p=d.ax==='z'?[d.at,d.y,m]:[m,d.y,d.at];join(nodeOf(d.a,d.y),nodeOf(d.b,d.y),[p,p],2,d.kind)}
 const L=['C','B','A','T'].map(k=>'lift'+k);for(let i=0;i<4;i++)for(let k=i+1;k<4;k++)join(L[i],L[k],[null,null],9,'ride')
 join('hangar',UP,[STAIR.foot,STAIR.top],34,'steps')
}
export function route(from,start,to){
 if(from===to)return []
 const best=new Map([[from,{c:0,p:start}]]),done=new Set();for(;;){
  let n=null,c=1e9;for(const [k,q] of best)if(!done.has(k)&&q.c<c){c=q.c;n=k}if(n===null)return null;if(n===to)break;done.add(n);const at=best.get(n)
  for(const e of ways.get(n)||[]){const q=e.p||at.p,d=c+e.cost+Math.hypot(q[0]-at.p[0],q[2]-at.p[2]),old=best.get(e.to);if(!old||d<old.c)best.set(e.to,{c:d,p:e.kind==='ride'?at.p:q,via:n,e})}
 }
 const out=[];for(let n=to;n!==from;n=best.get(n).via)out.unshift({...best.get(n).e,from:best.get(n).via});return out
}
// ---- the scenes themselves ---------------------------------------------------------------------------
export function scenes(ui,tale,{store,settings}){
 const {root}=ui,$=q=>root.querySelector(q),box=$('.say'),quest=$('.quest'),way=$('.way'),picks=$('.picks'),pass=$('.pass')
 let goal=null,talk=null,busy=false,aim=null,shown='',taught=0
 const save=tale.save,flags=save.flags,say=t=>tale.say(t),W=()=>ui.W
 const place=()=>{const S=W().S,p=S.sit?S.sit.back:[S.p.x,S.p.y,S.p.z];return {zone:S.zone,p:p.map(x=>+x.toFixed(2)),yaw:+S.yaw.toFixed(2)}}
 // ---- talk
 const names=lines=>{const out=new Set(),walk=l=>{for(const q of l){if(q.ask)for(const t of q.then||[])walk(t);else if(Array.isArray(q)&&q[0]&&q[0]!=='*'&&!q[2]?.pa&&!q[2]?.radio)out.add(q[0]);else if(q[2]?.see)out.add(q[2].see)}};walk(lines);return out}
 function converse(lines,then){
  const group=[...names(lines)].map(n=>W().person(n)).filter(p=>p&&W().near(p)),first=group[0]
  if(W().S.sit){W().S.p.set(...W().S.sit.back);W().S.sit=null}
  if(first)W().face(first)
  talk={queue:[...lines],group,then,n:0,who:undefined,run:0,text:'',shown:0,wait:false};root.classList.add('talking');ui.still();next()
 }
 function shoot(who,mine,o={}){
  const same=talk.who===(who||'me');talk.run=same?talk.run+1:0;talk.n++
  const turn=same&&talk.run%2===0;talk.who=who||'me'
  W().shoot({who,mine,group:talk.group,hands:talk.n%2===1,close:!same||turn?talk.n%3===2:undefined,flip:turn?talk.run%4===2:talk.n%4>1,fresh:turn,span:o.span,far:o.far})
 }
 function next(){
  if(!talk)return
  const q=talk.queue.shift();if(!q){quit();return}
  if(q.ask){offer(q);return}
  if(q.alarm!==undefined){W().S.alarm=!!q.alarm;if(q.alarm)ui.sound('alarm');next();return}
  const [who,text,o={}]=q,near=who&&who!=='*'&&!o.pa&&!o.radio?talk.group.find(p=>p.own.name===who&&!p.at.off):null,words=say(text),span=words.length*.055+.4
  if(o.hide){const p=W().person(o.hide);if(p){W().cast({[o.hide]:null});talk.group=talk.group.filter(x=>x!==p)}talk.who=undefined}
  if(o.stripe){W().stripe();talk.who='line';W().shoot({site:1,who:null,group:talk.group,fresh:true})}
  const eyed=o.see&&talk.group.find(p=>p.own.name===o.see);if(near||eyed)shoot(near||eyed,false,{span:eyed?0:span});else if(!o.stripe&&(who==='*'||talk.who===undefined||o.hide))shoot(null,who==='*',{span,far:who!=='*'})
  const far=!!who&&who!=='*'&&!near,job=near?.own.job||'';box.hidden=false;box.className='say epic'+(who?'':' told')+(far?' far':'')+(o.noise?' noise':'')
  box.querySelector('b').innerHTML=who==='*'?esc(save.name):who?esc(near?.own.show||who)+(o.pa||o.radio?`<i>${o.pa?'艦内放送':'通信'}</i>`:job&&near?.own.show!==job?`<i>${esc(job)}</i>`:''):''
  const img=box.querySelector('.face');img.hidden=!far;if(far)face(img,who)
  talk.text=words;talk.shown=0;talk.wait=false;type(0);aboard('tap');if(o.noise)ui.sound('noise')
 }
 function type(dt){
  if(!talk||talk.wait)return
  talk.shown=dt===true?talk.text.length:Math.min(talk.text.length,talk.shown+dt*34);const n=Math.floor(talk.shown),p=box.querySelector('p');if(p.at!==n||dt===0){p.at=n;p.innerHTML=esc(talk.text.slice(0,n))+'<s>'+esc(talk.text.slice(n))+'</s>'}
  if(n>=talk.text.length)talk.wait=true
  box.querySelector('small').style.opacity=talk.wait?1:0
 }
 function offer(q){box.hidden=true;talk.ask=q;picks.innerHTML=q.ask.map((t,i)=>`<button data-a="choose" data-i="${i}">${esc(say(t))}</button>`).join('');picks.hidden=false;pass.hidden=true;shoot(null,false,{span:0});W().S.talk.mine=true}
 function picked(i){const q=talk?.ask;if(!q)return;talk.ask=null;picks.hidden=true;picks.innerHTML='';pass.hidden=false;if(q.key)flags[q.key]=i+1;aboard('tap');talk.queue.unshift(...(q.ask[i].startsWith('（')?[]:[['*',q.ask[i]]]),...(q.then?.[i]||[]));next()}
 function quit(){const f=talk.then;talk=null;box.hidden=true;box.className='say';picks.hidden=true;root.classList.remove('talking');W().shoot(null);ui.still();f?.()}
 // ---- steps
 async function run(){
  if(busy)return;busy=true
  try{
   for(;;){
    const q=tale.step
    if(!q||q.sortie){await ui.dim();ui.finish(q?'sortie':'end');return}
    if(q.goal){await ui.lift();pursue(q);return}
    if(q.cast||q.at||q.alarm!==undefined||q.dark!==undefined){await ui.dim();setup(q)}
    else if(q.talk){await ui.lift();await new Promise(r=>converse(q.talk,r))}
    else if(q.fly){await ui.dim();W().begin(true);ui.caption(q.fly);root.classList.add('flying');await ui.lift();await ui.watch(5.0);await ui.dim();root.classList.remove('flying');ui.caption('');const z=lastPlace();W().land(z?.[0]);if(z)W().put(z[1],z[2],z[0])}
    else if(q.night||q.crawl){await ui.dim();await curtain(q.night||q.crawl).done}
    else if(q.credits){await ui.dim();ui.sound('end');W().begin(true,'roll');root.classList.add('flying');await ui.lift();await rollCall(say);await ui.dim();root.classList.remove('flying')}
    if(ui.over)return
    tale.advance(place())
   }
  }finally{busy=false}
 }
 function setup(q){if(q.cast)W().cast(q.cast);if(q.at)W().put(q.at[1],q.at[2],q.at[0]);if(q.alarm!==undefined)W().S.alarm=!!q.alarm;if(q.dark!==undefined)W().dusk(q.dark)}
 // Where the chapter last put the player, before the step that is on.
 function lastPlace(){const l=tale.chapter.steps;for(let i=save.step;i>=0;i--)if(l[i]?.at)return l[i].at;return null}
 function pursue(q){
  goal=q;const talked=q.who&&W().person(q.who);aim=q.spot?{zone:q.spot.zone,p:q.spot.p,y:1.15}:talked?{zone:talked.at.zone,who:talked}:q.suit?{zone:'hangar',suit:true}:null
  quest.hidden=false;quest.querySelector('b').textContent=q.goal;quest.classList.remove('new');void quest.offsetWidth;quest.classList.add('new');aboard('call')
  if(!taught){taught=1;if(save.ch===0)ui.hint('ひし形の印が行き先。遠いときは「艦内図」から直接行ける')}
 }
 function reached(q,lines){
  goal=null;aim=null;quest.hidden=true;way.hidden=true
  const go=()=>{tale.advance(place());run()};if(lines?.length)converse(lines,go);else go()
 }
 // ---- errands
 const errand=n=>ERRANDS.find(q=>q.who===n&&save.ch+1>=q.from&&(save.items[q.id]||0)<3)
 // Whoever is due, or somebody who stands by them and takes part in what is to be said.
 function wanted(p){if(!goal?.who)return false;if(goal.who===p.own.name)return true;const q=W().person(goal.who);return !!q&&q.at.zone===p.at.zone&&names(goal.talk||[]).has(p.own.name)&&Math.hypot(q.root.position.x-p.root.position.x,q.root.position.z-p.root.position.z)<5}
 function chat(p){
  const n=p.own.name;if(wanted(p)){reached(goal,goal.talk);return}
  const l0=tale.chapter.steps.findIndex(q=>q.sortie),c=save.step>l0&&tale.chapter.after?.[n]||tale.chapter.chat[n]||p.at.lines||p.own.lines||[],lines=(goal&&W().S.alarm?['いまは急いで！']:c).map(t=>[n,t]),e=!W().S.alarm&&errand(n);let then=null
  if(e){const k=save.items[e.id]||0;if(k===0){lines.splice(0,9,...e.ask.map(t=>[n,t]));then=()=>{save.items[e.id]=1;tale.keep(place());ui.hint('頼まれごと　'+e.name+'（'+e.hint+'）')}}
   else if(k===2){lines.splice(0,9,...e.thanks.map(t=>[n,t]));then=()=>{save.items[e.id]=3;store.earn(e.pay);tale.keep(place());ui.hint('補給ポイント +'+e.pay)}}}
  if(lines.length)converse(lines,then)
 }
 function spots(){
  const out=[];if(goal?.spot)out.push({...goal.spot,kind:'story',goal:true})
  for(const e of ERRANDS)if(save.items[e.id]===1)out.push({...e.spot,kind:'story',errand:e})
  return out
 }
 function use(q){
  if(q.goal){reached(goal,goal.talk);return}
  if(q.errand){const e=q.errand;converse([['',e.got]],()=>{save.items[e.id]=2;tale.keep(place());ui.hint(e.who+'に届けよう')})}
 }
 // The machine is chosen at its hatch. When a sortie is due that is also the way out.
 function pick(role){save.role=role;if(!goal?.suit){tale.keep(place());return false}goal=null;quest.hidden=way.hidden=true;tale.advance(place());ui.dim().then(()=>ui.finish('sortie'));return true}
 // ---- the sign that leads the way
 const P=new T.Vector3()
 function lead(){
  if(!goal||!aim||talk){if(!way.hidden)way.hidden=true;return}
  const S=W().S,here=nodeOf(S.zone,S.p.y);let zone=aim.zone,p,label='',end=true
  if(aim.suit){const l=ui.spots.filter(q=>q.kind==='suit').map(q=>q.p),q=l[save.role]||l[0];zone=UP;p=[q[0],q[1]+1.5,q[2]];label='機体'}
  else if(aim.who){const r=aim.who.root.position;p=[r.x,aim.who.at.p[1]+(aim.who.at.sit?1.75:2.12),r.z];label=aim.who.own.name}
  else{p=[aim.p[0],aim.p[1]+aim.y,aim.p[2]];label=goal.spot.label}
  const l=route(here,[S.p.x,S.p.y,S.p.z],nodeOf(zone,p[1]))
  if(l?.length){
   end=false;const e=l[0];if(e.kind==='ride'){const d=DECKS[ROOMS[e.to].deck];p=null;label=d.no+'へ'}
   else{p=[e.p[0],e.p[1]+(e.kind==='steps'?1.6:1.5),e.p[2]];label=e.kind==='steps'?(e.to===UP?'階段で上へ':'階段で下へ'):e.to.startsWith('lift')?'昇降機':ROOMS[e.to==='hangar+'?'hangar':e.to].jp.replace('居住甲板 ','')
    if(e.to.startsWith('lift')&&l[1]?.kind==='ride')label='昇降機　'+DECKS[ROOMS[l[1].to].deck].no+'へ'}
  }
  if(!p||S.lift){if(shown!==label){shown=label;way.innerHTML='<b>'+esc(label)+'</b>'}way.hidden=false;way.className='way mid';way.style.transform='';return}
  const w=innerWidth,h=innerHeight,m=Math.hypot(p[0]-S.p.x,p[2]-S.p.z);P.set(...p).project(W().cam);let x=P.x,y=P.y,out=false;if(P.z>1){x=-x;y=-1;const k=Math.abs(x);x=k<.02?1:x/k;out=true}
  x=(x+1)/2*w;y=(1-y)/2*h;const lo=w<h?h*.20:h*.26,hi=h*(w<h?.60:.50),cx=clamp(x,30,w-30),cy=clamp(y,lo,hi);out=out||Math.abs(cx-x)>2||Math.abs(cy-y)>90
  const text='<i style="--a:'+Math.round(Math.atan2(y-cy,x-cx)*57.3)+'deg"></i><b>'+esc(label)+'</b><small>'+Math.round(m)+' m</small>',cls='way'+(out?' edge':'')+(end?' end':'')+(cx<110?' lft':cx>w-110?' rgt':'');if(shown!==text){shown=text;way.innerHTML=text}if(way.className!==cls)way.className=cls
  way.hidden=false;way.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`
 }
 // ---- sheets
 function menu(){
  const list=ERRANDS.filter(e=>save.items[e.id]>0&&save.items[e.id]<3)
  ui.sheet(`<div class="card story"><h2>第${tale.chapter.no}話　${tale.chapter.title}<small>${lasted(save.time)}</small></h2>${goal?`<p class="now"><b>目的</b>${esc(goal.goal)}</p>`:''}${list.map(e=>`<p class="now side"><b>頼まれごと</b>${e.who}　${e.name}<small>${save.items[e.id]===1?e.hint:e.who+'に届ける'}</small></p>`).join('')}
   <button class="main" data-a="close">つづける</button><button data-a="save">セーブ</button><button data-a="easy">難しさ　<b>${save.easy?'やさしい':'ふつう'}</b></button><button data-a="set">設定</button><button data-a="quit">タイトルに戻る</button><p class="fine">進み具合は、区切りごとに自動で記録されるよ。</p></div>`)
 }
 function record(note=''){tale.keep(place());ui.sheet(saveSheet(tale.book,note))}
 function act(a,b){
  if(a==='choose'){picked(+b.dataset.i);return true}
  if(a==='pass'){if(talk){const k=talk.queue.findIndex(q=>q.ask);for(const q of k<0?talk.queue:talk.queue.slice(0,k)){if(q.alarm!==undefined)W().S.alarm=!!q.alarm;if(q[2]?.hide)W().cast({[q[2].hide]:null});if(q[2]?.stripe)W().stripe(true)}talk.queue.splice(0,k<0?talk.queue.length:k);next()}return true}
  if(a==='exit'){if(!talk&&!busy)menu();return true}
  if(a==='save'){if(!talk&&!busy)record();return true}
  if(a==='slot'){const i=+b.dataset.i,ok=tale.book.put(i,save);aboard('call');record(ok?'枠 '+(i+1)+' に保存した':'この端末には保存できなかった');return true}
  if(a==='easy'){save.easy=!save.easy;tale.keep(place());menu();return true}
  if(a==='set'){settings();return true}
  if(a==='quit'){tale.keep(place());ui.dim().then(()=>ui.finish('title'));return true}
  return false
 }
 return {
  act,chat,spots,use,pick,menu,
  // Everything the chapter has set up before the step that is on, then the step itself.
  begin(){const l=tale.chapter.steps;for(let i=0;i<save.step;i++){if(l[i].cast)W().cast(l[i].cast);if(l[i].alarm!==undefined)W().S.alarm=!!l[i].alarm;if(l[i].dark!==undefined)W().dusk(l[i].dark);for(const q of l[i].talk||[]){if(q.alarm!==undefined)W().S.alarm=!!q.alarm;if(q[2]?.hide)W().cast({[q[2].hide]:null});if(q[2]?.stripe)W().stripe(true)}}
   const q=save.place,z=lastPlace();if(q&&ROOMS[q.zone]&&tale.step?.goal)W().put(q.p,q.yaw,q.zone);else if(z)W().put(z[1],z[2],z[0]);run()},
  tap(){if(!talk||talk.ask)return;if(!talk.wait)type(true);else next()},
  frame(dt){if(talk&&!talk.ask)type(dt);lead()},
  get talking(){return !!talk},get busy(){return busy},get goal(){return goal},wants:wanted,
  get target(){return goal&&aim?aim.suit?'hangar':aim.zone:''},
  leave(){}
 }
}
export {PLACES}
