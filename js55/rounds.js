// Rounds as the eye sees them. A bullet itself is too small and too fast to be seen: what shows is the burning
// tracer in its base, drawn out along its way by the time the eye takes to look, the flame and gas at the bore,
// the empty case thrown out, and the trail that a shell or a rocket leaves in the air. Shells, rockets and the
// sensor charge are solid bodies. Only the graphics-card renderer uses this file.
import {T,clamp,v,mesh,metal,flat} from './parts.js'
import {G,airGLSL} from './gfx.js'
import {LOOK} from './roles.js'
const L_=LOOK,TAU=Math.PI*2,rnd=(a=1,b=0)=>b+Math.random()*(a-b)
export const lookOf=q=>q.look??[L_.RIFLE,L_.SALVO,0,0,L_.RIFLE,L_.DART,L_.SENSOR,L_.DRONE][q.type]??0
// r: radius of the glowing core in metres. eye: seconds of flight that melt into one streak. gain: brightness.
// Every second or third round is a full tracer; the ones between show as a thin glint (`dim`).
const AMBER=[1,.60,.20],RED=[1,.13,.035]
const STREAK={
 [L_.RIFLE]:{r:.125,eye:1/38,gain:42,each:2,dim:.34},
 [L_.SHOT]:{r:.060,eye:1/70,gain:26,each:1,cool:4.5},
 [L_.PISTOL]:{r:.090,eye:1/48,gain:34,each:2,dim:.40},
 [L_.PULSE]:{r:.105,eye:1/55,gain:38,each:1,mine:[.42,.72,1],ion:.085},
 [L_.SHELL]:{r:.17,eye:1/120,gain:26,each:1},
 [L_.DRONE]:{r:.028,eye:1/40,gain:20,each:1},
 [L_.K9]:{r:.016,eye:1/62,gain:22,each:3,dim:.26},
 [L_.RAIL]:{r:.13,eye:1/55,gain:42,each:1,mine:[1,.74,.42]}}
// Trails: width at birth, how it spreads, how dense, how long it hangs.
const TRAIL={
 [L_.SHELL]:{w:.20,grow:.95,a:.40,life:1.25,tone:[.60,.59,.58]},
 [L_.SALVO]:{w:.34,grow:1.75,a:.72,life:2.1,tone:[.66,.65,.63]},
 [L_.DART]:{w:.075,grow:.62,a:.62,life:1.7,tone:[.68,.67,.65]},
 [L_.RAIL]:{w:.10,grow:.62,a:.50,life:1.35,tone:[.86,.88,.90]}}
const outs='layout(location=0) out highp vec4 O;layout(location=1) out highp vec4 N;layout(location=2) out highp vec4 M;'
// Both kinds of line are drawn as a round-ended stroke that always turns its broad side to the eye. Seen from
// behind, along its own way, a stroke shrinks to a round spot, as it should.
const stroke=(reach)=>`vec3 a=aTail.xyz,b=aHead.xyz,mid=(a+b)*.5,d=b-a;float len=length(d);vec3 way=len>1e-4?d/len:vec3(0.,1.,0.),e=normalize(cameraPosition-mid);
  vec3 s=cross(way,e);float k=length(s);s=k>1e-3?s/k:normalize(cross(vec3(.13,1.,.21),e));vec3 u=cross(e,s);
  vec3 p=mix(a,b,position.y);float far=length(cameraPosition-p);${reach}
  vL=dot(d,u);vP=p+s*position.x*R+u*(position.y*2.-1.)*R;vQ=vec2(position.x*R,position.y*vL+(position.y*2.-1.)*R);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);`
