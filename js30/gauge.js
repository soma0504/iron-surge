// What does a frame cost on this very device? Phones do not say, so every part of a frame is drawn many
// times over and the extra time is shared out. The card is kept busy meanwhile: a card that is allowed to
// rest between two frames slows its clock down, and then every number looks alike.
import {T} from './parts.js'
import {G,publish} from './gfx.js'
const wait=ms=>new Promise(f=>setTimeout(f,ms))
const turn=()=>new Promise(f=>requestAnimationFrame(f))
export async function measure(game,s,ui,say){
 const R=game.renderer,P=R.pipe,gl=R.getContext(),px=new Uint8Array(4),scene=game.pit.rig.parent,out=[]
 if(!P||!P.main)return null
 game.ahead(false)
 const settle=()=>{R.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)},frame=n=>{for(let i=0;i<n;i++)game.draw(s,1/60)}
 // Beats of the screen while nothing is drawn: 60 a second, or 30 when the phone saves power.
 for(let i=0;i<4;i++)await turn();let t0=performance.now();for(let i=0;i<30;i++)await turn();const beat=30000/(performance.now()-t0)
 const time=(run,warm=3)=>{frame(warm);settle();t0=performance.now();run();settle();return performance.now()-t0}
 const row=async(name,job)=>{say(name);await wait(20);const ms=await job();out.push([name,ms]);return ms}
 const plain=await row('全部',()=>time(()=>frame(8))/8),info={...R.info.render}
 // The same while the view turns: the last picture has to be moved along, and everything smears.
 await row('全部 視点を回す',()=>time(()=>{for(let i=0;i<8;i++){const e=P.prevVP.elements;for(let c=0;c<16;c+=4)e[c]+=.05*e[c+3];frame(1)}})/8)
 // How long the page and the driver need to take the orders in, without waiting for the picture.
 await row('命令の処理',()=>{frame(2);settle();t0=performance.now();frame(5);gl.getError();return (performance.now()-t0)/5})
 const n=Math.max(2,Math.min(14,Math.round(420/plain))),names=new Map(),scrap=new T.WebGLRenderTarget(2,2,{depthBuffer:false}),black=[0,0,0,0];for(const k in P)if(P[k]?.isMaterial)names.set(P[k],k)
 const render=R.render,shade=P.shade;let hit=null,args=null
 // The same pass again, `n` times, each time into a target that was put aside in between, as in real use.
 const again=(to,main,go)=>{for(let i=0;i<n;i++){R.setRenderTarget(scrap);R.clear(true,false,false);R.setRenderTarget(to);if(main)R.clear(true,true,false);else if(to)gl.clearBufferfv(gl.COLOR,0,black);go()}}
 R.render=function(a,b){render.call(R,a,b);if(!hit)return;const main=a===scene,k=main?'main':a===P.front?'front':names.get(a.children[0]?.material);if(hit(k))again(R.getRenderTarget(),main,()=>render.call(R,a,b))}
 P.shade=function(...a){args=a;return shade.apply(P,a)}
 const part=(name,list)=>row(name,()=>{const base=time(()=>frame(2));hit=k=>list.includes(k);const all=time(()=>frame(2));hit=null;return Math.max(0,all-base)/2/n})
 // Only some of the things in the picture: the layers of all others are put away for a moment. Drawn
 // into a `tiny` corner, only the work on their corners is left.
 const only=(name,keep,tiny,way)=>row(name,()=>{
  const masks=new Map(),hide=()=>{for(const o of scene.children)if(!o.isLight)o.traverse(q=>{if((q.isMesh||q.isSprite||q.isPoints||q.isLine)&&!keep(q)){masks.set(q,q.layers.mask);q.layers.mask=0}})},show=()=>{for(const [q,m] of masks)q.layers.mask=m;masks.clear()}
  const base=time(()=>frame(2)),old=again;hit=k=>k==='main';const r=R.render;R.render=function(a,b){if(a!==scene)return render.call(R,a,b);render.call(R,a,b);const to=R.getRenderTarget(),v=to.viewport.clone();hide();if(tiny)to.viewport.set(0,0,16,8);way?.(true,b);try{old(to,true,()=>render.call(R,a,b))}finally{way?.(false,b);to.viewport.copy(v);R.setRenderTarget(to);show()}}
  const all=time(()=>frame(2));hit=null;R.render=r;return Math.max(0,all-base)/2/n})
 const box=async(name,list)=>row(name,()=>{
  frame(2);if(!args)return 0;settle();t0=performance.now();settle();const idle=performance.now()-t0,N=n*2
  t0=performance.now();for(let i=0;i<N;i++)for(const k of list){for(const [j,l] of P.lamps.entries())l.userData.age=j===k?99:0;R.setRenderTarget(scrap);R.clear(true,false,false);shade.apply(P,args)}
  settle();return Math.max(0,performance.now()-t0-idle)/N/list.length})
 try{
  await box('影 近く',[0]);await box('影 遠く',[1,2])
  await only('景色',o=>o.userData.scenery);await only('景色 点なし',o=>o.userData.scenery,true)
  // What the shadows and the slanted reading of the tiles cost: the same scenery without them.
  await only('景色 影なし',o=>o.userData.scenery,false,(on,cam)=>{G.gOn.value.y=on?0:1;publish(gl,cam)})
  const flat=gl.createSampler();for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.samplerParameteri(flat,k,v)
  await only('景色 質感あらめ',o=>o.userData.scenery,false,on=>{for(let i=0;i<4;i++)gl.bindSampler(i,on?flat:null)});gl.deleteSampler(flat)
  await only('機体と操縦席',o=>!o.userData.scenery)
  await part('陰り',['ao','aoSoft']);await part('光の筋',['shaft']);await part('反射',['copy','ssr','ssrSoft']);await part('重ね合わせ',['taa'])
  await part('計器',['front']);await part('にじみとぶれ',['tile','tile2','wide','down','down1','upm','flare','meter']);await part('仕上げ',['film','print'])
  // As in play: a frame for every beat of the screen, once drawn within the beat and once ahead of it.
  // The numbers are the gaps from one picture to the next.
  const ring=new MessageChannel(),after=()=>new Promise(f=>{ring.port1.onmessage=f;ring.port2.postMessage(0)})
  const beats=(name,ahead)=>row(name,async()=>{settle();let from=0;for(let i=0;i<100;i++){await turn();if(i===40)from=performance.now();if(ahead){game.show();await after()}game.ahead(ahead);frame(1)}await turn();return (performance.now()-from)/60})
  await beats('間隔 その場',false);await beats('間隔 先回り',true);game.show();game.ahead(false)
 }finally{delete R.render;if(R.render!==render)R.render=render;delete P.shade;scrap.dispose()}
 P.cut=true;game.draw(s,1/60)
 const x=gl.getExtension('WEBGL_debug_renderer_info'),ios=/OS (\d+)[_.](\d+)/.exec(navigator.userAgent)
 return {rows:out.map(([n,m])=>[n,m.toFixed(1)]),plain,beat:Math.round(beat),note:[ios?'iOS '+ios[1]+'.'+ios[2]:navigator.platform,x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0,40):'',R.domElement.width+'×'+R.domElement.height+' → '+P.W+'×'+P.H+' → '+P.w+'×'+P.h,info.calls+' 回 / '+Math.round(info.triangles/1000)+'千面'].filter(Boolean)}
}
