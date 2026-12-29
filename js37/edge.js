// The heat a blade leaves behind it. The ribbon is not recorded from frame to frame: the unit
// is put back through the last tenth of a second of its own swing, so a slow phone and a fast
// desktop draw the same clean arc.
import {T} from './parts.js'
const N=16,ROW=4,SPAN=.075
const HOT=[[-1.9,8.9,0],[.40,3.4,0]],BEAM=[[0,8.6,0],[0,2.6,0]]
const a=new T.Vector3(),b=new T.Vector3(),back=new T.Vector3(),KEYS=8
const knots=[0,1].map(()=>Array.from({length:KEYS},()=>[new T.Vector3(),new T.Vector3()]))
// A smooth curve through the places where the blade was really looked up.
function curve(out,K,e,x){
 const m=K.length_-1,k=Math.min(m-1,Math.floor(x*m)),t=x*m-k,p=K[Math.max(0,k-1)][e],q=K[k][e],r=K[k+1][e],s=K[Math.min(m,k+2)][e]
 for(const c of ['x','y','z'])out[c]=.5*(2*q[c]+(r[c]-p[c])*t+(2*p[c]-5*q[c]+4*r[c]-s[c])*t*t+(3*q[c]-p[c]-3*r[c]+s[c])*t*t*t)
}
// edge colour and body colour by role; the picture runs from fresh to old and from edge to spine
const TINT=[['#ffe3d6','#ff4a26'],['#fff0c4','#ff5a10'],['#ffffff','#ffffff'],['#fff0da','#ff7a30']],RED=['#ffd2c0','#ff2c10'],skins=new Map()
function skin(pair){
 if(skins.has(pair))return skins.get(pair)
 const W=64,H=32,c=document.createElement('canvas');c.width=W;c.height=H
 const g=c.getContext('2d'),im=g.createImageData(W,H),[hot,cool]=pair.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const age=x/(W-1),in_=y/(H-1),k=4*(y*W+x),fresh=Math.pow(1-age,1.6)*Math.exp(-in_*2.4)
  for(let e=0;e<3;e++)im.data[k+e]=cool[e]+(hot[e]-cool[e])*Math.min(1,fresh*1.25)
  im.data[k+3]=255*Math.min(1,1.25*Math.pow(1-age,.85)*(in_<.04?in_/.04:Math.pow(1-(in_-.04)/.96,1.05)))
 }
 g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;skins.set(pair,t);return t
}
function ribbon(scene){
 const g=new T.BufferGeometry(),ix=[],p=new Float32Array(N*ROW*3),uv=new Float32Array(N*ROW*2)
 for(let i=0;i<N-1;i++)for(let j=0;j<ROW-1;j++){const k=i*ROW+j;ix.push(k,k+1,k+ROW,k+1,k+ROW+1,k+ROW)}
 g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));g.setIndex(ix)
 const o=new T.Mesh(g,new T.MeshBasicMaterial({map:skin(TINT[0]),transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false}))
 o.frustumCulled=false;o.visible=false;o.renderOrder=4;scene.add(o);return {o,g,p,uv,last:new T.Vector3()}
}
export function edges(scene){
 const pool=[];let used=0
 return {
  begin(){used=0},
  end(){for(let i=used;i<pool.length;i++)pool[i].o.visible=false},
  // One ribbon in every colour, so that the first cut of a battle finds them ready.
  warm(){for(const [i,t] of [...TINT,RED].entries()){const r=pool[i]??(pool[i]=ribbon(scene));r.o.material.map=skin(t)}},
  // pose(s) puts the rig in its pose at form time s
  draw(rig,u,form,pose,hostile,distance=0,own=null){
   const s=u.slash*form.dur,real=form.dur/form.rate,span=SPAN*real
   const blades=[rig.j.blade,u.role===1&&rig.j.blade2].filter(Boolean)
   const live=blades.map((_,i)=>form.hot.some(h=>s>=h[2*i]&&s<=h[2*i+1]+span))
   if(!live.some(Boolean))return false
   const set=blades.map((_,i)=>{if(!live[i])return null;const r=pool[used]??(pool[used]=ribbon(scene));used++;r.o.visible=true;r.o.material.map=skin(hostile?RED:own||TINT[u.role]||TINT[0]);return r})
   const pts=u.role===1?HOT:BEAM,home=rig.root.position.clone()
   // The machine is really posed only a few times; a cut far away needs fewer.
   const keys=distance>70?5:KEYS,q_=x=>Math.max(0,s-span*x)
   for(let k=0;k<keys;k++){
    const q=q_(k/(keys-1))
    // where the unit itself was at that moment
    back.copy(u.vel).multiplyScalar(-(s-q)/real);back.y=0;rig.root.position.copy(home).add(back)
    pose(q/form.dur)
    set.forEach((r,i)=>{if(!r)return;blades[i].updateWorldMatrix(true,false);const e=knots[i][k];knots[i].length_=keys;e[0].set(...pts[0]).applyMatrix4(blades[i].matrixWorld);e[1].set(...pts[1]).applyMatrix4(blades[i].matrixWorld)})
   }
   set.forEach((r,i)=>{
    if(!r)return
    for(let k=0;k<N;k++){
     const age=k/(N-1),q=q_(age);let w=0
     for(const h of form.hot){const x=q-h[2*i],y=h[2*i+1]-q;if(x>0&&y>0)w=Math.max(w,Math.min(1,x/(.03*real),y/(.03*real)))}
     curve(a,knots[i],0,age);curve(b,knots[i],1,age)
     if(!k)r.last.copy(a);const step=a.distanceTo(r.last);r.last.copy(a)
     // a weak or slow stretch is drawn from the faded end of the picture
     const al=w*(k?Math.min(1,step*5):1),x=1-(1-age)*al
     for(let j=0;j<ROW;j++){
      const n=k*ROW+j,y=j/(ROW-1)
      r.p[3*n]=a.x+(b.x-a.x)*y;r.p[3*n+1]=a.y+(b.y-a.y)*y;r.p[3*n+2]=a.z+(b.z-a.z)*y
      r.uv[2*n]=x;r.uv[2*n+1]=1-y
     }
    }
   })
   for(const r of set)if(r){r.g.attributes.position.needsUpdate=true;r.g.attributes.uv.needsUpdate=true}
   rig.root.position.copy(home);pose(u.slash)
   return true
  }
 }
}
