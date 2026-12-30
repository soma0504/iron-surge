// A voice in the headset: who speaks, a small portrait, and the words, at the side of the picture.
import {face} from './faces.js'
import {aboard} from './sound.js'
export function headset(parent){
 const el=document.createElement('div');el.id='radioLine';el.setAttribute('role','status');el.innerHTML='<i class="face"></i><b></b><p></p>';parent.append(el);const [img,name,words]=el.children
 return {
  say(who,text,o={}){
   if(who===null||who===undefined){el.classList.remove('on');return}
   name.textContent=who;name.hidden=!who;words.textContent=text;face(img,who);el.className='on'+(o.foe?' foe':'')+(img.hidden?' plain':'');aboard(o.noise?'noise':'radio')
  },
  clear(){el.className=''}
 }
}
