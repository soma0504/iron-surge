// The air round a machine, a gun or a pilot of the highest rank: arcs that jump between the conductors, embers
// off hot iron, a ring of light, curtains of northern light. Nothing is remembered from frame to frame; every
// spark is worked out from the clock, and all of them together are one single drawing.
import {T,TAU,clamp} from './parts.js'
const MOST=420,outs='layout(location=0) out highp vec4 O;layout(location=1) out highp vec4 N;layout(location=2) out highp vec4 M;'
const h=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+7.3)*43758.5453;return x-Math.floor(x)}
const HUE={1:[[.30,.56,1.0],[.85,.95,1.0]],2:[[1.0,.24,.03],[1.0,.72,.26]],3:[[.60,.42,1.0],[.95,.90,1.0]],4:[[.18,1.0,.66],[.62,.40,1.0]]}
// Where things jump from and rise from: plate, then a point of it. Left sides are mirrored.
const BODY={
 1:[['pauldronR',.62,2.5,-.62],['pauldronR',.62,2.5,.52],['pauldronL',-.62,2.5,-.62],['pauldronL',-.62,2.5,.52],['thorax',-1.26,5.27,1.62],['head',0,3.0,-.2],['calfR',1.85,-1.5,.15],['calfL',-1.85,-1.5,.15],['elbowR',1.1,-1,0],['shield',-1.7,3.4,0],['shield',-1.7,-2.6,0]],
 2:[['thorax',1.55,5.2,1.1],['thorax',-1.55,5.2,1.1],['thorax',1.08,5.4,1.4],['thorax',-1.08,5.4,1.4],['pauldronR',1.5,2.4,0],['pauldronL',-1.5,2.4,0],['calfR',.4,-2.4,-1.8],['calfL',-.4,-2.4,-1.8],['elbowR',1.4,-.6,0],['elbowL',-1.4,-.6,0],['skirtR',.3,-1.4,-.9],['skirtL',-.3,-1.4,-.9],['head',0,2.2,.2]],
 3:[['thorax',0,3.2,0]],
 4:[['vaneR',2.4,4.6,1.3],['vaneR',3.9,3.8,1.2],['vaneR',4.7,2.4,1.1],['vaneR',4.6,1.0,1.0],['vaneL',-2.4,4.6,1.3],['vaneL',-3.9,3.8,1.2],['vaneL',-4.7,2.4,1.1],['vaneL',-4.6,1.0,1.0]]}
