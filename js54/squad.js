import {hint,indoors,exposed,MATCH,OPEN,TAKE,STAGES,REACH,GUN} from './raid.js'
import {plan,place,steps,where,cellAt,STAIRS,DOORS,SENTRIES,WIDE,DEEP,CELL,FH,spot} from './vault.js'
import {local} from './terrain.js'
import {layout,fields,LIMIT,RADIUS,closestDoor,inside,distance} from './fields.js'
import {POINTS,REFIT,DOWN,huntGoal,ruleName,alive} from './hunt.js'
import {survey} from './survey.js'
import {suits,roleOf} from './roles.js'
const get=id=>document.getElementById(id)
const clock=sec=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
const blue='#70faea',red='#ff7157',neutral='#ffe5a8'
const selector=(a,inner,active=false,extra='')=>'<button data-do="'+a+'" aria-pressed="'+active+'" '+extra+'>'+inner+'</button>'
const icons=[
 'M1 25q5-4 10 0t10 0 10 0 10 0M3 17h35M10 25V3M30 25V3M1 15Q6 5 10 4q10 14 20 0 5 1 10 11M16 17v-5m9 5v-5',
 'M2 27h37M5 27V13h8v14M29 27V16h7v11M20 1v6M20 6l-7 21M20 6l7 21M17 16h6M15 22h10M31 20h3M8 17h2m-2 5h2',
 'M1 28 9 13l5 7 4-4M40 28 33 11l-4 6-3-3M11 21q10 11 20 0M21 26v-11M18 15h6l-3-6Z'
]
export function chart(canvas,map,config,battle=null){
 const raid=config.rule==='raid',hunt=config.rule==='hunt'
 const large=battle&&canvas.parentElement?.classList.contains('large')
 const room=battle&&battle.local.foot&&indoors(battle,battle.local.pilot.p);if(battle)canvas.parentElement?.classList.toggle('plan',!!room);if(room){floorplan(canvas,battle,room,large);return}
 const aspect=map.z/map.x
 const W=battle?large?550:220:700,H=Math.round(W*Math.min(1.36,aspect))
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,mini=!!battle&&!large
 const dx=map.x+4,dz=map.z+4,scale=Math.min(w/(dx*2),h/(dz*2))
 const side=battle?.side||0,rotate=side?Math.PI:0
 g.save()
 g.clearRect(0,0,w,h)
 g.translate(w*.5,h*.5);g.scale(scale,scale);g.rotate(rotate)
 const line=(x,z,u,v,c,width=1)=>{
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke()
 }
 const box=(x,z,a,b,c)=>{g.fillStyle=c;g.fillRect(x-a/2,z-b/2,a,b)}
 const circle=(x,y,r,c,k=0)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(k){g.lineWidth=k;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}}
 const text=(x,y,label,color,size)=>{
  g.save();g.translate(x,y);g.rotate(-rotate);g.font='bold '+size+'px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(label,0,2);g.restore()
 }
 const trace=(points,color,width)=>{
  g.beginPath();g.moveTo(points[0].x,points[0].z)
  for(let i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].z)
  g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 // The surveyed sheet already carries relief, depth, roads and buildings.
 g.imageSmoothingEnabled=true
 g.drawImage(survey(map,mini),-map.x,-map.z,map.x*2,map.z*2)
 const k=map.x/306
 for(let t=0;t<2;t++){
  const color=t===side?blue:red,base=map.bases[t]
  g.save();g.translate(base.x,base.z);g.rotate(-base.yaw)
  box(0,8*k,110,38*k,color+'38');box(0,26*k,110,mini?12*k:4*k,color)
  if(!battle)for(let n=0;n<config[t?'b':'a'];n++){
   const x=[0,-22,22,-44,44][n]*Math.min(1.5,k)
   circle(x,4,9*k,color,1.5*k)
   g.fillStyle=color;g.beginPath();g.moveTo(x,4-7*k);g.lineTo(x+6*k,4+5*k);g.lineTo(x,4+2*k);g.lineTo(x-6*k,4+5*k);g.fill()
  }
  g.restore()
  if(!mini)text(base.x,base.z+(t?-42:42)*k,t===side?'BLUE HQ':'RED HQ',color,18*k)
 }
 if(raid)for(const q of map.vaults){
  const mine=q.side===side,col=mine?'#7df4e3':'#ffca64',alarm=battle&&battle.zones[q.side].alarm>battle.time,r=mini?46*k:30*k
  if(alarm)circle(q.x,q.z,r*(1.25+.25*Math.sin(battle.time*8)),mine?red:'#ffca64',4*k)
  const w=mini?64*k:q.w,d=mini?50*k:q.d,down=rotate?-1:1
  g.save();g.translate(q.x,q.z);g.rotate(-q.yaw);box(0,0,w,d,mini?'#04121ad0':mine?'#1f6f69':'#8a6a20');g.strokeStyle=col;g.lineWidth=(mini?6:3)*k;g.strokeRect(-w/2,-d/2,w,d);g.restore()
  if(mini)text(q.x,q.z,mine?'守':'奪',col,40*k)
  else{box(q.x,q.z+down*(d/2+17*k),54*k,25*k,'#04121ae0');text(q.x,q.z+down*(d/2+17*k),mine?'防衛':'奪取',col,20*k)}
 }
 else for(const z of battle?battle.zones:map.zones){
  const col=!battle||z.owner===-1||z.contested?neutral:z.owner===side?blue:red
  if(hunt){ // only a place name to rally at
   circle(z.x,z.z,(mini?34:20)*k,'#04121a80');text(z.x,z.z,z.key,'#c3d0d8b0',(mini?42:22)*k);continue
  }
  const r=Math.max(RADIUS,mini?44*k:26*k)
  circle(z.x,z.z,r,'#04121ab0');circle(z.x,z.z,r,col+'33')
  circle(z.x,z.z,r,col,mini?6*k:3*k)
  text(z.x,z.z,z.key,col,mini?54*k:30*k)
 }
 if(battle){
  const me=battle.local.actor,swept=battle.sweep[side]>battle.time
  for(const unitList of battle.targets)for(let u of unitList){
   if(!u.hp||u===me||u.side!==side&&!battle.seen.has(u))continue
   if(u===battle.local.me){box(u.p.x,u.p.z,26*k,26*k,'#ffebbf');continue}
   circle(u.p.x,u.p.z,(u.pilot?12:mini?19:13)*k,'#08111b')
   circle(u.p.x,u.p.z,(u.pilot?8:mini?14:10)*k,u.side===side?blue:red)
   if(swept&&u.side!==side)circle(u.p.x,u.p.z,(mini?26:19)*k,red+'99',2.5*k)
  }
  g.save();g.translate(me.p.x,me.p.z);g.rotate(-me.yaw);g.scale(k,k);if(large)g.scale(.72,.72)
  g.beginPath();g.moveTo(0,0);g.lineTo(-90,-161);g.lineTo(90,-161);g.closePath();g.fillStyle='#ffffff21';g.fill()
  g.beginPath();g.moveTo(0,-32);g.lineTo(23,23);g.lineTo(0,14);g.lineTo(-23,23);g.closePath();g.fillStyle='#fff';g.strokeStyle='#061a2c';g.lineWidth=6;g.stroke();g.fill()
  g.restore()
 }
 g.restore()
}
// Inside a vault the radar becomes the plan of the floor the pilot is on.
function floorplan(canvas,b,z,large){
 const W=large?550:220,H=Math.round(W*1.02);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const g=canvas.getContext('2d'),q=z.vault,c=b.local,p=c.pilot.p,mine=z.side===b.side,tint=mine?'#7df4e3':'#ffca64',f=p.y-q.y>FH*.55?1:0,e=W/60
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.fillStyle='#06131ce6';g.fillRect(0,0,W,H)
 g.save();g.translate(W/2,H*.53);g.scale(e,e);g.rotate((b.side?Math.PI:0)-q.yaw)
 g.fillStyle='#12303b';g.fillRect(-WIDE/2,-DEEP/2,WIDE,DEEP)
 const line=(a,b_,c_,d,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b_);g.lineTo(c_,d);g.stroke()},up=(b.side?Math.PI:0)-q.yaw
 const word=(x,y,t,col,size)=>{g.save();g.translate(x,y);g.rotate(-up);g.scale(.1,.1);g.font='bold '+size*10+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#06131c';g.lineWidth=size*2.6;g.strokeText(t,0,0);g.fillStyle=col;g.fillText(t,0,0);g.restore()}
 if(!f){g.fillStyle='#31454f';g.fillRect(-1.5*CELL,-2*CELL,3*CELL,4*CELL)}
 // Stairs: striped cells, with the way they lead.
 for(const s of STAIRS){
  const a=spot(...s.run[0]),d=spot(...s.run[1]),x=Math.min(a.x,d.x)-CELL/2,y=a.z-CELL/2;g.fillStyle='#2d6f63';g.fillRect(x,y,2*CELL,CELL)
  for(let n=1;n<6;n++)line(x+n*CELL/3,y,x+n*CELL/3,y+CELL,'#8ff0d288',.2)
  word(x+CELL,y+CELL/2,f?'下へ':'上へ','#f2fffa',3.1)
 }
 for(const [a,o,d,r] of plan(f))line(a,o,d,r,'#a9c4cc',.62)
 g.strokeStyle='#dcecef';g.lineWidth=.9;g.strokeRect(-WIDE/2,-DEEP/2,WIDE,DEEP)
 if(!f)for(const o of DOORS){const s=spot(...o.cell),x=s.x+o.out[0]*CELL/2,y=s.z+o.out[1]*CELL/2;line(x-o.out[1]*1.4,y-o.out[0]*1.4,x+o.out[1]*1.4,y+o.out[0]*1.4,'#7fffce',2);word(x-o.out[0]*3.4,y-o.out[1]*2.5,'出口','#7fffce',2.3)}
 const dot=(o,r,col,same)=>{const l=local(q,o.x,o.z);g.beginPath();g.arc(l.x,l.z,r,0,7);if(same){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=.45;g.stroke()}}
 // The data lies upstairs in the middle.
 g.save();g.rotate(Math.PI/4);g.fillStyle=f?'#ffd27a':'#ffd27a66';g.fillRect(-1.5,-1.5,3,3);g.restore();if(!f)word(0,4.6*Math.cos(up),'2階にデータ','#ffd27a',2.3)
 for(const o of z.guns)if((o.p.y-q.y>FH?1:0)===f&&(mine||Math.hypot(o.p.x-p.x,o.p.z-p.z)<GUN.reach+3)){dot(o.p,1,o.hp?mine?blue:red:'#6b7a80',true)}
 for(const k of b.controllers){const u=k.pilot;if(k===c||!k.foot||!u.hp||where(q,u.p)<0||k.me.side!==b.side&&!b.seen.has(u))continue;dot(u.p,1.25,k.me.side===b.side?blue:red,(u.p.y-q.y>FH*.55?1:0)===f)}
 const l=local(q,p.x,p.z);g.translate(l.x,l.z);g.rotate(q.yaw-c.pilot.yaw)
 g.beginPath();g.moveTo(0,-2.5);g.lineTo(1.7,1.8);g.lineTo(0,1);g.lineTo(-1.7,1.8);g.closePath();g.fillStyle='#fff';g.strokeStyle='#061a2c';g.lineWidth=.5;g.stroke();g.fill();g.restore()
 g.font='bold '+Math.round(W*.075)+'px sans-serif';g.textBaseline='top';g.textAlign='left';g.fillStyle=tint;g.fillText((mine?'自軍':'敵')+'保管庫　'+(f+1)+'階',W*.035,W*.03)
}
export const rules=`
 <div class="tRules"><strong>三拠点制圧戦</strong>
 <p>5分間で200点先取。時間切れは得点の多い軍が勝利。同点なら次にリードするまで延長。</p>
 <b>制圧と防衛</b><p>半径32 mの円に着地。中立なら1機で5秒、2機以上なら約3秒で確保。敵拠点はまず中立に戻す。保持中は1拠点につき毎秒1点。敵が入ると得点停止、両軍がいると制圧も止まる。</p>
 <b>連携</b><p>画面上の A・B・C で味方1機に30秒間、確保や防衛を指示。「援護」で自分に同行。表示中の指示は味方全員で共有。レーダーに映る敵は自分か味方が視認した機体。</p>
 <b>機体選択</b><p>近距離型は高速で接近して格闘、中距離型はライフルと背中の大砲で制圧。遠距離型は試合開始15秒後に索敵距離が560 mに延びる。攻撃を長押しでスコープ、離すと発射。迷彩中は18 mを超える敵のレーダーから消える。</p>
 <b>支援型の修理</b><p>盾を展開し、ブーストと射撃を止める。射撃から1秒後に85 m以内の見通せる味方を毎秒16 HP修理。自機は被弾から2.5秒後に毎秒7 HP回復。複数機の効果は重複しない。</p>
 <b>相互修理</b><p>射線が通る味方の36 m以内で、4秒間被弾せず2秒間射撃を控えると、毎秒9 HP回復。</p>
 <b>射撃と回避</b><p>撃破は3点。背面からの攻撃は威力25%増。正面の攻撃は盾で防げる。大破から7秒で復帰し、3秒間は保護される。攻撃や拠点への侵入で保護解除。</p>
 <b>海の中</b><p>汐見大橋では機体もパイロットも潜れる。水中は少し遅くなる代わりに、武器が早く冷える。全身が沈むと、水上の敵からは85 mまで近づかれないと見つからない。加速すると向いている方向へ進み、上を向けば浮上できる。</p>
 <b>高台から狙う</b><p>橋の上、校庭の丘、岩山の台地は機体で登れる。坂道を使うか、「飛行」で上がろう。急な崖は歩いて登れない。飛行の高さは足元の地面に合わせて上がる。</p>
 <b>建物の中へ</b><p>緑の明かりが付いた入口から、パイロットは歩いて入れる。階段で屋上まで行ける。窓からも撃てる。床が緑に光る昇降機は、上に立って少し待つと動く。</p>
 <b>監視端末</b><p>建物の最上階、廊下の奥にある。そばに2秒立つと、敵全員の位置が20秒間レーダーに映り、HPと弾も回復。次に使えるのは50秒後。</p>
 <b>機体で入れる建物</b><p>上屋、工場、展示館などの大きな扉は機体のまま通れる。壁ぎわの通路にはパイロットが上がれる。</p>
 <b>再搭乗</b><p>機体から14 m以内に近づく。パイロットか残した機体のどちらかが倒れると、両方とも再出撃になる。</p></div>`
