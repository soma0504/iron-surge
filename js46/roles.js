// Stable IDs are shared by the HUD, simulation, rig variants and network peers.
export const suits=[
 {id:'IS-07',name:'VANGUARD',jp:'中距離型',color:'#9cbcff',hp:320,mass:48,boost:44,walk:12.8,height:18.5,eye:15.5,
  slots:[0,1,3],skill:'背中の大砲で撃ち抜き、ライフルで押し込む。',style:'汎用・制圧'},
 {id:'IS-03',name:'BREAKER',jp:'近距離型',color:'#ff8862',hp:385,mass:52,boost:53,walk:14.2,height:17.5,eye:15.2,
  slots:[3,0],skill:'斬ると三連撃、ブースト中か離した直後に斬ると一回転して周りを薙ぐ。離れた敵には散弾砲。',style:'強襲・格闘'},
 {id:'IS-12',name:'WHITEOUT',jp:'遠距離型',color:'#c9d79c',hp:245,mass:39,boost:39,walk:11.7,height:18.2,eye:15.3,
  slots:[2,0],skill:'攻撃を長押しして狙い、離して狙撃。接近されたら二丁拳銃や光学迷彩を使おう。',style:'狙撃・精密射撃'},
 {id:'IS-15',name:'RELAY',jp:'支援型',color:'#79f4d6',hp:300,mass:51,boost:41,walk:12.4,height:18,eye:15.65,
  slots:[0,1,3],skill:'盾を展開し、射撃と加速を止めると、85 m以内の見通せる味方と自機を修理。',style:'修理・護衛'}
]
// The pilot sees what the camera eye in the head sees: height of that eye above the ground.
export const eyeOf=u=>u.pilot?1.61:suits[roleOf(u.role)].eye
export const roleOf=n=>Number.isInteger(n)&&suits[n]?n:0
export const order=[1,0,2,3]
export const weapons=[
 {title:'ASSAULT',jp:'ライフル',rate:.126,heat:6,damage:14,reach:310,speed:298,type:'連射'},
 // The base of the support machine's salvo. IS-07 puts its cannon in this slot.
 {title:'ROCKET',jp:'榴弾',rate:.79,heat:24,damage:64,reach:395,speed:98,type:'直進・爆発'},
 {title:'LONGSHOT',jp:'狙撃銃',rate:1.73,heat:53,damage:155,reach:510,speed:0,type:'長押しで照準・離して発射'},
 {title:'PLASMA',jp:'光刃',rate:.45,heat:7,damage:129,reach:26,speed:0,type:'格闘'}]
// One heavy shell at a time: about what the old grenades did per second, but in single blows.
const cannon={title:'CANNON',jp:'大砲',rate:1.55,heat:45,damage:120,splash:44,reach:430,speed:260,type:'一撃・爆発',heavy:true}
const arsenal=[
 [weapons[0],cannon,weapons[2],weapons[3]],
 [{...weapons[0],title:'BUCKSHOT',jp:'散弾砲',rate:.61,heat:18,damage:14,reach:112,speed:219,type:'7発同時',pellets:7},
  null,null,
  {...weapons[3],title:'TWIN SABRES',jp:'焼き刃',type:'二刀・三連撃',damage:176,rate:1.35,heat:11,reach:31}],
 [{...weapons[0],title:'DUAL',jp:'二丁拳銃',damage:17,reach:156,rate:.14,heat:6,type:'左右交互に連射'},null,weapons[2]],
 [{...weapons[0],title:'PULSE',jp:'パルス銃',damage:12,rate:.138,heat:4,reach:276},
  {...weapons[1],title:'SALVO',jp:'支援弾',rate:.97,reach:340},null,{...weapons[3],damage:101}]]
export const weaponFor=(role,n)=>arsenal[roleOf(role)][n]
export const allowed=(role,n)=>suits[roleOf(role)].slots.includes(n)
export function nextGun(role,n){
 const list=suits[roleOf(role)].slots
 return list[(list.indexOf(n)+1)%list.length]
}
export function chooseGun(role,d){
 if(role===2)return d<=92?0:2
 if(d<=(role===1?28:21))return 3
 if(role===1)return 0
 return d<(role===3?128:155)?0:1
}

// How a round looks on its way (rounds.js), and the clock of a throw in seconds: the hand is at the hip, drawn
// back, lets go, is free to shoot again, is home.
export const LOOK={RIFLE:0,SHOT:1,PISTOL:2,PULSE:3,SHELL:4,SALVO:5,DART:6,DRONE:7,SENSOR:8,RAIL:9,K9:10}
export const TOSS={grab:.20,back:.44,let:.62,free:.98,end:1.18}
