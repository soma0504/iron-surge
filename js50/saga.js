// What is kept of the story: one automatic record, three made by hand, and which chapters lie open. Everything
// is checked when it is read, so a broken or foreign record can never stop the game.
import {CHAPTERS,ERRANDS,NAMES} from './script.js'
import {roleOf} from './roles.js'
const KEY='is07-saga',SLOTS=3
export const tidyName=s=>[...String(s??'').replace(/[<>&"%\s\u0000-\u001f]/g,'')].slice(0,8).join('')||NAMES
const whole=(n,a,b)=>Math.min(b,Math.max(a,Math.trunc(+n)||0))
export const fresh=(name=NAMES,easy=false,role=0)=>({v:1,name:tidyName(name),ch:0,step:0,role:roleOf(role),easy:!!easy,place:null,flags:{},items:{},time:0,date:Date.now(),tries:0})
export function sound(o){
 if(!o||typeof o!=='object'||o.v!==1)return null
 const ch=whole(o.ch,0,CHAPTERS.length-1),p=o.place,flags={},items={}
 for(const k in o.flags||{})if(/^[a-z]{1,12}$/.test(k))flags[k]=whole(o.flags[k],0,9)
 for(const q of ERRANDS)if(o.items?.[q.id]>0)items[q.id]=whole(o.items[q.id],1,3)
 return {v:1,name:tidyName(o.name),ch,step:whole(o.step,0,CHAPTERS[ch].steps.length),role:roleOf(+o.role),easy:!!o.easy,
  place:p&&typeof p.zone==='string'&&Array.isArray(p.p)&&p.p.length===3&&p.p.every(Number.isFinite)?{zone:p.zone.slice(0,12),p:p.p.map(Number),yaw:+p.yaw||0}:null,flags,items,time:Math.max(0,+o.time||0),date:+o.date||Date.now(),tries:whole(o.tries,0,99)}
}
export class Book{
 constructor(){this.auto=null;this.slots=Array(SLOTS).fill(null);this.open=0;this.done=0;this.kept=true;this.read()}
 read(){try{this.take(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{}}
 take(o){if(!o||o.v!==1)return false;this.auto=sound(o.auto);this.slots=Array.from({length:SLOTS},(_,i)=>sound(o.slots?.[i]));this.open=whole(o.open,0,CHAPTERS.length);this.done=whole(o.done,0,999);return true}
 write(){try{localStorage.setItem(KEY,JSON.stringify(this.plain()));this.kept=true}catch{this.kept=false}return this.kept}
 plain(){return {v:1,auto:this.auto,slots:this.slots,open:this.open,done:this.done}}
 put(i,save){this.slots[i]=structuredClone(save);this.slots[i].date=Date.now();return this.write()}
 drop(i){this.slots[i]=null;this.write()}
 get any(){return !!this.auto||this.slots.some(Boolean)}
 // The records as one line of text, to carry them to another device or to the other edition of the game.
 pack(){const b=new TextEncoder().encode(JSON.stringify(this.plain()));let s='';for(const c of b)s+=String.fromCharCode(c);let k=7;for(const c of b)k=(k*31+c)%46655;return 'IS07-'+k.toString(36).padStart(3,'0')+'-'+btoa(s)}
 unpack(text){
  try{
   const m=/^IS07-([0-9a-z]{3})-([A-Za-z0-9+/=]+)$/.exec(String(text).replace(/\s+/g,''));if(!m)return false
   const b=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));let k=7;for(const c of b)k=(k*31+c)%46655
   if(k.toString(36).padStart(3,'0')!==m[1])return false
   const o=JSON.parse(new TextDecoder().decode(b)),next=new Book.Blank();if(!next.take(o)||!next.any&&!next.open)return false
   this.take(o);return this.write()
  }catch{return false}
 }
}
Book.Blank=class extends Book{read(){}}
// One playing of the story.
export class Tale{
 constructor(book,save){this.book=book;this.save=save;this.since=performance.now();this.kept=save.step}
 get chapter(){return CHAPTERS[this.save.ch]}
 get step(){return this.chapter.steps[this.save.step]}
 clock(){const n=performance.now(),d=(n-this.since)/1000;this.since=n;if(d>0&&d<900)this.save.time+=d}
 // Written down whenever something is finished. `place` says where the player stands aboard.
 keep(place){this.clock();if(place!==undefined)this.save.place=place;this.save.date=Date.now();this.book.auto=structuredClone(this.save);return this.book.write()}
 advance(place){this.save.step++;return this.keep(place)}
 // The chapter is over: the next one lies open. True when that was the last.
 turn(){
  const s=this.save,last=s.ch===CHAPTERS.length-1;this.book.open=Math.max(this.book.open,s.ch+1)
  if(last){this.book.done++;this.book.auto=null;this.clock();this.book.write();return true}
  s.ch++;s.step=0;s.place=null;s.tries=0;this.keep();return false
 }
 say(text){return text.replaceAll('%N',this.save.name)}
}
export const lasted=t=>{const m=Math.floor(t/60);return m<60?m+'分':Math.floor(m/60)+'時間'+String(m%60).padStart(2,'0')+'分'}
export const stamp=t=>{const d=new Date(t),n=x=>String(x).padStart(2,'0');return d.getFullYear()+'/'+n(d.getMonth()+1)+'/'+n(d.getDate())+' '+n(d.getHours())+':'+n(d.getMinutes())}
// What the record is about, in one line: the next thing to do.
export function outlook(save){
 const q=CHAPTERS[save.ch];for(let i=save.step;i<q.steps.length;i++){const s=q.steps[i];if(s.goal)return s.goal;if(s.sortie)return '出撃　'+(ORDERS[s.sortie]||'')}
 return '章の終わり'
}
export const ORDERS={bay:'湾岸基地の防衛',strait:'三点測位',city:'監視端末の読み取り',vault:'保管庫のデータ奪取',peak:'黒い羽との戦い',home:'救出'}
