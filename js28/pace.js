// Even motion. Two things make a picture stutter although the machine is fast enough: a clock that only
// counts whole milliseconds, and a quality setting that sits just above what the device can hold.
const BEAT=1/60
// Phones report 16, 17, 17 milliseconds for three equal frames. Taken at their word the world would
// move one, two and three steps in turn. So a gap that is close to a whole number of screen beats counts
// as exactly that, and what is lost or won on the way is paid back in single steps.
export class Beat{
 constructor(){this.owed=0}
 reset(){this.owed=0}
 step(raw){
  const n=Math.round(raw/BEAT);if(n<1||n>6||Math.abs(raw-n*BEAT)>.0031){return raw}
  let dt=n*BEAT;this.owed+=raw-dt
  if(Math.abs(this.owed)>.0125){const k=Math.sign(this.owed)/120;dt+=k;this.owed-=k}
  return dt
 }
}
const KEY='is07-pace',LOW=.4
// Watches for frames that come late and moves the size at which the world is drawn. Such a step costs
// nothing (Pipeline.fit), so a burst of fire or a crowd of machines is answered within a few frames, and
// the full size comes back as soon as the moment has passed. The size that held is remembered for each
// setting, and the next battle starts with it.
// Where not even the least size holds sixty frames, the gaps between frames jump between one, two and three
// beats, and that is what the eye calls stutter. Then every second beat gets a frame, each as long as the
// other, and the time won goes into a fuller picture. The next battle may try for sixty again.
export class Pace{
 constructor(){
  // Notes of older releases are let go: a frame costs less now, and they would hold the picture down.
  this.saved={v:6};try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o?.v===6)this.saved=o}catch(e){}
  this.key='';this.half={};this.even=0;this.again=false;this.use('auto',.95,1.06)
 }
 // The setting in force: its usual size, the largest one that makes sense, the least it may settle at, and
 // how far it may dip below that for the length of a burst. Returns the size to start with.
 use(key,usual,most,least=LOW,dip=least){
  if(this.key===key&&this.most===most)return this.q
  this.usual=usual
  const q=+this.saved[key];this.key=key;this.most=most;this.least=least;this.dip=dip;this.q=this.sure=Math.max(least,Math.min(most,q>0?q:usual))
  this.back=1.5;this.up=6;this.fails=0;this.trial=0;this.slow=false;this.hold=0;this.rose=9;this.mean=1/60;this.rate=0;this.from=0;this.drip=this.check=null;this.clear();return this.q
 }
 clear(){this.heat=this.calm=this.need=0;this.need=this.back;this.skip=10;this.n=this.late=0}
 keep(){this.saved[this.key]=+this.sure.toFixed(3);try{localStorage.setItem(KEY,JSON.stringify(this.saved))}catch(e){}}
 // One frame of `raw` seconds, at the time `now`. Returns the new size, or 0 if it stays.
 frame(raw,now){
  if(raw>.4){this.clear();return 0}
  if(this.skip>0){this.skip--;return 0}
  const beat=this.slow?1/30:1/60,miss=raw>beat*1.45?Math.min(2,Math.round(raw/beat)-1):0,was=this.q
  this.heat=this.heat*.93+miss;this.mean+=(raw-this.mean)*.05;this.rose+=raw;this.calm=this.heat>1.5?0:this.calm+raw;this.n++;if(miss)this.late++
  this.rate+=((miss?1:0)-this.rate)*.003
  if(!this.slow&&this.q<=this.dip*1.02&&this.rate>.12){this.steady(now);return this.q}
  // It may have been one long blast only. Once in a battle sixty gets a second chance.
  if(this.slow&&this.half[this.key]?.on){this.even=miss?0:this.even+raw;if(this.even>25&&!this.again){this.again=true;this.slow=false;this.rate=0;this.mean=1/60;this.q=this.sure=this.least;this.up=6;this.clear();return this.q}}
  // The full size came back because less had not helped. If it now runs worse after all, that was wrong.
  if(this.check&&--this.check.n<=0){const c=this.check;this.check=null;if(this.mean>c.mean*1.1){this.q=c.q;this.sure=Math.max(this.least,c.q);this.hold=0;this.slow=false;this.clear();this.keep();return this.q}}
  if(this.calm>1.5)this.from=0
  if(this.heat>2.3)this.lower(this.heat>3.6?.86:.92,now)
  else{
   if(this.n>=150){this.trickle(this.late/this.n,now);this.n=this.late=0}
   if(this.trial&&(this.trial+=raw)>3){this.trial=0;this.sure=this.q;this.up=Math.max(6,this.up*.7);this.keep()}
   if(this.calm>this.need&&!this.trial){
    if(this.q<this.sure*.995){this.q=Math.min(this.sure,this.q*1.05);this.need=.3;this.calm=0;this.rose=0;if(this.q===this.sure){this.need=this.up;this.fails=0;this.back=1.5}}
    else if(this.need<this.up)this.need=this.up
    else if(this.q<this.most*.995){this.q=Math.min(this.most,this.q*1.04);this.trial=1e-6;this.calm=0;this.rose=0}
    else this.calm=0
   }
  }
  return this.q===was?0:this.q
 }
 // Thirty even frames instead of an uneven number.
 steady(now){
  this.slow=true;this.rate=this.even=0;this.mean=1/30;this.q=this.sure=Math.max(this.least,this.usual);this.trial=this.from=0;this.drip=this.check=null;this.up=6;this.back=1.5;this.fails=0;this.hold=now+400;this.clear()
  const h=this.half[this.key]??={n:0};h.on=true
 }
 // A new battle: sixty again, but ever more rarely where it has failed before.
 begin(){
  const h=this.half[this.key];if(!h?.on)return false
  h.n++;const again=Math.log2(h.n+1)%1===0;if(again===!this.slow)return false
  if(again){this.slow=false;this.q=this.sure=Math.max(this.least,this.usual)}else{this.slow=true;this.q=this.sure=Math.max(this.least,this.usual)}
  this.rate=this.even=0;this.again=this.slow;this.mean=this.slow?1/30:1/60;this.clear();return true
 }
 lower(k,now){
  this.heat*=.3;this.calm=0;this.need=this.back
  if(now<this.hold)return
  if(this.rose<2.5){ // the last step up did not hold: wait longer before the next one
   if(this.trial){this.trial=0;this.q=this.sure;this.up=Math.min(90,this.up*2);this.skip=3;this.rose=9;return}
   this.need=this.back=Math.min(12,this.back*2);if(++this.fails>2){this.fails=0;this.sure=Math.max(this.least,this.q);this.keep()}
  }
  this.rose=9
  if(!this.from){this.from=this.q;this.then=this.mean;this.wait=30}
  if(this.q<this.from*.68||this.q<=this.dip*1.001){
   // Already at the bottom when the trouble began: nothing was given up, so nothing can be learnt from it.
   if(this.from<=this.dip*1.001){this.from=0;this.hold=now+8000;return}
   if(this.wait-->0){this.heat=2;return} // give the average a moment to follow
   // Much less is drawn and it is no faster: something else holds the game up. Back to the full size.
   if(this.mean>this.then*(1-.2*(1-(this.q/this.from)**2))){if(!this.slow&&this.mean>.0185&&!(this.mean>.0315&&this.mean<.0365)){this.steady(now);return}this.check={n:70,q:this.q,mean:this.mean};this.q=this.sure=Math.max(this.from,this.sure);this.hold=now+40000;this.slow=this.mean>.0315&&this.mean<.0365;this.from=0;this.clear();return}
   this.from=0;if(this.q<=this.dip*1.001){this.hold=now+8000;this.sure=this.least;this.keep();return}
   return
  }
  this.q=Math.max(this.dip,this.q*k);this.skip=3
 }
 // A frame lost here and there is no burst, yet it shows. Come down a little, as long as that helps.
 trickle(rate,now){
  if(rate<.035||now<this.hold){if(rate<.02)this.drip=null;return}
  const d=this.drip??={q:this.sure,rate,count:0}
  if(d.count>=3&&rate>d.rate*.75){this.q=this.sure=d.q;this.hold=now+40000;this.drip=null;this.keep();return}
  if(d.count>=3){d.count=0;d.rate=rate;d.q=this.sure}
  d.count++;this.trial=0;this.sure=Math.max(this.least,Math.min(this.sure,this.q)*.95);this.q=Math.min(this.q,this.sure);this.up=Math.min(90,this.up*1.5);this.keep()
 }
}

