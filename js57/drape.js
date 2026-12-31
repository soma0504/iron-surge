// Cloth and ribbons on a machine: a sheet that hangs from a line, swings after the machine, runs in waves, lies over
// the arm beneath it and never goes through a leg or into the ground. Worked out afresh from the drawing it was
// built with, some thirty times a second, and only for machines that are seen from close by.
import * as T from '../vendor/three.core.min.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const inv=new T.Matrix4(),at=new T.Vector3(),vel=new T.Vector3(),upw=new T.Vector3(),turn=new T.Quaternion(),down=new T.Vector3(0,-1,0),dir=new T.Vector3(),P=new T.Vector3(),Q=new T.Vector3()
const RATE=30
// q: {name, on: the plate it hangs on, top: height of the line, long: length below it, arm: the arm it lies on,
// clear: limbs it keeps away from [[from, to, radius]…], away: the way it is pushed, stiff}
export function drape(q,pair){
 const base=pair[0],rest=base.attributes.position.array,n=rest.length/3
 let live=null,frame=null,last=null,fresh=true,place=null
 const S={back:0,vb:0,side:0,vs:0,lift:0,gust:0},ends=(q.clear||[]).map(()=>[new T.Vector3(),new T.Vector3()]),shoulder=new T.Vector3()
 function build(){
  live=new T.BufferGeometry();const pos=new T.BufferAttribute(new Float32Array(rest),3),nor=new T.BufferAttribute(new Float32Array(base.attributes.normal.array),3);pos.setUsage(T.DynamicDrawUsage);nor.setUsage(T.DynamicDrawUsage)
  live.attributes={...base.attributes,position:pos,normal:nor};live.index=base.index
  live.boundingSphere=(base.boundingSphere||(base.computeBoundingSphere(),base.boundingSphere)).clone();live.boundingSphere.radius+=2.2
  // The shadow is cut from the same moving corners (rig.js).
  live.userData={shell:{p:pos.array,i:base.index.array},flow:0,drape:true}
 }
 function move(o,c){
  if(!live)build()
  if(o.geometry!==live){o.geometry=live;fresh=true}
  const t=c.time,f=Math.floor(t*RATE);if(!fresh&&f===frame&&!c.parked)return
  const hold=o.parent;hold.updateWorldMatrix(true,false);o.updateMatrixWorld(true);inv.copy(o.matrixWorld).invert()
  at.setFromMatrixPosition(o.matrixWorld);const dt=last===null?0:t-last;let calm=dt<=0||dt>.35||c.parked
  if(!calm){vel.subVectors(at,place).divideScalar(dt);if(vel.length()>90)calm=true}
  if(calm)vel.set(0,0,0);else{const l=vel.length();if(l>1e-5)vel.transformDirection(inv).multiplyScalar(l)}
  place=(place||new T.Vector3()).copy(at);last=t;frame=f;fresh=false
  // Swing: what the way of the machine asks for, reached like a pendulum.
  const fore=Math.max(-vel.z,c.push*26*Math.max(0,c.fore)),stiff=q.stiff||1
  const want=clamp(fore*.030*stiff,-.10,1.05)+.10*c.gait+.10*c.flight+clamp(-vel.y*.012,-.06,.30),sway=clamp(-vel.x*.026*stiff+c.side*.10-c.turn*.10,-.42,.42),fall=clamp(-vel.y*.020,0,.45)
  if(calm){S.back=want;S.side=sway;S.vb=S.vs=0;S.lift=fall}
  else{const h=Math.min(dt,.05);S.vb+=((want-S.back)*46-S.vb*8.6)*h;S.back+=S.vb*h;S.vs+=((sway-S.side)*40-S.vs*7.6)*h;S.side+=S.vs*h;S.lift+=(fall-S.lift)*Math.min(1,h*5)}
  const speed=Math.min(1,vel.length()/42),gust=.045+.05*c.gait+.30*speed+.16*S.lift
  // The arm below carries the front of the sheet with it.
  let carried=false
  if(q.arm){const a=c.j[q.arm];shoulder.copy(a.position);dir.copy(down).applyQuaternion(a.quaternion);turn.setFromUnitVectors(down,dir);carried=true}
  ;(q.clear||[]).forEach(([a,b],i)=>{for(const [k,name] of [[0,a],[1,b]]){const e=c.j[name];e.updateWorldMatrix(true,false);ends[i][k].setFromMatrixPosition(e.matrixWorld).applyMatrix4(inv)}})
  const m=o.matrixWorld.elements,root=c.j.pelvis.parent.position.y+.14,floor=root-m[13];upw.set(m[1],m[5],m[9]);const ul=1/upw.lengthSq()
  const dst=live.attributes.position.array,L=q.long,top=q.top,wx=q.away?.[0]||0,wz=q.away?.[1]??1,B=S.back,D=S.side
  for(let i=0;i<n*3;i+=3){
   let x=rest[i],y=rest[i+1],z=rest[i+2];const r0=x,k=clamp((top-y)/L),w=k*(.35+.65*k),len=(top-y)
   if(k>0){
    const a=B*(.45+.55*k),b=D*(.4+.6*k),wave=t*(4.4+3*speed)-k*6.4+x*.8,A=gust*k
    z+=Math.sin(a)*len+A*L*.20*Math.sin(wave);x+=Math.sin(b)*len+A*L*.10*Math.cos(wave*.83+1)
    y+=len*(2-Math.cos(a)-Math.cos(b))*.96+w*S.lift*L*.55+A*L*.05*Math.sin(wave+.7)
   }
   if(carried){
    // How much of the arm's way this corner goes: the front and the outside near the shoulder, little further down.
    const front=smooth(.9,-.7,rest[i+2]),out=smooth(1.1,2.3,Math.abs(r0)),near=1-smooth(1.0,5.2,top-rest[i+1]),e=out*near*(.25+.75*front)
    if(e>.01){P.set(x,y,z).sub(shoulder);Q.copy(P).applyQuaternion(turn);x+=(Q.x-P.x)*e;y+=(Q.y-P.y)*e;z+=(Q.z-P.z)*e}
   }
   if(k>.02||carried)for(let s=0;s<ends.length;s++){
    const [a,b]=ends[s],R=q.clear[s][2];if(z>(a.z>b.z?a.z:b.z)+R||z<(a.z<b.z?a.z:b.z)-R||x>(a.x>b.x?a.x:b.x)+R||x<(a.x<b.x?a.x:b.x)-R||y>(a.y>b.y?a.y:b.y)+R||y<(a.y<b.y?a.y:b.y)-R)continue
    const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,u=clamp(((x-a.x)*bx+(y-a.y)*by+(z-a.z)*bz)/(bx*bx+by*by+bz*bz)),cx=x-a.x-bx*u,cy=y-a.y-by*u,cz=z-a.z-bz*u,d=Math.sqrt(cx*cx+cy*cy+cz*cz)
    if(d<R){const g=q.clear[s][3],nx=cx+wx*R*.7,ny=cy+(g?R*.8:0),nz=cz+wz*R*(g?.0:.7),l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,p=R-d;x+=nx/l*p*1.05;y+=ny/l*p*1.05;z+=nz/l*p*1.05}
   }
   const h=upw.x*x+upw.y*y+upw.z*z-floor;if(h<0){const e=-h*ul,s=.35+.25*Math.sin(r0*3+rest[i+2]*2);x+=upw.x*e+wx*e*s;y+=upw.y*e*(1+.06*Math.sin(r0*5));z+=upw.z*e+wz*e*s;const h2=floor-upw.x*x-upw.y*y-upw.z*z;if(h2>0){x+=upw.x*h2*ul;y+=upw.y*h2*ul;z+=upw.z*h2*ul}}
   dst[i]=x;dst[i+1]=y;dst[i+2]=z
  }
  normals(live);live.attributes.position.needsUpdate=live.attributes.normal.needsUpdate=true;live.userData.flow++
 }
 return {move,reset(){fresh=true}}
}
// Corners that were kept apart at a crease stay apart: each only knows the faces it was given.
function normals(g){
 const p=g.attributes.position.array,n=g.attributes.normal.array,I=g.index.array;n.fill(0)
 for(let i=0;i<I.length;i+=3){
  const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  n[a]+=x;n[a+1]+=y;n[a+2]+=z;n[b]+=x;n[b+1]+=y;n[b+2]+=z;n[c]+=x;n[c+1]+=y;n[c+2]+=z
 }
 for(let i=0;i<n.length;i+=3){const l=Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}
}