export const raidRules=`
 <div class="tRules"><strong>データ奪取戦</strong>
 <p>敵の「データ保管庫」に忍び込み、2階中央のデータを奪いきった瞬間に勝ち。機体に持ち帰る必要はない。同じ保管庫が自軍にもあり、先に奪われると負け。</p>
 <b>入れるのはパイロットだけ</b><p>保管庫は人間用の扉しかない。機体で扉の前まで行き、「降機」して歩いて入ろう。扉は正面・左・右・裏の4か所。開戦から${OPEN}秒後に開く。</p>
 <b>中の歩き方</b><p>1階と2階があり、階段は建物の両端に1つずつ。中にいる間はレーダーが見取り図に変わり、壁・階段・データの位置がわかる。タップで拡大。</p>
 <b>データを奪う</b><p>データから${REACH} m以内に立ち、射撃と噴射を止めると奪取が進む。1人で${TAKE}秒、2人以上なら${TAKE/1.5}秒。${STAGES}つに区切られ、33% と 67% まで進めば、離れたり倒されたりしても続きから。すぐそばに敵パイロットがいる間は進まない。</p>
 <b>自動砲</b><p>天井に${SENTRIES.length}門。赤い光線で狙われたら、撃たれる前に物陰へ入るか壊そう。カービンで壊せて、${GUN.rebuild}秒で復旧する。</p>
 <b>侵入警報</b><p>誰かが入ると持ち主に警報が出て、侵入者の位置が見える。守る側は降りて追いかけよう。</p>
 <b>機体を失っても</b><p>中にいるパイロットは無事。12秒たって保管庫の外に出れば、「本部へ再出撃」で新しい機体に乗れる。パイロットが倒されると7秒後に再出撃。</p>
 <b>味方への指示</b><p>「奪取」で味方1機が敵の保管庫へ、「防衛」で自軍の保管庫へ30秒間向かう。「援護」で自分に同行し、保管庫の中までついてくる。</p>
 <b>時間切れ</b><p>${MATCH/60}分たったら、奪取率が高い部隊の勝ち。同じなら、次に少しでも多く奪った側が勝つ。撃破では得点にならない。</p></div>`