// Is drawing ahead worth it on this device? In the first battle of a setting both ways take turns for a
// moment, and the one with the shorter gap between frames stays. Ahead costs one frame of delay, so where
// the plain way holds sixty by itself, it wins.
const LEAD='is07-lead'
export class Lead{
 constructor(){this.saved={v:1};try{const o=JSON.parse(localStorage.getItem(LEAD)||'null');if(o?.v===1)this.saved=o}catch(e){}this.n=0;this.key='';this.sum=[[0,0],[0,0]]}
 get testing(){return this.n>0}
 on(key){return this.testing?this.way===1:this.saved[key]?.on??true}
 // One frame of battle. While the trial runs, it returns true and the size of the picture stays.
 watch(raw,key,pace){
  const got=this.saved[key]
  if(got){ // Sixty by itself in a quiet moment, but not in the heat of battle: then ahead after all.
   if(!got.on&&pace.q<=pace.dip*1.02){got.on=true;this.keep()}
   return false
  }
  if(raw>.25||this.key!==key){this.key=key;this.n=0;this.wait=45;this.sum=[[0,0],[0,0]];return false}
  if(this.wait>0){this.wait--;return false}
  // Four turns of 34 frames, the first ten of each left out: the way before is still in the pipe.
  const turn=Math.floor(this.n/34),at=this.n%34;this.way=turn%2?0:1;if(at>=10){const e=this.sum[this.way];e[0]+=raw;e[1]++}
  if(++this.n>=136){const [plain,ahead]=this.sum.map(e=>e[0]/e[1]);this.saved[key]={on:!(plain<.0178||plain<ahead*.94),plain:+(plain*1e3).toFixed(1),ahead:+(ahead*1e3).toFixed(1)};this.n=0;this.keep();pace.clear()}
  return true
 }
 keep(){try{localStorage.setItem(LEAD,JSON.stringify(this.saved))}catch(e){}}
}
