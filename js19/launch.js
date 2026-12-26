import {suits,roleOf} from './roles.js'

export const launchMovie = role => 'movies/'+suits[roleOf(role)].id+'.mp4?v=44'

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