export const huntRules=config=>`
 <div class="tRules"><strong>撃破戦</strong>
 <p>5分間で${huntGoal(config)}点先取。点になるのは撃破だけ。時間切れなら得点が多い部隊の勝ち。同点なら次に差がつくまで延長。</p>
 <div class="killPoints"><b>${POINTS.both}<small>点</small><span>乗っている<br>機体</span></b><b>${POINTS.hull}<small>点</small><span>降りたあとの<br>空の機体</span></b><b>${POINTS.pilot}<small>点</small><span>降りている<br>パイロット</span></b></div>
 <b>危なくなったら降りる</b><p>乗ったまま大破すると相手に${POINTS.both}点。大破する前に着地して「降機」すれば、機体を壊されても相手は${POINTS.hull}点で済む。敵のAIも、機体が壊れかけると降りることがある。</p>
 <b>機体を失ったパイロット</b><p>${REFIT}秒生き残れば、代わりの機体で本部から再出撃。それまでは対メカ弾で反撃できる。途中で倒されると相手に${POINTS.pilot}点が入り、${DOWN}秒後に再出撃。</p>
 <b>降りたまま倒されると</b><p>残した機体も止まり、両方とも${DOWN}秒後に再出撃。止まった機体は得点にならない。</p>
 <b>敵を探す</b><p>画面上に、いちばん近い敵の方向と距離が出る。建物の最上階にある監視端末を使うと、敵全員の位置が20秒間わかる。</p>
 <b>A・B・C</b><p>この戦いでは拠点の得点はない。押すと、味方1機がその場所へ集まる。「援護」で自分に同行。</p></div>`