const GUNS={rifle:[[0,.98,-4.9],[0,.98,-3.3],[.3,.5,-1.2]],pod:[[.12,-1.82,-8.6],[.12,-1.82,-6.0],[.5,-1.8,-1]],rail:[[.05,1.27,-6.9],[.05,1.27,-5.2],[.3,.6,-1.8]],blade:[[-1.9,8.7,0],[-.6,6.6,0],[.1,4.8,0],[.4,3.0,0]]}
export function aura(scene){
 const quad=new T.InstancedBufferGeometry();quad.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3])
 const make=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4);a.setUsage(T.DynamicDrawUsage);return a},A=make(),D=make(),C=make();quad.setAttribute('aAt',A);quad.setAttribute('aDir',D);quad.setAttribute('aTone',C);quad.instanceCount=0
 // aDir.w: 0 a streak along aDir, 1 a round spark that faces the eye, 2 a wide soft curtain
 const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{},
  vertexShader:`in vec4 aAt;in vec4 aDir;in vec4 aTone;out vec2 vQ;out vec4 vC;flat out float vK;void main(){vK=aDir.w;vC=aTone;vQ=position.xy;vec3 p;float d=length(cameraPosition-aAt.xyz),w=max(aAt.w,d*.0007);
   if(aDir.w>.5&&aDir.w<1.5){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);p=aAt.xyz+(r*position.x+u*(position.y*2.-1.))*w;}
   else{p=aAt.xyz+aDir.xyz*position.y;vec3 s=normalize(cross(aDir.xyz+vec3(1e-4),cameraPosition-p)+vec3(1e-5));p+=s*position.x*w;}
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`precision highp float;in vec2 vQ;in vec4 vC;flat in float vK;${outs}void main(){N=vec4(0.);M=vec4(0.);float k;
   if(vK<.5){float x=abs(vQ.x);k=exp(-x*x*5.)*.55+smoothstep(.34,.0,x);k*=smoothstep(0.,.08,vQ.y)*smoothstep(1.,.92,vQ.y);}
   else if(vK<1.5){vec2 q=vec2(vQ.x,vQ.y*2.-1.);float r=dot(q,q);if(r>1.)discard;k=pow(1.-r,3.)*.45+smoothstep(.10,.0,r)*1.2;}
   else{float x=abs(vQ.x);k=exp(-x*x*4.)*smoothstep(0.,.25,vQ.y)*pow(1.-vQ.y,1.4);}
   O=vec4(vC.rgb*(k*vC.a),0.);}`})
 const o=new T.Mesh(quad,mat);o.frustumCulled=false;o.renderOrder=32;o.userData.scenery=true;o.userData.shadow=false;o.visible=false;scene.add(o)
 let n=0,gain=1;const eye=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3(),flares=[]
 const streak=(p,q,w,hue,power,k=0)=>{if(n>=MOST)return;A.setXYZW(n,p.x,p.y,p.z,w);D.setXYZW(n,q.x-p.x,q.y-p.y,q.z-p.z,k);C.setXYZW(n,hue[0],hue[1],hue[2],power*gain);n++}
 const spark=(p,w,hue,power)=>{if(n>=MOST)return;A.setXYZW(n,p.x,p.y,p.z,w);D.setXYZW(n,0,0,0,1);C.setXYZW(n,hue[0],hue[1],hue[2],power*gain);n++}
 const tint=(kind,k)=>{const [p,q]=HUE[kind];return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k]}
 // A jagged line that is somewhere else every few hundredths of a second.
 function arc(p,q,seed,t,w,kind,power,wild=.16,parts=7){
  const beat=Math.floor(t*24),l=p.distanceTo(q)*wild;c.copy(p)
  for(let i=1;i<=parts;i++){const k=i/parts;d.lerpVectors(p,q,k);if(i<parts){const s=seed*31+i*7+beat;d.x+=(h(s,1)-.5)*2*l*Math.sin(k*3.14);d.y+=(h(s,2)-.35)*2*l*Math.sin(k*3.14);d.z+=(h(s,3)-.5)*2*l*Math.sin(k*3.14)}streak(c,d,w,tint(kind,.35+.5*h(seed,i+beat)),power);c.copy(d)}
 }
 const spot=(r,q,out)=>{const j=r.j[q[0]];return j?out.set(q[1],q[2],q[3]).applyMatrix4(j.matrixWorld):null}
 function body(r,kind,t,few,vel){
  const L=BODY[kind]
  if(kind===1){
   for(let i=0;i<(few?3:6);i++){const T_=t*(2.1+.7*h(i,3))+i*.37,k=Math.floor(T_),f=T_-k;if(h(k,i)<.42||f>.34)continue;const p=L[Math.floor(h(k,i+20)*L.length)],near=i<2?L[[1,0,3,2][Math.max(0,L.indexOf(p))%4]]:L[Math.floor(h(k,i+40)*L.length)];if(!p||!near||p===near||!spot(r,p,a)||!spot(r,near,b)||a.distanceTo(b)>9*(r.heft||1))continue;arc(a,b,k*13+i,t,.055*(r.heft||1),1,5.5*(1-f*2))}
   for(let i=0;i<5;i++)if(spot(r,L[i],a))spark(a,(.42+.14*Math.sin(t*37+i*9))*(r.heft||1),tint(1,.35),1.0+.5*Math.sin(t*53+i*5))
  }else if(kind===2){
   for(let i=0,m=few?16:44;i<m;i++){const life=1.1+.9*h(i,1),T_=t/life+h(i,2),k=Math.floor(T_),f=T_-k,p=L[Math.floor(h(k,i)*L.length)];if(!spot(r,p,a))continue
    const g=f*life,s=h(i,k)*TAU;a.x+=(h(i,k+1)-.5)*.9+Math.sin(g*3.1+s)*.45*f;a.z+=(h(i,k+2)-.5)*.9+Math.cos(g*2.7+s)*.45*f;a.y+=g*(1.9+2.2*h(i,5))+(h(i,k+3)-.5)*.5
    if(vel){a.addScaledVector(vel,-g*.75)}b.copy(a);b.y+=.10+.16*h(i,6);b.x+=Math.sin(g*3.1+s)*.05;streak(a,b,.032+.026*h(i,7),tint(2,.75*(1-f)),6.5*Math.min(1,f*9)*(1-f)*(1-f)*(.6+.4*Math.sin(t*31+i)))}
   for(let i=0;i<4;i++)if(spot(r,L[i],a))spark(a,.62+.10*Math.sin(t*19+i*3),HUE[2][0],.55+.2*Math.sin(t*23+i*7))
  }else if(kind===3){
   // a ring behind the shoulders, one part of it always dark, like a moon that wanes
   const j=r.j.thorax;if(!j)return
   for(const [R,w,m,turn,p] of few?[[3.9,.05,28,.16,1.5]]:[[3.9,.055,52,.16,1.7],[3.35,.022,34,-.27,1.2]])for(let i=0;i<m;i++){const x=i/m,y=x+t*turn,q=.5+.5*Math.cos((x-.5)*TAU);if(q<.06)continue;const s=y*TAU,z=(y+1/m)*TAU;a.set(Math.cos(s)*R,3.3+Math.sin(s)*R,2.9).applyMatrix4(j.matrixWorld);b.set(Math.cos(z)*R,3.3+Math.sin(z)*R,2.9).applyMatrix4(j.matrixWorld);streak(a,b,w*(1.4+q),tint(3,q*.7),p*q*(1.15+.3*Math.sin(t*2.2+x*9)))}
   if(!few)for(let i=0;i<12;i++){const s=(i/12+t*.16)*TAU;a.set(Math.cos(s)*4.02,3.3+Math.sin(s)*4.02,2.9).applyMatrix4(j.matrixWorld);b.set(Math.cos(s)*(i%3?4.2:4.55),3.3+Math.sin(s)*(i%3?4.2:4.55),2.9).applyMatrix4(j.matrixWorld);streak(a,b,.035,HUE[3][1],1.3)}
   for(let i=0,m=few?6:18;i<m;i++){const s=h(i,1)*TAU+t*(.18+.2*h(i,2))*(i%2?1:-1),R=2.4+2.6*h(i,3);a.set(Math.cos(s)*R,-3.5+9*h(i,4)+.35*Math.sin(t*.8+i),Math.sin(s)*R).applyMatrix4(j.matrixWorld);spark(a,.07+.07*h(i,5),tint(3,h(i,6)),1.6*(.5+.5*Math.sin(t*2.3+i*2.1)))}
  }else{
   for(const [i,q] of L.entries()){if(!spot(r,q,a))continue;for(let k=0;k<(few?2:4);k++){const x=(k-1.5)*.34,s=Math.sin(t*.9+i*.8+k*.5);b.copy(a);b.x+=x*(i<4?1:-1)*.5+s*.22;b.z+=x*.4;c.copy(b);c.y+=2.3+.9*Math.sin(t*.7+i*1.3+k);c.x+=.5*s;streak(b,c,.30,tint(4,.5+.5*Math.sin(t*.6+i*.55+k*.3)),.62*(.6+.4*Math.sin(t*1.3+i+k*1.7)),2)}}
   for(let i=0,m=few?8:22;i<m;i++){const T_=t*(.22+.14*h(i,1))+h(i,2),k=Math.floor(T_),f=T_-k,s=h(i,k)*TAU+t*.4,R=1.8+3.6*h(i,k+3);if(!spot(r,['thorax',Math.cos(s)*R,-4+9*f,Math.sin(s)*R],a))break;spark(a,.06+.08*h(i,5),tint(4,h(i,6)),1.9*Math.sin(f*3.14)*(.6+.4*Math.sin(t*5+i)))}
  }
 }
 function gun(r,kind,t,few,close){
  for(const name of ['rifle','pod','rail','blade']){
   const o=r.j[name];if(!o?.visible)continue
   const L=GUNS[name],at=(q,out,m=o.matrixWorld)=>out.set(q[0],q[1],q[2]).applyMatrix4(m)
   const all=name==='blade'&&r.j.blade2?.visible?[o,r.j.blade2]:[o]
   for(const [w,m] of all.entries()){
    if(kind===1){at(L[0],a,m.matrixWorld);spark(a,.34+.10*Math.sin(t*41),tint(1,.4),.9);for(let i=0;i<2;i++){const T_=t*3.1+i*.5,k=Math.floor(T_),f=T_-k;if(h(k,i+60)<.35||f>.4)continue;at(L[i],a,m.matrixWorld);at(L[i+1],b,m.matrixWorld);arc(a,b,k*17+i,t,close?.018:.040,1,4.4*(1-f*2),.13,6)}}
    else if(kind===2){for(let i=0,c_=few?6:16;i<c_;i++){const life=.55+.5*h(i,1),T_=t/life+h(i,2)+w*.31,k=Math.floor(T_),f=T_-k,u=h(i,k)*(L.length-1),g=Math.floor(u);at(L[g],a,m.matrixWorld);at(L[Math.min(L.length-1,g+1)],e,m.matrixWorld);a.lerp(e,u-g);a.y+=f*life*2.4;a.x+=(h(i,k+1)-.5)*.35;a.z+=(h(i,k+2)-.5)*.35;b.copy(a);b.y+=.10+.10*h(i,3);streak(a,b,close?.012:.028,tint(2,.8*(1-f)),5.5*Math.min(1,f*8)*(1-f)*(1-f))}}
    else for(let i=0,c_=few?6:14;i<c_;i++){const u=(h(i,1)+t*.10*(1+h(i,2)))%1*(L.length-1),g=Math.floor(u),s=t*2.1+i*2.4,R=.36+.24*h(i,3);at(L[g],a,m.matrixWorld);at(L[Math.min(L.length-1,g+1)],e,m.matrixWorld);a.lerp(e,u-g);b.set(Math.cos(s)*R,Math.sin(s)*R,0).transformDirection(m.matrixWorld).multiplyScalar(R);a.add(b);spark(a,(close?.022:.05)+.04*h(i,5),tint(kind,.5+.5*Math.sin(t+i)),1.5*(.5+.5*Math.sin(t*3+i*1.7)))}
   }
  }
 }
 return {
  begin(cam){n=0;eye.copy(cam)},
  // r: the machine; near: seen from its own cockpit, where only the gun in hand is dressed up
  mech(r,t,inside=false){
   const p=r.plate?.rare_,g=r.arsenal?.rare_;if(!p&&!g||!r.root.visible||r.mat.transparent)return
   const far=r.root.position.distanceTo(eye);if(far>190)return
   r.root.updateMatrixWorld(true);gain=inside?.55:clamp((200-far)/60);const few=far>60,vel=r.unit?.vel
   if(p&&!inside)body(r,p.way,t,few,vel);if(g)gun(r,g.way,t,few||inside,inside);gain=1
  },
  crew(rig,suit,gunLook,t,size=1,first=false){
   if(!rig.root.visible||!suit?.rare_&&!gunLook?.rare_)return
   const far=rig.root.position.distanceTo(eye);if(far>46*size)return;rig.root.updateMatrixWorld(true);gain=clamp((48-far/size)/14)
   if(suit?.rare_&&!first)for(let i=0;i<14;i++){const T_=t*(.30+.2*h(i,1))+h(i,2),k=Math.floor(T_),f=T_-k,s=h(i,k)*TAU+t*.5,R=.26+.26*h(i,k+3);a.set(Math.cos(s)*R,.15+1.75*f,Math.sin(s)*R).applyMatrix4(rig.root.matrixWorld);spark(a,(.007+.010*h(i,5))*size,tint(1,h(i,6)),1.7*Math.sin(f*3.14))}
   const o=gunLook?.rare_&&[rig.j.carbine,rig.j.launcher].find(q=>q?.visible);if(o)for(let i=0;i<9;i++){const life=.7+.5*h(i,1),T_=t/life+h(i,2),k=Math.floor(T_),f=T_-k;a.set((h(i,k)-.5)*.03,.03+.07*h(i,k+4),-.50+.62*h(i,k+1)).applyMatrix4(o.matrixWorld);a.y+=f*.10*size;b.copy(a);b.y+=.008*size;streak(a,b,.0016*size,tint(2,.8*(1-f)),4*(1-f)*Math.min(1,f*8))}
   gain=1
  },
  // A shot out of such a gun leaves its colour hanging in the air for a moment.
  flare(p,dir,kind,size,t){if(flares.length>5)flares.shift();flares.push({p:p.clone(),d:dir.clone(),kind,size,t,seed:Math.random()*99})},
  end(t){
   for(let i=flares.length-1;i>=0;i--){const q=flares[i],g=t-q.t;if(g<0||g>.30){flares.splice(i,1);continue}const f=g/.30;for(let k=0;k<9;k++){const s=h(q.seed,k)*TAU,z=.2+.8*h(q.seed,k+9);e.set(-q.d.z,0,q.d.x).normalize();d.crossVectors(q.d,e);b.copy(q.d).multiplyScalar(z*1.5).addScaledVector(e,Math.cos(s)*(1.1-z)).addScaledVector(d,Math.sin(s)*(1.1-z));a.copy(q.p).addScaledVector(b,q.size*(.15+f*1.3));c.copy(a).addScaledVector(b,q.size*.5*(1-f));streak(a,c,q.size*.045,tint(q.kind,1-f),7*(1-f)*(1-f))}spark(q.p,q.size*(.5+f*.8),tint(q.kind,.4),1.6*(1-f)*(1-f))}
   quad.instanceCount=n;o.visible=n>0;if(n)for(const q of [A,D,C]){q.clearUpdateRanges();q.addUpdateRange(0,n*4);q.needsUpdate=true}
  },
  // One drawing behind the loading picture, so that the first arc of a battle costs nothing.
  warm(){n=0;a.set(0,0,0);b.set(0,1,0);streak(a,b,.1,[1,1,1],1);spark(a,.1,[1,1,1],1);streak(a,b,.1,[1,1,1],1,2);quad.instanceCount=n;o.visible=true;for(const q of [A,D,C])q.needsUpdate=true}
 }
}
