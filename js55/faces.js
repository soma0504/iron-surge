// Portraits of those who speak from afar, cut from one picture (faces.webp, eight in a row).
const ORDER=['ナガレ','サエキ','モリ','タケ','イト','トド','ジン','ロク','クロハ','ガラン','ハマ','ミオ','ゴウ','ナギ','オノ','キリ']
const FOE=new Set(['ガラン'])
export function face(el,who){const i=ORDER.indexOf(who);el.hidden=i<0;if(i<0)return;el.style.backgroundPosition=`${(i%8)/7*100}% ${Math.floor(i/8)*100}%`;el.classList.toggle('foe',FOE.has(who))}
export {ORDER}