export function lobby(config){
 const {a,b,field}=config,raid=config.rule==='raid',map=layout(field,raid),hunt=config.rule==='hunt'
 const row=(str,name,count)=>'<div class="pickRow '+str+'"><b>'+name+'</b>'+[2,3,4,5].map(n=>selector('size'+str+n,n,n===count,'aria-label="'+name+n+'機"')).join('')+'</div>'
 return `<div class="briefShell">
  <div class="briefTop"><div><small>IRON SURGE　/　TEAM BATTLE</small><h1>チーム対戦</h1></div>
  <div><button class="linkRules changeSuit" data-do="suits" style="--frame:${suits[roleOf(config.role)].color}">機体選択<span>　${suits[roleOf(config.role)].jp}</span></button><button class="linkRules" data-do="rules">ルール</button><button class="headClose" data-do="home" aria-label="ホームに戻る"><svg><use href="#close"/></svg></button></div></div>
  <div class="briefCenter">
   <div class="briefMap"><canvas width="658" height="858" id="tactics" aria-label="${map.name}の配置図"></canvas><div class="mapKey sheetKey"><b style="--dot:#ffd08a">徒歩で入れる建物</b><b style="--dot:#7fe8bd">機体も入れる建物</b>${map.sea>-1e3?'<b style="--dot:#1d6f95">海（潜れる）</b>':''}<b style="--dot:#c9c2a4">高台</b></div><span>${map.x*2} × ${map.z*2} m</span></div>
   <div class="briefOpts">
   <h3>戦場</h3><div class="arenas">${fields.map((f,k)=>selector('arena'+k,'<svg viewBox="0 0 41 30"><path d="'+icons[k]+'"/></svg><span>'+f.name+'</span>',field===k,'style="--tint:'+f.color+'"')).join('')}</div>
   <div class="terrain"><b style="color:${map.color}">${map.terrain}</b>　目印：${map.mark}<br>${raid?map.heist:map.brief}</div>
   <h3>部隊編成</h3>
   ${row('a','味方',a)}${row('b','敵軍',b)}
   <div class="matchInfo">自分を含む ${a} 対 ${b}　<span>空き枠にはAIが参加</span></div>
   </div>
  </div>
  <div class="briefFoot"><div class="briefRule"><div class="ruleSwitch" role="group" aria-label="対戦ルール">${['control','raid','hunt'].map(k=>selector(k,ruleName[k],config.rule===k)).join('')}</div><span>${hunt?'5分 ／ '+huntGoal(config)+'点先取　搭乗中'+POINTS.both+'・空の機体'+POINTS.hull+'・パイロット'+POINTS.pilot+'点':raid?MATCH/60+'分 ／ 敵の保管庫に忍び込みデータを奪えば勝ち':'5分 ／ 200点先取　拠点 +1点/秒　撃破 +3点'}</span></div>
   <div class="briefButtons">${globalThis.claude?'':'<button data-do="connect">通信対戦</button>'}<button class="primary" data-do="deploy">出撃する</button></div></div>
 </div>`
}
export function scores(b){
 const c=b.local,s=c.me.stats,t=b.side
 const unit_=b.raid?'%':'',how=!b.raid||b.winner<0?'':'<p class="how">'+(Math.max(...b.score)>=100?b.winner===t?'敵のデータを奪いきった':'自軍のデータを奪われた':'時間切れ　奪取率で決着')+'</p>'
 return how+'<div class="finalScore"><strong>'+b.score[t]+unit_+'</strong><span>'+(b.hunt?ruleName.hunt+'　':'')+b.map.name+'　'+clock(Math.floor(b.time))+'</span><strong>'+b.score[1-t]+unit_+'</strong></div>'+
  '<div class="matchStats"><div><b>機体</b><b>'+(b.hunt?'得点':b.raid?'奪取':'制圧')+'</b><b>撃破</b><b>支援</b><b>'+(b.hunt?'被撃破':'大破')+'</b></div>'+
  [t,1-t].map(side=>b.teams[side].map(u=>'<div class="'+(u===c.me?'mine ':'')+(side===t?'blue':'red')+'"><b>'+u.code+(u===c.me?' ★':'')+'</b>'+['caps','ko','assist','down'].map(k=>'<span>'+u.stats[k]+'</span>').join('')+'</div>').join('')).join('')+
  '</div><p>与ダメージ '+Math.round(s.damage)+'　味方を修理 '+Math.floor(s.link)+' HP</p>'
}
export function hudMarkup(){
 return `<div id="matchHUD" hidden>
 <div id="matchBoard"><div class="scores"><b id="our"></b><time id="timeLeft"></time><b id="their"></b></div>
 <div id="radio">${['A','B','C','援護'].map((name,i)=>'<button id="zone'+i+'" data-do="order'+i+'">'+name+'</button>').join('')}</div>
 <div id="orders"></div></div>
 <button id="radarPanel" data-do="diagram" aria-label="戦術マップの拡大"><canvas id="tacticalRadar" width="200" height="272"></canvas></button>
 <button id="guideRoute" data-do="route" hidden></button>
 <div id="capture"></div>
 </div>`
}
let lastTick=-1,previous=null
export function teamHUD(b,mark,put,show,scan,view,n=0){
 const c=b.local,u=c.me,side=u.side,t=Math.max(0,Math.ceil((b.limit||LIMIT)-b.time))
 const a=c.actor,site=b.site
 show('guideRoute',false)
 const tale=b.tale,points=i=>tale?tale.points(i):b.hunt?b.score[i]+'/'+b.target:b.raid?b.score[i]+'%':String(b.score[i]).padStart(3,'0')
 get('matchHUD').classList.toggle('tale',!!tale)
 put('our',points(side));put('their',points(1-side))
 put('timeLeft',b.extra?'延長':clock(t))
 const order=b.order[side]
 let instruction=order?b.orderText()+'　'+Math.max(0,Math.ceil(order.until-b.time))+'s':b.time<10?'タップで味方に指示':'分散展開'
 const bearing=(p,d=distance(a.p,p))=>{const angle=a.yaw-Math.atan2(a.p.x-p.x,a.p.z-p.z);return '↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]+' '+Math.round(d)+' m'}
 const own=b.raid?b.zones[side]:null,prize=b.raid?b.zones[1-side]:null,room=b.raid&&c.foot?indoors(b,a.p):null,thieves=own?.inside[1-side].length
 if(b.raid&&!(order&&b.time<order.until-26)){
  const core=prize.vault.core,floor=core.y-a.p.y>2?'　上の階':'　同じ階'
  if(room===prize)instruction='データ　'+bearing(core)+floor
  else if(thieves&&own.loader>=0)instruction='保管庫が危ない　'+bearing(own)
  else if(thieves&&distance(a.p,own)<distance(a.p,prize))instruction='侵入者あり　'+bearing(own)
  else instruction=(b.time<OPEN?'開扉まで '+Math.ceil(OPEN-b.time)+'秒　':'')+'敵の保管庫　'+bearing(prize)
 }
 if(b.hunt&&!order&&b.time>=10){
  const foe=[...b.seen].filter(e=>e.hp>0).sort((l,r)=>distance(a.p,l.p)-distance(a.p,r.p))[0]
  if(foe){const angle=a.yaw-Math.atan2(a.p.x-foe.p.x,a.p.z-foe.p.z);instruction='敵 '+foe.code.slice(0,2)+'　'+'↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]+' '+Math.round(distance(a.p,foe.p))+' m'}
  else instruction='索敵中'
 }
 if(tale&&!(order&&b.time<order.until-26)){const w=tale.word(bearing);if(w)instruction=w}
 put('orders',instruction)
 for(let i=0;i<4;i++){
  const btn=get('zone'+i),z=b.raid?null:b.zones[i]
  if(b.raid)show('zone'+i,i!==2)
  else if(btn.hidden)show('zone'+i,true)
  if(z)put('zone'+i,z.key)
  else if(b.raid&&i<2)put('zone'+i,i?'防衛':'奪取')
  const key=b.raid?i===0?prize.loader>=0?'contest':'free':i===1?own.alarm>b.time?'theirs':'ours':'help':!z?'help':b.hunt?'free':z.contested?'contest':z.owner===-1?'free':z.owner===side?'ours':'theirs'
  if(btn.className!==key)btn.className=key
  const selected=!!order&&order.index===(i===3?-1:i)
  if(btn.getAttribute('aria-pressed')!==String(selected))btn.setAttribute('aria-pressed',String(selected))
 }
 const area=b.zones[u.holding]
 const percent=area?Math.floor(Math.abs(area.meter)*100):b.raid?Math.floor(prize.meter*100+1e-6):0
 let state=area?area.key+'  '+(area.contested?'交戦中':area.owner===side?'防衛中  +1 / 秒':(area.meter*(side?-1:1)<0?'中立化  '+(100-percent):'制圧中  '+percent)+'%'):''
 if(b.raid)state=hint(b,c)
 if(u.servicing&&!c.foot&&!state)state+='　修理中  85 m'
 else if(u.link&&(!b.raid||!state))state+='　修理リンク'
 if(b.hunt&&!state&&!c.foot&&u.hp>0&&u.hp<u.max*.3)state='大破寸前　降りれば失点は'+POINTS.hull+'点'
 if(b.hunt&&c.foot&&!u.hp)state='代わりの機体まで '+Math.ceil(u.wait)+' 秒'
 if(u.grace>0&&u.hp)state='復帰保護　'+u.grace.toFixed(1)
 const console_=c.foot&&b.relays.find(q=>distance(a.p,q)<3&&Math.abs(q.y-a.p.y)<1.5)
 if(console_)state=console_.ready>b.time?'監視端末　再起動まで '+Math.ceil(console_.ready-b.time)+' 秒':'監視端末　解析中 '+Math.floor(console_.meter*100)+'%'
 else if(c.foot&&a.ride!=null)state='昇降機　移動中'
 else if(!state&&a.sub>.97)state=c.foot?'水中　加速で泳ぐ':'海中　発見されにくい'
 else if(!state&&b.sweep[side]>b.time)state='敵の位置を表示中　'+Math.ceil(b.sweep[side]-b.time)+' 秒'
 if(c.foot&&!scan){
  const hall=!room&&inside(b.map,a.p),label=(q,y,text)=>{const p=a.p.clone().set(q.x,q.y+y,q.z),ndc=p.clone().project(view);if(ndc.z<1&&ndc.z>0&&Math.abs(ndc.x)<1)mark(n++,p,text,0,'way passage')}
  if(room){
   const q=room.vault,k=where(q,a.p),f=a.p.y-q.y>FH*.55?1:0,core=q.core
   if(room===prize||thieves)label(core,2.1,'データ　'+(f?'同じ階':'上の階')+'　'+Math.round(distance(a.p,core))+'m')
   // Point out the nearest stairs until the right floor is reached.
   if(room===prize&&!f&&!STAIRS.some(s=>s.run.some(([i,j])=>{const e=cellAt(k);return e.i===i&&e.j===j}))){
    const s=STAIRS.map(s=>{const key=s.foot[1]*13+s.foot[0];return [steps(key).get(k)??99,key]}).sort((l,r)=>l[0]-r[0])[0],e=place(q,s[1])
    label(e,2.4,'階段　'+Math.round(distance(a.p,e))+'m')
   }
  }
  else if(hall){const q=b.relays.find(q=>q.name===hall.name);if(q&&q.ready<=b.time&&distance(a.p,q)>3)label(q,1.6,'監視端末　'+(Math.abs(q.y-a.p.y)<2?'同じ階':'最上階'))}
  else{const e=closestDoor(b.map,a.p);if(e&&e.d>4)label(e,3.2,(e.name==='昇降機'?'昇降機':'入口　'+e.name)+'  '+Math.round(e.d)+'m')}
 }
 const loading=!!(b.raid&&c.foot&&room===prize&&prize.inside[side].includes(u)&&prize.loader>=0&&!prize.contested&&Math.abs(a.p.y-prize.vault.core.y)<1.2&&distance(a.p,prize.vault.core)<REACH)
 if(tale)state=tale.state(state)
 get('capture').classList.toggle('loading',loading)
 if(loading)get('capture').style.setProperty('--read',percent+'%')
 put('capture',state)
 if(tale&&!scan)for(const q of tale.marks())mark(n++,q.p,q.text,0,'way passage')
 const up=alive(c)
 if(previous!==b||lastTick>b.time||b.time-lastTick>(get('radarPanel')?.classList.contains('large')?.09:.19)){
  previous=b;lastTick=b.time
  chart(get('tacticalRadar'),b.map,b.config,b)
 }
 if(!scan&&up)for(const group of b.targets)for(const e of group){
  if(!e.hp||e===u||e===a||e.side!==side&&!b.visible.has(e)&&!(b.raid&&exposed(b,e)&&distance(a.p,e.p)<90))continue
  const q=e.p.clone();q.y+=e.pilot?2.65:21
  let loc=q.clone().project(view)
  if(loc.z>1||Math.abs(loc.x)>.98||loc.y>1.12||loc.y<-.95)continue
  const friend=e.side===side
  const range=Math.round(e.p.distanceTo(a.p))
  if(friend&&range>320)continue
  const type=e.pilot?b.raid&&exposed(b,e)?'侵入':'歩':(b.hunt||b.raid)&&b.controllers[e.id].foot?'空':suits[roleOf(e.role)].jp[0]
  mark(n++,q,e.code+' '+type+' '+range+'m',e.hp/e.max,friend?'way':'',e)
 }
 return n
}
