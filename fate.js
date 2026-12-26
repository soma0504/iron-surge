// What fills the screen when the player goes down, and when the match is over.
// Everything here is display: who is out, for how long and who has won is decided elsewhere.
const make=(cls,parent,tag='div')=>{const e=document.createElement(tag);e.className=cls;parent.append(e);return e}
const set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
export function fateScreen(root){
 make('gloom',root);const noise=make('noise',root),cut=make('cut',root)
 const fallen=make('fallen',root),head=make('head',fallen,'b'),what=make('what',fallen,'p'),count=make('count',fallen)
 const label=make('',count,'span'),number=make('',count,'strong'),bar=make('bar',count,'i')
 const verdict=make('verdict',root),slab=make('slab',verdict),small=make('',slab,'small'),word=make('',slab,'b'),why=make('',slab,'p'),score=make('score',verdict),tip=make('tip',verdict,'span')
 // One tile of static, shifted about by the stylesheet.
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),im=g.createImageData(128,128)
 for(let i=0;i<im.data.length;i+=4){const y=i/512|0,k=Math.random()*(y%3?210:255);im.data[i]=k;im.data[i+1]=k*.98;im.data[i+2]=k*.95;im.data[i+3]=Math.random()<.5?0:190}
 g.putImageData(im,0,0);noise.style.backgroundImage='url('+c.toDataURL()+')'
 let timer=0
 const state=(...on)=>{root.className=on.join(' ');root.hidden=!on.length}
 state()
 return {
  // The player's machine, or the pilot on foot, has just been put out of action.
  down({text,by,foot}){
   clearTimeout(timer);set(head,'撃破された');what.replaceChildren(text)
   if(by){const e=document.createElement('em');e.textContent=by;what.append('　',e,' にやられた')}
   state(...foot?['down','foot']:['down'])
  },
  // Seen from outside once the first shock has passed.
  outside(){if(root.classList.contains('down'))root.classList.add('out')},
  wait(left,whole){
   const has=left!=null;count.hidden=!has
   if(!has)return
   set(label,'再出撃まで');set(number,String(Math.max(0,Math.ceil(left))));bar.style.setProperty('--k',Math.max(0,Math.min(1,1-left/whole)))
  },
  // The empty machine is lost while its pilot fights on: a red start, nothing more.
  jolt(){if(root.hidden){state('jolt');timer=setTimeout(()=>state(),700)}},
  // Back in the cockpit: the screens come up out of black.
  up(){state('up');timer=setTimeout(()=>state(),620)},
  // The match is decided. `which` is win or lost; the slab lands a moment later.
  close(which,{line,ours,theirs}){
   clearTimeout(timer)
   set(small,which==='win'?'MISSION COMPLETE':'MISSION FAILED');set(word,which==='win'?'勝利':'敗北');set(why,line)
   score.hidden=ours==null
   if(ours!=null)score.innerHTML='<span>味方 <b>'+ours+'</b></span><i></i><span><b>'+theirs+'</b> 敵</span>'
   set(tip,'タップで結果へ');state('end',which)
  },
  land(){root.classList.add('land')},
  clear(){clearTimeout(timer);state()}
 }
}