export function ballistics(scene,rich){
 const STREAKS=140,WAKES=40,CASES=30
 const A=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*k),k);a.setUsage(T.DynamicDrawUsage);return a}
 const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;return g}
 const over={transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
 const add=(g,m,order)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;o.userData.scenery=true;o.userData.shadow=false;o.visible=false;scene.add(o);return o}
 const send=(list,n,k)=>{for(const a of list){a.clearUpdateRanges();a.addUpdateRange(0,n*k);a.needsUpdate=true}}
 // ---- light: tracers (kind 0), flames at the bore (1) and the star that flashes round them (2)
 const sg=quad(),sh=A(STREAKS,4),st=A(STREAKS,4),sc=A(STREAKS,4);sg.setAttribute('aHead',sh);sg.setAttribute('aTail',st);sg.setAttribute('aTone',sc)
 const fire=add(sg,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{gNoise:G.gNoise,gHaze:G.gHaze,gFog:G.gFog,gSun:G.gSun,gSunC:G.gSunC,gScat:G.gScat,gMurk:G.gMurk},...over,
  vertexShader:`in vec4 aHead;in vec4 aTail;in vec4 aTone;out vec2 vQ;out vec3 vP;out float vL;out float vR;out float vS;flat out float vK;out vec4 vT;out float vAir;
  uniform sampler2D gHaze;uniform vec4 gFog;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform vec4 gMurk;
  ${airGLSL}
  void main(){vK=floor(aTail.w);vS=fract(aTail.w);vT=aTone;${stroke('vR=max(aHead.w,vK<.5?far*.0019:0.);float R=vR*(vK<.5?4.2:vK<1.5?2.4:4.);')}vAir=gAir(p).a;}`,
  fragmentShader:`precision highp float;in vec2 vQ;in vec3 vP;in float vL;in float vR;in float vS;flat in float vK;in vec4 vT;in float vAir;${outs}
  uniform sampler2D gNoise;
  void main(){N=vec4(0.);M=vec4(0.);float x=vQ.x/vR,y=max(max(-vQ.y,vQ.y-vL),0.)/vR,D=sqrt(x*x+y*y),t=clamp(vQ.y/max(vL,1e-3),0.,1.);vec3 c;
   if(vK<.5){float core=exp(-D*D*1.9),halo=max(0.,exp(-D*1.25)-.0055)*.20;float fade=vL>vR?.10+.90*pow(t,1.6):1.;
    c=(mix(vT.rgb,vec3(1.,.84,.58),.36)*core+vT.rgb*halo)*fade;}
   else if(vK<1.5){
    // Burning gas: narrow at the bore, a belly, a torn tip.
    float n=texture(gNoise,vec2(vS*7.+vQ.x/vR*.16,vS*3.+t*.55)).r*.62+texture(gNoise,vec2(vS*5.-vQ.x/vR*.4,t*1.3+vS)).g*.5;
    float w=(.30+2.5*t*(1.-t)+.25*(1.-t))*.72,q=abs(x)/max(w,.05);float body=1.15-q*q-t*t*.85-(n-.25)*(.55+1.5*t);if(vQ.y<0.)body-=y*1.4;if(vQ.y>vL)body-=y*3.;
    float f=smoothstep(0.,.75,body);c=mix(vec3(1.,.27,.045),vec3(1.,.80,.50),smoothstep(.25,1.05,body))*vT.rgb*f*f;}
   else{float g=atan(vQ.y,vQ.x),r=length(vQ)/vR,k=pow(abs(cos(g*2.5+vS*6.28)),9.)*.75+pow(abs(cos(g*1.5+vS*17.)),22.);
    c=vT.rgb*(max(0.,exp(-r*2.1)-.0003)*.55+max(0.,exp(-r*(4.6-2.9*min(k,1.)))-.0016)*.75);}
   O=vec4(c*vT.a*vAir*smoothstep(.1,.8,distance(vP,cameraPosition)),0.);}`}),32)
 // ---- smoke and vapour drawn out along the way of a shell
 const wg=quad(),wh=A(WAKES,4),wt=A(WAKES,4),wf=A(WAKES,4),wc=A(WAKES,3);wg.setAttribute('aHead',wh);wg.setAttribute('aTail',wt);wg.setAttribute('aFade',wf);wg.setAttribute('aTone',wc)
 const trail=add(wg,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:rich.uni,...over,
  vertexShader:`in vec4 aHead;in vec4 aTail;in vec4 aFade;in vec3 aTone;out vec2 vQ;out vec3 vP;out float vL;out float vR;out float vA;out float vY;flat out float vS;out vec3 vT;out vec4 vAir;out vec3 vN;
  uniform sampler2D gHaze;uniform vec4 gFog;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform vec4 gMurk;
  ${airGLSL}
  void main(){vR=max(mix(aTail.w,aHead.w,position.y),length(cameraPosition-mix(aTail.xyz,aHead.xyz,position.y))*.0007);vA=mix(aFade.y,aFade.x,position.y);vS=aFade.z;vT=aTone;${stroke('float R=vR*1.25;')}vY=aFade.w+position.y*len;vN=s;vAir=gAir(p);}`,
  fragmentShader:`precision highp float;in vec2 vQ;in vec3 vP;in float vL;in float vR;in float vA;in float vY;flat in float vS;in vec3 vT;in vec4 vAir;in vec3 vN;${outs}
  uniform sampler2D gNoise;uniform vec3 gSun;uniform vec3 gSunC;uniform vec3 uSky;uniform vec3 uLow;
  void main(){N=vec4(0.);M=vec4(0.);float x=vQ.x/vR,y=max(max(-vQ.y,vQ.y-vL),0.)/vR;
   // The noise lies still in the air; the trail curls and frays as it widens.
   float age=clamp(vR*.6,0.,1.);x+=(texture(gNoise,vec2(vY*.021+vS,vS*3.)).r-.5)*1.1*age;
   float n=texture(gNoise,vec2(vY*.055+vS*5.,x*.13+vS)).r*.65+texture(gNoise,vec2(vY*.17-vS*3.,x*.31)).g*.45,D=sqrt(x*x+y*y);
   float d=smoothstep(0.,.7,1.05-D*D-(n-.32)*(.55+1.1*age))*vA*smoothstep(.7,4.5,distance(vP,cameraPosition));if(d<=.003)discard;
   vec3 lit=gSunC*(.17+.11*clamp(dot(vN,gSun)*-x,-1.,1.))+mix(uLow,uSky,.62);vec3 col=mix(vAir.rgb,vT*lit,vAir.a);O=vec4(col*d,d);}`}),29)
 // ---- empty cases
 const cg=new T.InstancedBufferGeometry(),shape=new T.LatheGeometry([[0,-.5],[.165,-.5],[.165,-.462],[.142,-.455],[.142,-.425],[.165,-.405],[.158,.22],[.112,.34],[.110,.5],[.092,.5],[.088,.1]].map(p=>new T.Vector2(...p)),12)
 cg.setAttribute('position',shape.attributes.position);cg.setAttribute('normal',shape.attributes.normal);cg.setIndex(shape.index);cg.instanceCount=0
 const ca=A(CASES,4),cq=A(CASES,4),ck=A(CASES,1);cg.setAttribute('aAt',ca);cg.setAttribute('aTurn',cq);cg.setAttribute('aKind',ck)
 const shells=add(cg,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:rich.uni,...over,depthWrite:true,
  vertexShader:`in vec4 aAt;in vec4 aTurn;in float aKind;out vec3 vN;out vec3 vP;out float vY;flat out float vK;out vec4 vAir;
  uniform sampler2D gHaze;uniform vec4 gFog;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform vec4 gMurk;
  ${airGLSL}
  vec3 turn(vec3 p){return p+2.*cross(aTurn.xyz,cross(aTurn.xyz,p)+aTurn.w*p);}
  void main(){vec3 q=position*vec3(aKind>.5?1.55:1.,1.,aKind>.5?1.55:1.);if(aKind>.5&&q.y>.25)q.xz*=1.42;vP=aAt.xyz+turn(q)*aAt.w;vN=turn(normal);vY=position.y;vK=aKind;vAir=gAir(vP);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  fragmentShader:`precision highp float;in vec3 vN;in vec3 vP;in float vY;flat in float vK;in vec4 vAir;${outs}
  uniform vec3 gSun;uniform vec3 gSunC;uniform vec3 uSky;uniform vec3 uLow;
  void main(){N=vec4(0.);M=vec4(0.);vec3 n=normalize(gl_FrontFacing?vN:-vN),e=normalize(cameraPosition-vP),r=reflect(-e,n);bool hull=vK>.5&&vY>-.30;vec3 base=hull?vec3(.42,.035,.025):vec3(.66,.39,.13);
   float sun=max(dot(n,gSun),0.),gl=pow(max(dot(r,gSun),0.),hull?18.:46.);vec3 amb=mix(uLow,uSky,n.y*.5+.5),sky=mix(uLow,uSky,smoothstep(-.35,.5,r.y));
   vec3 c=hull?base*(gSunC*sun*.32+amb)+gSunC*gl*.10:base*(sky*sky*.9/(sky+.25)+amb*.12+gSunC*(sun*.06+gl*1.3));O=vec4(mix(vAir.rgb,c,vAir.a),1.);}`}),28)
 // ---- solid bodies, nose to +z
 const V2=(...p)=>p.map(q=>new T.Vector2(...q)),join=parts=>{ // [shape, colour, matrix or null]
  const P=[],Q=[],C=[],I=[],U=[],c=new T.Color();for(const [g,color,m] of parts){if(m)g.applyMatrix4(m);const o=P.length/3,a=g.attributes;P.push(...a.position.array);Q.push(...a.normal.array);U.push(...a.uv.array);c.set(color);for(let i=0;i<a.position.count;i++)C.push(c.r,c.g,c.b);for(const i of g.index.array)I.push(o+i)}
  const g=new T.BufferGeometry();for(const [k,d,n] of [['position',P,3],['normal',Q,3],['color',C,3],['uv',U,2]])g.setAttribute(k,new T.Float32BufferAttribute(d,n));g.setIndex(I);return g}
 const M4=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z),lie=new T.Matrix4().makeRotationX(Math.PI/2)
 const turned=(color,...p)=>[new T.LatheGeometry(V2(...p),20),color,lie]
 const fins=(n,r,z,span,chord,thick,color)=>Array.from({length:n},(_,i)=>{const a=i*TAU/n;return [new T.BoxGeometry(thick,span,chord),color,new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4().makeTranslation(0,r+span/2,z))]})
 const steel=metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'object',scale:3,metal:.7,rough:.55}})
 const SOLID={
  [L_.SHELL]:join([turned(0x4b5136,[0,-.60],[.17,-.60],[.185,-.56],[.185,-.36]),turned(0xa5673a,[.185,-.36],[.199,-.35],[.199,-.27],[.185,-.26]),turned(0x4b5136,[.185,-.26],[.185,.02],[.176,.18],[.150,.36],[.105,.53]),turned(0xb9b4a4,[.105,.53],[.105,.545],[.060,.64],[.022,.70],[0,.71]),turned(0xd8b23a,[.187,-.05],[.187,.0]) ]),
  [L_.SALVO]:join([turned(0x2b2e30,[0,-.62],[.09,-.62],[.115,-.76],[.125,-.76],[.10,-.58],[.150,-.56]),turned(0xc9c6ba,[.150,-.56],[.150,.30]),turned(0x8e2f22,[.152,.12],[.152,.20]),turned(0x3b4032,[.150,.30],[.168,.34],[.168,.62],[.130,.80],[.060,.93],[0,.96]),...fins(4,.15,-.44,.19,.24,.018,0x33373a)]),
  [L_.DART]:join([turned(0x2b2e30,[0,-.20],[.020,-.20],[.028,-.24],[.031,-.24],[.026,-.19],[.036,-.185]),turned(0x6b7052,[.036,-.185],[.036,.03]),turned(0x4b5136,[.036,.03],[.050,.06],[.050,.17],[.030,.25],[.010,.29],[0,.295]),turned(0xd8b23a,[.0515,.09],[.0515,.105]),...fins(6,.034,-.13,.055,.06,.004,0x33373a)])}
 const pools={};for(const k in SOLID)pools[k]=Array.from({length:k==L_.DART?4:6},()=>{const o=mesh(scene,SOLID[k],steel,0,0,0);o.visible=false;o.userData.shadow=false;return o})
 // ---- what is under way
 const seen=new Map(),ghosts=[],darts=[],bores=[],cases=[],dir=v(),tail=v(),tip=v(),q0=new T.Quaternion(),q1=new T.Quaternion(),fwd=v(0,0,1),now_=v(),was_=v()
 let n=0,w=0,time=0,frame=0,count=0,ground=(x,z,y)=>0
 function streak(head,back,r,kind,seed,tone,gain){
  if(n>=STREAKS||gain<=0)return
  sh.setXYZW(n,head.x,head.y,head.z,r);st.setXYZW(n,back.x,back.y,back.z,kind+Math.min(.98,seed));sc.setXYZW(n++,...tone,gain)
 }
 // A trail from `from` to `to`, laid at `speed`; its newest end is `t` seconds old. False once all of it is gone.
 function wake(from,to,speed,t,look,seed){
  const s=TRAIL[look];if(t>=s.life)return false
  tail.subVectors(to,from);const whole=tail.length();if(whole<.05||w>=WAKES)return true
  const L=Math.min(whole,(s.life-t)*speed),end=t+L/speed,wide=a=>s.w+s.grow*Math.sqrt(a),thick=a=>s.a*Math.pow(Math.max(0,1-a/s.life),1.25)*(a<.05?.4+12*a:1)
  tail.multiplyScalar(-L/whole).add(to)
  wh.setXYZW(w,to.x,to.y,to.z,wide(t));wt.setXYZW(w,tail.x,tail.y,tail.z,wide(end));wf.setXYZW(w,thick(t),thick(end),seed,whole-L);wc.setXYZ(w++,...s.tone);return true
 }
 function fly(q,dt,cam,near){
  const key=q.n??q;let r=seen.get(key)
  if(!r){r={from:q.o?q.o.clone():q.p.clone().addScaledVector(q.vel,-.02),to:v(),look:lookOf(q),speed:q.vel.length(),age:0,k:q.n??count++,seed:Math.random(),off:null};
   // The rules fire from a pose of their own. The round is drawn from the bore that is seen and joins its true way soon.
   for(let i=bores.length-1;i>=0;i--)if(bores[i].t<.05&&bores[i].p.distanceToSquared(r.from)<20){r.off=bores[i].p.clone().sub(r.from);r.from=bores[i].p.clone();break}
   seen.set(key,r)}
  r.on=frame;r.age+=dt;r.to.copy(q.p);if(r.look===L_.SENSOR)return
  const speed=q.vel.length()||1,s=STREAK[r.look];let way=r.from.distanceTo(q.p);dir.copy(q.vel).divideScalar(speed)
  const at=now_.copy(q.p);if(r.off){at.addScaledVector(r.off,Math.exp(-way/22));dir.subVectors(at,was_.copy(q.p).addScaledVector(q.vel,-.01).addScaledVector(r.off,Math.exp(-Math.max(0,way-speed*.01)/22))).normalize();way=r.from.distanceTo(at)}
  if(TRAIL[r.look])wake(r.from,at,speed,0,r.look,r.seed)
  if(near&&at.distanceTo(cam.position)<near)return
  const tone=q.hostile?RED:s?.mine||AMBER
  if(s){
   const full=r.k%s.each===0,long=Math.min(way,speed*s.eye),g=s.gain*(full?1:s.dim)*(s.cool?Math.exp(-s.cool*r.age)+.12:1)
   tail.copy(at).addScaledVector(dir,-long);streak(at,tail,s.r*(full?1:.6),0,0,tone,g)
   // The coil gun leaves a thread of glowing air.
   if(s.ion){tail.copy(at).addScaledVector(dir,-Math.min(way,speed*s.ion));streak(at,tail,s.r*.45,0,0,q.hostile?RED:[.28,.50,1],s.gain*.10)}
  }
  const pool=pools[r.look];if(!pool)return
  const o=pool.find(o=>o.on!==frame);if(!o)return
  o.on=frame;o.visible=true;o.position.copy(at);o.quaternion.setFromUnitVectors(fwd,dir).multiply(q0.setFromAxisAngle(fwd,r.age*(r.look===L_.SHELL?38:9)+r.seed*6))
  if(r.look!==L_.SHELL){ // the motor burns
   const big=r.look===L_.SALVO,l=(big?2.7:.62)*rnd(1.15,.85),back=big?.74:.24
   tip.copy(at).addScaledVector(dir,-back);tail.copy(tip).addScaledVector(dir,-l);streak(tail,tip,big?.24:.062,1,Math.random(),q.hostile?[1,.72,.60]:[1,.92,.80],22);streak(tip,tip,big?.34:.085,2,Math.random(),[1,.62,.28],9)
  }
 }
 // Rounds that arrive in the instant they are fired are shown on their way all the same.
 function dart(a,b,look,speed){
  if(darts.length>40)darts.shift()
  darts.push({a:a.clone(),b:b.clone(),L:a.distanceTo(b),look,speed,s:0,fresh:true,k:count++})
  if(TRAIL[look]){if(ghosts.length>=WAKES)ghosts.shift();ghosts.push({from:a.clone(),to:b.clone(),speed,t:-a.distanceTo(b)/speed,look,seed:Math.random()})}
 }
 // Fire at the bore. `size` 1 is the rifle of a machine. `ports` blows gas out sideways through a brake.
 function bore(p,d,size=1,ports=0,tone=[1,1,1]){
  if(bores.length>24)bores.shift()
  bores.push({p:p.clone(),d:d.clone(),size,ports,tone,t:0,life:.045+.012*Math.min(4,size),seed:Math.random(),l:rnd(1.25,.8)})
 }
 function brass(p,right,upward,size=1,kind=0){
  if(cases.length>=CASES)cases.shift()
  const s=Math.sqrt(size),out=rnd(8,5.5)*s
  cases.push({p:p.clone(),v:v(right.x*out+rnd(1,-1)*s,rnd(6.5,4)*s+upward,right.z*out+rnd(1,-1)*s),q:new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2+rnd(.4,-.4),Math.atan2(right.x,right.z)+Math.PI/2,0,'YXZ')),
   axis:v(rnd(1,-1),rnd(1,-1),rnd(1,-1)).normalize(),spin:rnd(26,12),size:.44*size,kind,age:0,life:rnd(2.6,1.9),floor:ground(p.x,p.z,p.y+.2)})
 }
 function update(dt,shots,cam,near=0){
  time+=dt;frame++;n=w=0
  for(const k in pools)for(const o of pools[k])o.visible=false
  for(const q of shots)fly(q,dt,cam,near)
  for(const [k,r] of seen)if(r.on!==frame){if(TRAIL[r.look]&&ghosts.length<WAKES)ghosts.push({from:r.from,to:r.to.clone(),speed:r.speed,t:0,look:r.look,seed:r.seed});seen.delete(k)}
  let j=0;for(const g of ghosts){g.t+=dt
   if(g.t<0){tip.lerpVectors(g.to,g.from,-g.t*g.speed/Math.max(.01,g.from.distanceTo(g.to)));wake(g.from,tip,g.speed,0,g.look,g.seed);ghosts[j++]=g}
   else if(wake(g.from,g.to,g.speed,g.t,g.look,g.seed))ghosts[j++]=g}
  ghosts.length=j
  j=0;for(const q of darts){
   const s=STREAK[q.look],long=q.speed*s.eye*.55;q.s+=q.speed*(q.fresh?Math.min(dt,.012):dt);q.fresh=false
   if(q.s-long>=q.L)continue
   darts[j++]=q;const full=q.k%s.each===0;dir.subVectors(q.b,q.a).divideScalar(q.L||1)
   tip.copy(q.a).addScaledVector(dir,Math.min(q.s,q.L));tail.copy(q.a).addScaledVector(dir,Math.max(0,q.s-long))
   if(!near||tip.distanceTo(cam.position)>near)streak(tip,tail,s.r*(full?1:.65),0,0,s.mine||AMBER,s.gain*(full?1:s.dim))
  }
  darts.length=j
  j=0;for(const b of bores){
   const t=b.t/b.life;b.t+=dt;if(t>=1)continue
   bores[j++]=b;const g=(1-t)*(1-t*.5),l=b.size*b.l*(1.5+.9*t)
   tail.copy(b.p).addScaledVector(b.d,l);streak(tail,b.p,b.size*(.25+.10*t),1,b.seed,b.tone,34*g)
   tip.copy(b.p).addScaledVector(b.d,.22*b.size);streak(tip,tip,b.size*(.42+.12*b.l),2,b.seed,[b.tone[0],b.tone[1]*.62,b.tone[2]*.28],20*g)
   if(b.ports)for(const e of [-1,1]){dir.set(-b.d.z*e,.12,b.d.x*e).normalize().addScaledVector(b.d,-.42).normalize();tip.copy(b.p).addScaledVector(b.d,-.32*b.size);tail.copy(tip).addScaledVector(dir,l*.8*b.ports);streak(tail,tip,b.size*.2,1,(b.seed+.37*e+1)%1,b.tone,26*g)}
  }
  bores.length=j
  j=0;for(const c of cases){
   c.age+=dt;if(c.age>=c.life)continue
   c.v.y-=(c.size<.2?9.8:19.5)*dt;c.p.addScaledVector(c.v,dt);c.q.premultiply(q1.setFromAxisAngle(c.axis,c.spin*dt))
   const low=c.floor+c.size*.16;if(c.p.y<low&&c.v.y<0){c.p.y=low;c.v.y*=-.34;c.v.x*=.55;c.v.z*=.55;c.spin*=.5;if(c.v.y<.5){c.v.y=0;c.spin=0}}
   ca.setXYZW(j,c.p.x,c.p.y,c.p.z,c.size*clamp((c.life-c.age)*5));cq.setXYZW(j,c.q.x,c.q.y,c.q.z,c.q.w);ck.setX(j,c.kind);cases[j++]=c
  }
  cases.length=cg.instanceCount=j;shells.visible=j>0;if(j){send([ca,cq],j,4);send([ck],j,1)}
  sg.instanceCount=n;fire.visible=n>0;if(n)send([sh,st,sc],n,4)
  wg.instanceCount=w;trail.visible=w>0;if(w){send([wh,wt,wf],w,4);send([wc],w,3)}
 }
 return {update,dart,bore,brass,streak,steel,join,turned,fins,place(floor){ground=floor},clear(){seen.clear();ghosts.length=darts.length=bores.length=cases.length=0;update(0,[],{position:v()})}}
}
