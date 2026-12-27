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
const KEY='is07-pace',LOW=.46,TOP=1.13
// Watches how many frames come late and moves the drawn size until almost none do. The size that was
// found is remembered, so the next battle starts with it.
export class Pace{
 constructor(){let q=1;try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v===1&&o.q>=LOW&&o.q<=TOP)q=o.q}catch(e){}this.start=q;this.top=9;this.good=0;this.vain=0;this.hold=0;this.fresh=0;this.safe=0;this.tries=0;this.slow=false;this.trail=null;this.clear()}
 clear(){this.n=0;this.late=0;this.sum=0;this.quick=0;this.skip=14}
 keep(q){try{localStorage.setItem(KEY,JSON.stringify({v:1,q:+q.toFixed(3)}))}catch(e){}}
 // One frame of `raw` seconds at size `q`. Returns a new size, or 0.
 frame(raw,q,now){
  if(raw>.4){this.clear();return 0}
  if(this.skip>0){this.skip--;return 0}
  const beat=this.slow?.0333:.01667;this.n++;this.sum+=raw;if(raw>beat*1.45)this.late++;if(raw<.028)this.quick++
  if(this.n<(this.late>14?30:75)&&!(this.sum>2.2&&this.late>5))return 0
  const late=this.late/this.n,fps=this.n/this.sum,quick=this.quick/this.n;this.clear();this.skip=0
  if(this.slow&&quick>.3)this.slow=false
  this.top=Math.min(9,this.top*(1+.0004/(1+2*this.tries)))
  if(late>.09){
   this.good=0
   if(now<this.hold)return 0
   // A step up that did not hold: straight back to the size that did, and no second try for a while.
   if(this.safe&&this.safe<q&&this.fresh>0){const back=this.safe;this.fresh=0;this.top=q;this.tries++;this.trail=null;this.clear();this.keep(back);return back}
   // Did the last step down help? If three in a row did not, drawing less is no use: go back.
   if(this.trail&&late>this.trail.late*.82&&fps<this.trail.fps*1.05)this.vain++;else{this.vain=0;this.from=q}
   if(this.vain>=3||q<=LOW+.001&&this.vain>0){
    const back=this.from||q;this.vain=0;this.trail=null;this.hold=now+40000;this.slow=quick<.04&&fps>27;this.clear();this.keep(back);return back!==q?back:0
   }
   this.top=q
   const next=Math.max(LOW,q*(late<.3?.95:this.vain||fps<27?.82:.89));this.trail={late,fps};if(next>=q)return 0
   this.clear();this.keep(next);return next
  }
  this.trail=null;this.vain=0;this.fresh--;this.good=late<.025?this.good+1:0;if(this.good>=3)this.safe=q
  if(this.good>=7&&q<TOP&&q*1.05<this.top*.985){this.good=3;this.fresh=3;const next=Math.min(TOP,q*1.05);this.clear();this.keep(next);return next}
  return 0
 }
}
