import {suits,roleOf} from './roles.js'
import {foresee} from './parts.js'
import {loadFilm,playFilm,dropFilm} from './sound.js'

export const launchMovie = role => 'movies/'+suits[roleOf(role)].id+(roleOf(role)?'.mp4?v=46':'.mp4?v=50')

// Start in the original sortie tap, even when the engine is still loading.
// The MP4 owns both timing and sound. Each sortie has its own video element.
export function playLaunch(role,sound){
 const overlay=document.getElementById('launchMovie')
 const skip=document.getElementById('skipLaunch')
 const action=document.getElementById('movieAction')
 const hint=document.getElementById('movieStatus')
 const video=document.createElement('video')
 video.playsInline=true
 video.setAttribute('playsinline','')
 video.disablePictureInPicture=true
 video.disableRemotePlayback=true
 video.muted=!sound
 video.preload='auto'
 video.setAttribute('aria-label',suits[roleOf(role)].id+' 発進ムービー')
 overlay.prepend(video)
 overlay.hidden=false
 action.hidden=true
 hint.textContent='映像を読み込み中…'
 let done=false,resolve,stall
 const finished=new Promise(r=>resolve=r)
 function finish(){
  if(done)return
  done=true
  clearTimeout(stall)
  document.removeEventListener('keydown',key)
  document.removeEventListener('visibilitychange',hide)
  overlay.hidden=true
  skip.onclick=action.onclick=null
  video.pause()
  video.removeAttribute('src')
  video.load()
  video.remove()
  resolve()
 }
 function key(e){
  if(e.code==='Escape'||((e.code==='Enter'||e.code==='Space')&&e.target!==action)){
   e.preventDefault()
   if(!e.repeat)finish()
  }
 }
 function hide(){if(document.hidden)finish()}
 function watchdog(){
  clearTimeout(stall)
  if(!done)stall=setTimeout(finish,15000)
 }
 function prompt(){
  if(done)return
  hint.textContent=''
  action.textContent=video.paused?'▶ 再生':'音声をオン'
  action.hidden=!video.paused&&(!video.muted||!sound)
 }
 async function begin(){
  try{
   await video.play()
   if(!done)prompt()
  }catch(error){
   if(done)return
   if(error.name==='NotAllowedError'&&!video.muted){
    video.muted=true
    return begin()
   }
   prompt()
  }
 }
 skip.onclick=finish
 action.onclick=()=>{
  video.muted=!sound
  if(video.paused)begin()
  else prompt()
 }
 document.addEventListener('keydown',key)
 document.addEventListener('visibilitychange',hide)
 video.onended=finish
 video.onerror=finish
 video.onpause=()=>{if(!video.ended)prompt()}
 video.onplaying=()=>{prompt();watchdog()}
 video.ontimeupdate=watchdog
 video.onwaiting=()=>{if(!done)hint.textContent='映像を読み込み中…'}
 video.src=launchMovie(role)
 watchdog()
 begin()
 return {finished,finish}
}

// Can the game draw the film itself? Only the few devices without WebGL 2 still get the recorded one.
let able=null
export function lively(){
 if(able!==null)return able
 try{const gl=document.createElement('canvas').getContext('webgl2');able=!!gl&&!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl?.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){able=false}
 return able
}
// The film as the game draws it: the player's own machine, weapons, suit and cockpit. The curtain is up from
// the first tap; show() plays the film as soon as the engine stands behind it.
export function playLive(sound){
 const overlay=document.getElementById('launchMovie'),skip=document.getElementById('skipLaunch'),action=document.getElementById('movieAction'),hint=document.getElementById('movieStatus')
 let done=false,resolve;const finished=new Promise(r=>resolve=r)
 const veil=c=>{if(overlay.dataset.veil!==c){overlay.dataset.veil=c;overlay.style.background=c}}
 const load=k=>{hint.innerHTML='<b>出撃準備中</b><i style="--k:'+Math.round(k*100)+'%"></i>'}
 overlay.hidden=false;overlay.classList.add('live');action.hidden=true;veil('#000');load(.03);if(sound)loadFilm()
 const key=e=>{if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)finish()}},hide=()=>{if(document.hidden)finish()}
 function finish(){
  if(done)return
  done=true;document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hide);skip.onclick=null
  overlay.hidden=true;overlay.classList.remove('live');overlay.style.background='';delete overlay.dataset.veil;hint.textContent='';dropFilm();resolve()
 }
 skip.onclick=finish;document.addEventListener('keydown',key);document.addEventListener('visibilitychange',hide)
 return {finished,finish,load,get done(){return done},
  // game: the engine; pace: looks after the size of the picture while the film runs.
  async show(game,{role,quality,pace}){
   if(done||!game.film){finish();return}
   try{
    if(!await game.film.open(role,quality,k=>{if(!done)load(.35+.65*k)},()=>!done)){finish();return}
    if(sound)await Promise.race([loadFilm(),new Promise(r=>setTimeout(r,2500))])
    if(done)return
    const total=game.film.total;hint.textContent=''
    await new Promise(end=>{
     let from=0,last=0
     finished.then(end)
     const step=now=>{
      if(done)return
      requestAnimationFrame(step)
      if(last&&now-last<14.5)return
      if(!from){from=now;if(sound)playFilm(()=>(performance.now()-from)/1000)}
      const t=(now-from)/1000,raw=last?(now-last)/1000:1/60;last=now
      if(t>=total){veil('rgb(247,244,240)');finish();return}
      const white=game.film.frame(t,Math.min(.1,raw),quality)
      veil(t<.34?`rgba(0,0,0,${(1-t/.34).toFixed(3)})`:white>0?`rgba(247,244,240,${white.toFixed(3)})`:'transparent')
      if(t>1){const q=pace.frame(raw,now);if(q)game.size(q)}
     }
     requestAnimationFrame(step)
    })
   }catch(e){console.error('film',e)}
   finally{game.film.close(quality);finish()}
  }}
}

// While the player still sets up the battle, the files of the engine are already on their way.
let sentFor=false
export function prepare(bodies=[]){
 if(sentFor||!lively())return
 sentFor=true;foresee(['gun7c','rig4',...suits.map(q=>q.id+'c'),'crew1',...bodies]);for(const f of ['./render.js','./film.js'])import(f).catch(()=>{})
}
