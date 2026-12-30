// The sorties of the story. The first is the lone defence of the harbour (combat.js); the others are team
// battles by the rules that are there already (battle.js, raid.js, hunt.js), with an aim, a cast and an end of
// their own. Nothing here touches the battles outside the story.
import {Battle} from './battle.js'
import {suits} from './roles.js'
import {v,clamp} from './parts.js'
import {distance} from './fields.js'
import {onFoot,switchSidearm} from './foot.js'
import {rendezvous,alive} from './hunt.js'
import {canRecall} from './raid.js'
import {where,guide,gate,steps,gateKey,DOORS} from './vault.js'
const quiet=Object.freeze({x:0,z:0,yaw:0,pitch:0,fire:false,boost:false}),turn=x=>Math.atan2(Math.sin(x),Math.cos(x)),none=[null,null,null,null]
const wear=(role,mech,arms,suit=null)=>({mech:none.map((_,i)=>i===role?mech:null),arms:none.map((_,i)=>i===role?arms:null),suit,gun:null,cabin:null})
const JIN={name:'ジン',role:1,hp:470,wear:wear(1,null,null,'s-ace')},ROKU={name:'ロク',role:3,hp:380,wear:wear(3,'m3-rescue','a3-orange','s-jungle')},KUROHA={name:'クロハ',role:2,wear:wear(2,'m2-night','a2-digital','s-night')},GARAN={name:'ガラン',role:0,boss:true,wear:wear(0,'m0-gold','a0-gold','s-parade')}
const NIGHT={wear:wear(0,null,null,'s-night')},READ=6,NEAR=2.3
const down=b=>b.local.me.stats.down
export const MISSIONS={
 bay:{win:'最後の避難船が、沖へ出た',lost:'格納庫を守りきれなかった',goal:'正面ゲートを出て、3波を迎え撃つ',radio:[
  {when:q=>q.mode==='off'&&q.t>.6,say:[['モリ','聞こえますか。こちらカザキリ、通信士のモリです。'],['モリ','右手の POWER を押してください。その機体は、もう動けるはずです。']]},
  {when:q=>q.mode==='live'&&q.t>1.2,say:[['ナガレ','艦長のナガレだ。最後の避難船が港を出るまで、あと少しかかる。'],['ナガレ','正面ゲートの外へ。……すまんが、時間を稼いでくれ。']]},
  {when:q=>q.c.stage===1,say:[['タケ','索敵手のタケだ。敵影、一。通りの先から来るぞ。'],['モリ','赤い照準ボタンを長押しで攻撃です。画面をなぞって、狙ってください。']]},
  {when:q=>q.c.stage===1&&q.c.kills>=1,say:[['モリ','命中、撃破です！']]},
  {when:q=>q.c.stage===2,say:[['タケ','次、二機。左右に分かれてる。'],['トド','整備長のトドだ。盾は左手だ、飾りじゃねえぞ。正面の弾は、それで防げる。']]},
  {when:q=>q.c.stage===3,say:[['タケ','指揮機だ。でかいのがいる。'],['ナガレ','避難船は防波堤を越えた。あと一息だ。']]},
  {when:q=>q.c.me.hp<q.c.me.max*.35&&!q.c.foot,say:[['トド','装甲が持たん！ 建物の陰に入れ！']]},
  {when:q=>q.c.result==='win',say:[['ナガレ','避難船、全隻出港。……よくやった。いま、迎えに行く。']]}
 ]},
 strait:{field:0,rule:'control',a:3,b:3,target:165,limit:420,win:'信号の出どころを突き止めた',lost:'測位を妨害された',goal:'A・B・C の測位点を押さえる',allies:[JIN,ROKU],foes:[{role:0},{role:3},{role:2}],
  points:(b,i)=>(i===b.side?'測位 ':'妨害 ')+b.share(i)+'%',
  radio:[
   {when:q=>q.b.time>2.5,say:[['モリ','三点測位、始めます。光の輪の中に着地してください。'],['ジン','真ん中はもらう。'],['ロク','じゃ、俺はおまえについていくか。修理は任せろ。']]},
   {when:q=>q.b.share(0)>=12,say:[['モリ','測位器、動きました。……聞こえます。声が、少しずつ。']]},
   {when:q=>q.b.share(0)>=45,say:[['','ザザ……「……ここに……にひゃく……」ザザ……',{noise:1}],['ジン','……子どもの声も、混じってないか。']]},
   {when:q=>q.b.share(0)>=78,say:[['モリ','もう少しです。船の名前みたいなものが……。'],['ロク','踏ん張りどころだ。寝るのは帰ってからな。']]},
   {when:q=>q.b.share(1)>=55,say:[['サエキ','妨害が半分を超えた。輪を一つでも取り返してください。']]},
   {when:q=>q.b.share(1)>=82,say:[['ナガレ','このままでは声が消える。頼む、押し返せ。']]},
   {when:q=>q.win,say:[['モリ','測位、完了！ ……え？ この場所は……。']]}
  ]},
 city:{field:1,rule:'hunt',a:3,b:5,target:99,limit:660,lives:4,win:'三つの記録を持ち帰った',lost:'記録を取り出せなかった',goal:'三棟の監視端末を読み取る',allies:[JIN,ROKU],foes:[{role:0,back:26,...NIGHT},{role:1,back:26,...NIGHT},...['丸越百貨店','市民病院','灰原駅'].map(hall=>({hall,role:0,once:true,wear:wear(0,null,null,'s-night')}))],halls:['丸越百貨店','市民病院','灰原駅'],
  points:(b,i)=>i===b.side?'端末 '+b.read.filter(q=>q.done).length+'/3':'予備 '+Math.max(0,b.m.lives-1-down(b)),
  radio:[
   {when:q=>q.b.time>2.5,say:[['サエキ','目標は三棟。いちばん近いのは、丸越百貨店です。'],['ジン','外の敵は引き受けた。建物の前で降りろ。'],['モリ','着地してから、上の「降機」です。緑の明かりが入口ですよ。']]},
   {when:q=>q.b.local.foot&&q.b.near(70),say:[['ゴウ','端末は、いちばん上の階の奥。そばに六秒、立ってるだけでいいからね。'],['サエキ','歩哨が一人いる。角で止まって、先に見つけること。']]},
   {when:q=>q.b.done===1,say:[['','「……こちら避難船しおさい。攻撃を受けた。本船は民間船だ……」',{noise:1}],['モリ','一つ目、つながりました。……あと二つです。']]},
   {when:q=>q.b.done===2,say:[['','「……撃った機体が、こちらへ来る。手を、伸ばしている……」',{noise:1}],['ロク','……おい、いまの、聞いたか？'],['ジン','最後の一つだ。急げ。']]},
   {when:q=>q.b.phase===1,say:[['タケ','待て、機影一！ 速い、どこから——黒い機体だ！'],['クロハ','そこで何をしている。……沿岸の、パイロット。',{foe:1}],['ジン','「黒い羽」……！ %N、機体に戻れ！']]},
   {when:q=>q.b.phase===1&&!q.b.local.foot&&q.b.time-q.b.since>22,say:[['クロハ','その記録を、聞いたのか。',{foe:1}],['クロハ','……なら、なぜ逃げない。',{foe:1}]]},
   {when:q=>q.b.phase===2,say:[['クロハ','……聞いたのなら、急げ。',{foe:1}],['クロハ','時間は、あまりない。',{foe:1}],['ジン','……逃げた？ いや、見逃されたのか。']]},
   {when:q=>down(q.b)===1,say:[['ナガレ','脱出は確認した。代わりの機体を出す。……無理はするな。']]}
  ]},
 vault:{dark:1,field:0,rule:'raid',a:3,b:3,target:100,limit:520,start:40,win:'敵のデータを奪いきった',lost:'夜が明けてしまった',goal:'敵の保管庫に入り、データを奪う',allies:[JIN,ROKU],foes:[{role:0},{role:1},{role:2}],
  points:(b,i)=>i===b.side?b.score[i]+'%':'警戒',
  radio:[
   {when:q=>q.b.time>42.5,say:[['イト','海の底へ。大橋の柱を右に見ながら、まっすぐ北です。'],['サエキ','全身が沈んでいれば、まず見つからない。撃たなければ、ですが。']]},
   {when:q=>(q.b.local.me.sub||0)>.9&&q.b.time>50,say:[['ロク','静かだな。……街が、そのまま沈んでる。'],['ジン','信号機まで立ってる。']]},
   {when:q=>distance(q.b.local.me.p,q.b.zones[1])<120,say:[['タケ','保管庫だ。扉の前に、敵が二機。'],['サエキ','機体は入れません。扉のそばに着地して、降機を。']]},
   {when:q=>q.b.local.foot&&where(q.b.zones[1].vault,q.b.local.pilot.p)>=0,say:[['モリ','中に入りましたね。左上の地図が、見取り図に変わります。データは二階の中央です。']]},
   {when:q=>q.b.score[0]>=33,say:[['モリ','「二十五日前、汐見海峡、第三特務隊」……事故報告書です。続けてください。']]},
   {when:q=>q.b.score[0]>=67,say:[['モリ','「移送先、白嶺高地」……人数が、書いてあります。二百、十四。'],['ジン','……っ。']]},
   {when:q=>q.b.time>q.b.limit-110,say:[['イト','東の空が明るくなってきました。あと二分ありません。']]},
   {when:q=>q.win,say:[['モリ','全部、受け取りました！ 戻ってください、全員で！']]}
  ]},
 peak:{field:2,rule:'hunt',a:3,b:3,target:99,limit:540,lives:6,win:'黒い羽を、連れて帰る',lost:'山への道を閉ざされた',goal:'クロハの機体を止める',allies:[JIN,ROKU],foes:[{...KUROHA,hp:1350,ace:true,once:true},{role:0,back:22,...NIGHT},{role:3,back:22,...NIGHT}],
  points:(b,i)=>i===b.side?'黒い羽 '+Math.max(0,Math.ceil(b.foe('クロハ').me.hp/b.foe('クロハ').me.max*100))+'%':'予備 '+Math.max(0,b.m.lives-1-down(b)),
  radio:[
   {when:q=>q.b.time>2.5,say:[['ナガレ','目標は黒い機体、一機。……止めろ。落とすんじゃない。'],['ジン','……了解。'],['ロク','いま、すごく嫌そうに言ったな。']]},
   {when:q=>q.b.time>24,say:[['クロハ','帰れと言ったはずだ。',{foe:1}],['クロハ','ここで撃ち合いを見せなければ、司令部は、あの人たちを消す。',{foe:1}]]},
   {when:q=>q.b.foe('クロハ').me.hp<q.b.foe('クロハ').me.max*.72,say:[['タケ','迷彩で消えた！ 山のかげを移ってるぞ。'],['モリ','撃つ瞬間は、姿が見えます。光った場所を狙って！']]},
   {when:q=>q.b.foe('クロハ').me.hp<q.b.foe('クロハ').me.max*.4,say:[['クロハ','……いい腕だ。',{foe:1}],['クロハ','おまえたちなら、あるいは……。',{foe:1}]]},
   {when:q=>q.b.phase===1,say:[['','黒い機体が、雪の上に膝をついた。'],['ロク','ジン。……おい、ジン。砲を下ろせ。'],['ジン','……わかってる。'],['ジン','全員で帰る。そういう、決まりだろ。']]},
   {when:q=>down(q.b)===1,say:[['トド','予備を出す！ 壊すのは機体だけにしとけよ！']]}
  ]},
 home:{dark:1,field:2,rule:'raid',a:4,b:4,target:100,limit:800,start:40,win:'二百十四名、全員救出',lost:'夜明けに、間に合わなかった',goal:'中央の端末で、第六隔壁を開ける',allies:[JIN,ROKU,{...KUROHA,hp:420}],foes:[{role:0,back:18},{role:1,back:18},{role:2,back:18},{...GARAN,hp:1150,hidden:true,once:true}],
  points:(b,i)=>b.phase?i===b.side?'カザキリ '+(b.coming>0?Math.ceil(b.coming)+'秒':'到着'):'ガラン '+Math.max(0,Math.ceil(b.foe('ガラン').me.hp/b.foe('ガラン').me.max*100))+'%':i===b.side?'解錠 '+b.score[i]+'%':'守備隊',
  radio:[
   {when:q=>q.b.time>42.5,say:[['ナガレ','全機、発進を確認。……四機だ。四機で帰ってこい。'],['クロハ','入口は四つ。左の扉が、いちばん手薄だ。'],['ジン','……信じるぞ。']]},
   {when:q=>q.b.local.foot&&where(q.b.zones[1].vault,q.b.local.pilot.p)>=0,say:[['ゴウ','中央の端末に近づいて。あとは読み取り機が、勝手に錠を外してくれる。'],['','壁の向こうから、かすかに、大勢の声が聞こえる。']]},
   {when:q=>q.b.score[0]>=33,say:[['モリ','第二隔壁、開きました！ 熱源、たくさん……みんな、いる。']]},
   {when:q=>q.b.score[0]>=67,say:[['モリ','第四隔壁、開放。'],['','「……誰か、来てる？」「しっ。数えて、いま何人」「二百十四。……ちゃんと、いるよ」',{noise:1}],['ジン','……ミオ。']]},
   {when:q=>q.b.phase===1,say:[['モリ','第六隔壁、開放！'],['ガラン','余計なことをしてくれたな、沿岸のねずみども。',{foe:1}],['クロハ','ガランだ。黒と金の機体。……私が時間を稼ぐ、外へ出ろ！'],['イト','カザキリ、降下を始めます。着くまで、そこを守ってください！']]},
   {when:q=>q.b.phase===1&&q.b.time-q.b.since>45,say:[['ガラン','船は沈んだ。乗っていた者は、もういない。書類には、そう書いてある！',{foe:1}],['ナガレ','では、書き直してもらおう。']]},
   {when:q=>q.b.phase===1&&q.b.foe('ガラン').me.hp<q.b.foe('ガラン').me.max*.5,say:[['クロハ','背中だ。あの機体は、背中の砲を下ろすあいだ、動きが止まる。'],['ロク','聞いたか？ いい情報は、早めに頼むよ。']]},
   {when:q=>q.b.phase===1&&q.b.coming<=0,say:[['','雲を割って、灰色の艦が、ゆっくりと降りてくる。'],['ナガレ','待たせたな。……あとは、その一機だけだ。']]},
   {when:q=>q.b.phase===2,say:[['ガラン','ば、馬鹿な。たかが、二百人のために——',{foe:1}],['*','二百十四人です。'],['ロク','脱出したな。……よし、縄はかけといた。元気なもんだ。']]},
   {when:q=>down(q.b)===1,say:[['オノ','こら、鍋が冷めるぞ！ ……生きてるなら、返事しろ！']]}
  ]}
}
// ---- the battle itself -------------------------------------------------------------------------------
export class Sortie extends Battle{
 constructor(local,key,save){
  const m=MISSIONS[key];super(local,{a:m.a,b:m.b,field:m.field,role:save.role,rule:m.rule},0,null)
  this.m=m;this.dark=!!m.dark;this.key=key;this.save=save;this.tale=this;this.phase=0;this.since=0;this.over=0;this.coming=95
  this.target=m.target;this.limit=m.limit;this.done=0;this.read=[]
  local.me.code=save.name;this.places=this.map.zones.map(p=>({...p,owner:-1,meter:0,seconds:0,contested:false,inside:[[],[]]}))
  if(key==='home'){this.hops=rendezvous(this)}
  for(const [i,q] of [...m.allies.entries()])this.post(this.controllers[1+i],q)
  for(const [i,q] of m.foes.entries())this.post(this.controllers[m.a+i],q)
  if(m.start)this.time=m.start
  if(this.raid)this.nerve=[150,1e9]
  if(m.halls){
   for(const q of this.relays)q.ready=1e9
   this.read=m.halls.map(n=>{const q=this.relays.find(r=>r.name===n);q.ready=0;return Object.assign(q,{done:false,meter:0})})
  }
  this.refreshTargets();this.refresh(true)
 }
 post(c,q){
  c.who=q;if(q.role!==undefined)c.fit(q.role);if(q.wear)c.me.wear=q.wear;if(q.name)c.me.code=q.name;this.revive(c,true)
  if(q.hidden)this.bench(c);if(q.hall)this.sentry(c,q.hall)
 }
 bench(c){Object.assign(c.me,{hp:0,dead:99,wait:1e9});c.foot=false}
 revive(c,first=false){super.revive(c,first);const q=c.who,k=this.save?.easy?.6:.8;if(q?.name)c.me.bailed=true;if(q)c.me.max=c.me.hp=Math.round((q.hp||c.suit.hp)*(c.me.side===this.side||q.name?1:k)*(q.ace||q.boss?this.save.easy?.75:1:1))}
 foe(name){return this.controllers.find(c=>c.me.side!==this.side&&c.who?.name===name)}
 share(i){return Math.min(100,Math.floor(this.score[i]/(this.target*(i===this.side?1:1.2))*100+1e-6))}
 // A guard on foot by the console on the top floor.
 sentry(c,hall){
  const q=this.map.relays.find(r=>r.name===hall),s=this.site;this.bench(c);let best=null
  for(let r=7;r>=2.5&&!best;r-=.75)for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r,y=s.floor(x,z,q.y+.6)
   if(Math.abs(y-q.y)<.3&&s.vacant(x,y,z,.5,1.9)&&this.local.clear(v(x,y+1.6,z),v(q.x,q.y+1.6,q.z),true)){best=v(x,y,z);break}
  }
  onFoot(c,best||v(q.x+1.2,q.y,q.z),0);const p=c.pilot;Object.assign(p,{side:c.me.side,id:c.me.id,code:'歩哨',grace:0,rest:Math.atan2(p.p.x-q.x,p.p.z-q.z)+Math.PI,home:p.p.clone(),mark:null,look:0,shootAt:0});p.yaw=p.rest;if(p.weapon)switchSidearm(c,0)
 }
 // Every enemy guard watches, turns to a shot fired near by, and shoots in short bursts.
 watch(c){
  const p=c.pilot,t=this.time
  if(!(p.look>t)){
   p.look=t+.14;p.mark=null;let near=52
   for(const r of this.teams[1-c.me.side]){const k=this.controllers[r.id],u=k.pilot;if(!k.foot||!u.hp||Math.abs(u.p.y-p.p.y)>2.4)continue;const d=distance(u.p,p.p),ahead=Math.abs(turn(Math.atan2(p.p.x-u.p.x,p.p.z-u.p.z)-p.yaw))<1.25;if(d<40&&t-r.fired<.5)p.rest=Math.atan2(p.p.x-u.p.x,p.p.z-u.p.z);if(d<near&&(ahead||d<3)&&this.sighted(p,u)){near=d;p.mark=u}}
  }
  const u=p.mark?.hp?p.mark:null;let yaw=p.rest+Math.sin(t*.7+c.me.id)*.95,lift=-.02,fire=false
  if(u){
   const d=Math.max(1,distance(u.p,p.p)),k=this.save.easy?.05:.032,x=u.p.x+Math.sin(t*2.1+c.me.id)*d*k-p.p.x,z=u.p.z+Math.cos(t*1.6+c.me.id)*d*k-p.p.z;yaw=Math.atan2(-x,-z);lift=Math.atan2(u.p.y+1.05-p.p.y-1.61,d)
   if(p.seen!==u){p.seen=u;p.shootAt=t+(this.save.easy?.95:.62)}fire=t>p.shootAt&&Math.abs(turn(yaw-p.yaw))<.09&&(t+c.me.id*.31)%1.5<.5
  }else p.seen=null
  return {x:0,z:0,yaw:clamp(turn(yaw-p.yaw)*(u?6:2),-1,1),pitch:clamp((lift-p.pitch)*7,-1,1),boost:false,fire}
 }
 choose(m){
  if(this.raid&&this.m&&m.side!==this.side){super.choose(m);if(m.index!==0||this.time<110){m.job='guard';m.running=false;return m.side}}
  return super.choose(m)
 }
 // The other side aims a little worse than in an ordinary match.
 think(c){super.think(c);if(this.hunt&&this.key==='home')this.besiege(c);if(this.m&&c.me.side!==this.side)c.error.multiplyScalar(this.save.easy?1.9:c.who?.name?1.15:1.4)}
 // Whoever hides inside the building is waited for at a door, not from its roof.
 besiege(c){
  const m=c.me,k=this.controllers[m.prey],v1=this.map.vaults[1];if(!k?.foot||where(v1,k.pilot.p)<0||c.fireTarget)return
  const g=this.map.parks[1].reduce((a,p)=>distance(p,k.pilot.p)<distance(a,k.pilot.p)?p:a),d=distance(m.p,g),to=d<9?g:this.routes.toward(m.p,g);m.steer=d<9?v():v(to.x-m.p.x,0,to.z-m.p.z).normalize();m.waypoint=v(to.x,0,to.z);m.burn=0;m.air=false;m.head=d<9?Math.atan2(m.p.x-v1.x,m.p.z-v1.z):Math.atan2(m.p.x-to.x,m.p.z-to.z)
 }
 // On foot when the work inside is done: out by the nearest door and back into a machine.
 retreat(c){
  const m=c.me,p=c.pilot,q=this.map.vaults[1-m.side],here=where(q,p.p);let go
  if(here>=0){const way=DOORS.map((_,n)=>(steps(gateKey(n)).get(here)??99)*4+(m.hp?distance(gate(q,n,3),m.p):0));go=guide(q,p.p,-1-way.indexOf(Math.min(...way)),(a,z)=>this.local.clear(v(a.x,a.y+1.2,a.z),v(z.x,Math.max(z.y,a.y-3)+1.2,z.z),true))}
  else{if(this.canBoard(c)||canRecall(this,c)){this.transfer(c);m.nextThink=0;return quiet}if(!m.hp)return this.hunting(()=>super.botInput(c,0));go=distance(p.p,m.p)>60?this.routes.toward(p.p,m.p):m.p}
  const yaw=Math.atan2(p.p.x-go.x,p.p.z-go.z),d=turn(yaw-p.yaw);return {x:0,z:Math.abs(d)<.9?-1:0,yaw:clamp(d*6,-1,1),pitch:clamp(-p.pitch*4,-1,1),boost:false,fire:false}
 }
 // Once the doors of the shelter are open everybody hunts instead of guarding.
 hunting(f){const z=this.zones;this.raid=false;this.hunt=true;this.zones=this.places;try{return f()}finally{this.raid=true;this.hunt=false;this.zones=z}}
 botInput(c,dt){
  const q=c.who,m=c.me,t=this.time
  if(c.down)return quiet
  if(q?.hall&&c.foot)return this.watch(c)
  if(c.away){m.air=m.energy>8;m.cloaked=true;m.energy=Math.max(m.energy,30);return {...quiet,z:-1,boost:true,yaw:clamp(turn(c.away-m.yaw)*4,-1,1)}}
  const late=this.key==='home'&&this.phase>0,input=late?c.foot?this.retreat(c):this.hunting(()=>super.botInput(c,dt)):super.botInput(c,dt)
  // The black machine fades from sight when it has been hit and turns up somewhere else.
  if(q?.ace&&m.hp>0&&!c.foot&&t-m.hurt<.4&&!m.cloaked&&m.energy>62&&t>(c.fadeAt||0)&&m.hp<m.max*.8){c.guard();c.fadeAt=t+17;const l=this.map.perches.flat().filter(p=>p!==m.post&&distance(p,m.p)<330);if(l.length){m.post=l[Math.floor(this.random()*l.length)];m.postAt=t}}
  return input
 }
 damage(c,victim,damage,pos,dir){
  const t=this.controllers[victim.id],q=t?.who
  if(t===this.local&&c.me.side!==this.side)damage=Math.max(1,Math.round(damage*(this.save.easy?.4:.72)))
  // The one to be dealt with is the player's affair more than the wingmen's.
  if((q?.ace||q?.boss)&&t.me.side!==this.side&&c!==this.local){const floor=this.save.easy?1:t.me.max*.12;damage=Math.min(Math.max(1,Math.round(damage*.45)),Math.floor((victim.hp-floor)/1.26));if(damage<=0)return}
  if(t?.down||t?.away)return
  // Those who are to be brought home are stopped, not shot down.
  if(q?.name==='クロハ'&&t.me.side!==this.side&&!victim.pilot){
   const floor=this.key==='city'?t.me.max*.42:1;if(victim.hp-damage*1.25<=floor){damage=Math.max(0,Math.floor((victim.hp-floor)/1.26));if(damage>0)super.damage(c,victim,damage,pos,dir);t.beaten=true;return}
  }
  super.damage(c,victim,damage,pos,dir)
 }
 near(r){const p=this.local.actor.p;return this.read.some(q=>!q.done&&distance(p,q)<r)}
 // Somewhere open, between `a` and `b` metres from the player, towards where the enemy comes from.
 arrive(c,a,b){
  const m=c.me,p=this.local.actor.p,h=this.map.bases[m.side],f=this.routes.flow,to=Math.atan2(h.x-p.x,h.z-p.z),cost=f.to(this.map.raid?this.map.parks.flat()[0]:this.map.zones[1]);let best=null
  for(let i=0;i<26&&!best;i++){const w=to+(i%2?1:-1)*Math.ceil(i/2)*.22,r=a+(b-a)*((i*7)%5)/4,k=f.open(p.x+Math.sin(w)*r,p.z+Math.cos(w)*r,cost);if(k<0)continue;const i0=k%f.w,x=f.cx(i0),z=f.cz((k-i0)/f.w);if(Math.hypot(x-p.x,z-p.z)>a*.7)best=[x,f.y[k],z]}
  this.revive(c,true);if(best)m.p.set(best[0],best[1]+.1,best[2]);m.yaw=Math.atan2(m.p.x-p.x,m.p.z-p.z);m.grace=0;m.base=undefined;this.refreshTargets()
 }
 end(win){this.winner=win?this.side:1-this.side;for(const c of this.controllers)c.result=c.me.side===this.winner?'win':'lost'}
 // The pilot climbs out beside the kneeling machine.
 surrender(c){const m=c.me;if(!m.ground||m.air){m.air=false;m.jet=false;return false}const p=m.p.clone().add(v(3.4,0,-5.2).applyAxisAngle(v(0,1,0),m.yaw));p.y=this.site.floor(p.x,p.z,m.p.y+2);onFoot(c,p,m.yaw+.4);c.pilot.grace=m.grace=1e9;c.pilot.side=m.side;c.pilot.id=m.id;m.cloaked=false;m.hp=Math.max(1,m.hp);c.down=true;c.fireTarget=null;this.refreshTargets();return true}
 objectives(dt){
  const {target,limit}=this;this.target=this.limit=Infinity;super.objectives(dt);this.target=target;this.limit=limit
  if(!this.m)return
  const m=this.m,t=this.time
  for(const c of this.controllers){const u=c.me;if(c===this.local||u.hp||c.foot&&c.pilot.hp>0){c.gone=false;continue}if(c.gone)continue;c.gone=true;if(c.who?.once||c.who?.hidden)u.wait=1e9;else if(c.who?.back)u.wait=c.who.back}
  if(this.over){if((this.over-=dt)<=0)this.end(true);return}
  if(this[this.key+'Step'](dt))return
  if(m.lives&&down(this)>=m.lives||t>=limit){if(m.rule==='control'&&down(this)<(m.lives||99)&&this.score[this.side]>this.score[1-this.side])this.end(true);else this.end(false)}
 }
 straitStep(){if(this.share(0)>=100){this.over=1.2;return true}if(this.share(1)>=100){this.end(false);return true}}
 cityStep(dt){
  const p=this.local.pilot
  if(this.phase===0){
   for(const q of this.read){
    q.meter=q.done?1:q.span||0;if(q.done)continue
    const by=this.controllers.find(c=>c.foot&&c.me.side===this.side&&c.pilot.hp>0&&c.pilot.ground&&Math.abs(c.pilot.p.y-q.y)<1.3&&distance(c.pilot.p,q)<NEAR&&this.time-c.me.fired>.4)
    q.span=by?Math.min(1,(q.span||0)+dt/READ):Math.max(0,(q.span||0)-dt*.1);q.meter=q.span
    if(q.span>=1){q.done=true;q.ready=1e9;this.done++;p.hp=p.max;p.mag=[30,2];this.local.emit('ready');this.local.emit('status',q.name+' の記録を読み取った　'+this.done+' / 3');if(this.done===3){this.phase=1;this.since=this.time;this.call('クロハ')}}
   }
   return
  }
  const c=this.foe('クロハ'),mine=this.local.me.hp>0&&!this.local.foot
  if(this.phase===1){this.duel=(this.duel||0)+(mine?dt:dt*.25);if(c.beaten||this.duel>95){this.phase=2;const h=this.map.bases[c.me.side];c.away=Math.atan2(c.me.p.x-h.x,c.me.p.z-h.z);this.over=9}}
 }
 call(name){const q=name==='クロハ'?{...KUROHA,hp:900,ace:true,once:true}:null,c=name==='クロハ'?this.controllers[this.m.a]:this.foe(name);if(q){c.who=q;c.fit(q.role);c.me.wear=q.wear;c.me.code=q.name}else c.who={...c.who,hidden:false};c.foot=false;c.gone=false;this.arrive(c,name==='クロハ'?150:120,name==='クロハ'?230:190)}
 vaultStep(){if(this.score[this.side]>=100){this.over=1.4;return true}}
 peakStep(){
  const c=this.foe('クロハ');if(this.phase===0&&c.beaten&&this.surrender(c)){this.phase=1;this.over=10.5;for(const k of this.controllers)if(k.me.side!==this.side&&k!==c){const h=this.map.bases[k.me.side];k.away=Math.atan2(k.me.p.x-h.x,k.me.p.z-h.z)}return true}
 }
 homeStep(dt){
  if(this.phase===0){if(this.score[this.side]>=100){this.phase=1;this.since=this.time;this.call('ガラン');for(const c of this.controllers)if(c.bot&&!c.foot)c.me.nextThink=0}return}
  this.coming=Math.max(0,this.coming-dt);this.ship=vessel(1-this.coming/95)
  if(!this.foe('ガラン').me.hp){this.phase=2;this.over=9;for(const k of this.controllers)if(k.me.side!==this.side&&k.me.hp){const h=this.map.bases[k.me.side];k.away=Math.atan2(k.me.p.x-h.x,k.me.p.z-h.z)}return true}
 }
 // ---- what the signs over the picture say (squad.js)
 points(i){return this.m.points(this,i)}
 word(bearing){
  const a=this.local.actor
  if(this.key==='city'){
   if(this.phase===0){const l=this.read.filter(q=>!q.done).sort((x,y)=>distance(a.p,x)-distance(a.p,y)),q=l[0];return q?q.name+'　'+bearing(q):''}
   if(this.phase===1)return this.local.foot&&this.local.me.hp?'機体へ戻れ　'+bearing(this.local.me.p):'クロハを退けろ　'+bearing(this.foe('クロハ').me.p)
   return this.phase>1?'記録を持って帰る':''
  }
  if(this.key==='peak')return this.phase?'クロハを連れて帰る':'クロハ　'+(this.seen.has(this.foe('クロハ').me)?bearing(this.foe('クロハ').me.p):'姿が見えない')
  if(this.key==='home'&&this.phase===1)return this.local.foot?'保管庫を出て、ガランを止めろ':'ガラン　'+bearing(this.foe('ガラン').me.p)
  if(this.key==='home'&&this.phase>1)return '全員で、帰る'
  return ''
 }
 // A few words in place of the ones for an ordinary match.
 state(was){
  const c=this.local
  if(this.key==='city'){const q=this.read.find(q=>!q.done&&c.foot&&Math.abs(q.y-c.pilot.p.y)<1.5&&distance(c.pilot.p,q)<4);if(q)return q.span>0&&distance(c.pilot.p,q)<NEAR?'読み取り中　'+Math.floor(q.span*100)+'%　動かずに待て':'もう一歩、端末に近づこう';if(this.phase===0&&!c.foot&&this.near(75)&&c.me.hp)return c.me.ground&&!c.me.air?'降機して中へ':'着地して降機'}
  if(this.key==='city'&&/監視端末/.test(was))return this.read.some(q=>q.done&&distance(c.pilot.p,q)<4)?'この記録は読み取った':''
  if(this.phase===0&&this.key==='home')return was.replace('データ奪取中','隔壁を解錠中')
  if(/失点/.test(was))return '大破寸前　着地して降りれば助かる'
  return was
 }
 // Places worth a sign in the picture.
 marks(){
  if(this.key!=='city'||this.phase||this.local.foot&&this.near(26))return []
  return this.read.filter(q=>!q.done).map(q=>{const h=this.map.halls.find(h=>h.name===q.name);return {p:v(h.x,h.top+7,h.z),text:q.name+'　'+Math.round(distance(this.local.actor.p,h))+' m'}})
 }
 verdict(win){return win?this.m.win:this.m.lives&&down(this)>=this.m.lives?'予備の機体を使いきった':this.key==='strait'&&this.time<this.limit?this.m.lost:this.m.lost}
}
export {alive,suits}
// The way of the carrier: out of the haze behind our own lines, down to a halt over the shelter.
function vessel(k){const e=k*k*(3-2*k),q=1-(1-k)**2;return {x:210*(1-e)-96,y:420-238*e,z:1120-1060*q,yaw:.34-.62*e}}
// ---- voices ------------------------------------------------------------------------------------------
// Watches a sortie and lets people speak when something happens. Everything is said once.
export class Voices{
 constructor(key,c,save,show){this.l=MISSIONS[key].radio.map(q=>({...q}));this.key=key;this.c=c;this.save=save;this.show=show;this.q=[];this.left=0;this.t=0;this.mode='';this.pause=0}
 step(dt,mode){
  if(mode!==this.mode){this.mode=mode;this.t=0}this.t+=dt;const b=this.c.battle,x={b,c:this.c,t:this.t,mode,win:b?b.over>0||b.winner===b.side:this.c.result==='win'}
  for(const q of this.l)if(!q.done){let yes=false;try{yes=q.when(x)}catch{}if(yes){q.done=true;this.q.push(...q.say)}}
  if(this.left>0){if((this.left-=dt)<=0){this.show(null);this.pause=.28}return}
  if(this.pause>0){this.pause-=dt;return}
  const n=this.q.shift();if(!n)return
  const text=n[1].replaceAll('%N',this.save.name);this.left=1.35+text.length*.092/(this.q.length>3?1.35:1);this.show(n[0]==='*'?this.save.name:n[0],text,n[2]||{},n[0]==='*')
 }
 clear(){this.q=[];this.left=0;this.show(null)}
}
