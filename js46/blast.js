// Fire, smoke, dust, sparks and the light they throw. Puffs are soft sprites that are shaded
// like small clouds: lit by the sun and the sky, eroded by noise as they age, glowing from the
// inside while hot. Only the graphics-card renderer uses this file.
import {T,clamp} from './parts.js'
import {G,airGLSL} from './gfx.js'
const TAU=Math.PI*2,rnd=(a=1,b=0)=>b+Math.random()*(a-b)
const outs='layout(location=0) out highp vec4 O;layout(location=1) out highp vec4 N;layout(location=2) out highp vec4 M;'
export function blast(scene,PUFFS=150,SPARKS=220){
 const puffs=[],sparks=[],tone=new T.Color(),eye=new T.Vector3()
 const lamp={at:new T.Vector3(),color:new T.Color(),power:0,life:0,max:1,reach:1}
 let ground=(x,z,y)=>0
 // ---- puffs
 const quad=new T.InstancedBufferGeometry();quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3])
 const A=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*k),k);a.setUsage(T.DynamicDrawUsage);return a}
 const pa=A(PUFFS,4),pb=A(PUFFS,4),pc=A(PUFFS,4);quad.setAttribute('aAt',pa);quad.setAttribute('aLife',pb);quad.setAttribute('aTone',pc);quad.instanceCount=0
 const uni={uSky:{value:new T.Color(1,1,1)},uLow:{value:new T.Color(.5,.5,.5)}};for(const k of ['gNoise','gHaze','gFog','gSun','gSunC','gScat','gMurk','gFlash','gFlashC'])uni[k]=G[k]
 const cloud=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:uni,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`in vec4 aAt;in vec4 aLife;in vec4 aTone;out vec2 vQ;out vec3 vP;out vec4 vL;out vec4 vT;out vec3 vR;out vec3 vU;out float vF;out float vG;out vec4 vAir;
  uniform sampler2D gHaze;uniform vec4 gFog;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gScat;uniform vec4 gMurk;
  ${airGLSL}
  void main(){vAir=gAir(aAt.xyz);vG=max(1.2,aAt.w*.6);float s=sin(aLife.y),c=cos(aLife.y);vec2 q=mat2(c,s,-s,c)*position.xy;vR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vU=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
   vQ=position.xy;vP=aAt.xyz+(vR*q.x+vU*q.y)*aAt.w;vL=aLife;vT=aTone;float near_=distance(aAt.xyz,cameraPosition);vF=smoothstep(.9*aAt.w,2.6*aAt.w+1.5,near_);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  fragmentShader:`precision highp float;in vec2 vQ;in vec3 vP;in vec4 vL;in vec4 vT;in vec3 vR;in vec3 vU;in float vF;in float vG;in vec4 vAir;${outs}
  uniform sampler2D gNoise;uniform vec3 gSun;uniform vec3 gSunC;uniform vec4 gFlash;uniform vec3 gFlashC;uniform vec3 uSky;uniform vec3 uLow;
  // The haze in front of a puff is worked out once for the whole of it.
  void main(){N=vec4(0.);M=vec4(0.);float r=dot(vQ,vQ);if(r>1.)discard;float age=vL.x;vec2 u=vQ*.16+vec2(vL.z,vL.z*7.3);
   vec4 a=texture(gNoise,u+vec2(0.,age*.05)),b=texture(gNoise,u*2.7-vec2(0.,age*.11));float n=a.r*.62+b.g*.5;
   float body=(1.-r)*1.25+n*1.15-.86-age*.55*vL.w;float d=smoothstep(0.,.55,body);if(d<=.004)discard;
   // Keep the puff from being cut off where it meets the ground, and from filling the lens.
   float soft=smoothstep(0.,1.,(vP.y-vT.w)/vG)*.97+.03;d*=soft*vF;if(d<=.004)discard;
   float s=sin(vL.y),c=cos(vL.y);vec2 q=mat2(c,s,-s,c)*(vQ+(vec2(a.g,b.r)-.5)*.9);vec3 n3=normalize(vR*q.x+vU*q.y+cross(vR,vU)*sqrt(max(.05,1.-dot(q,q))));
   bool warm=vT.x>=1.5;float hot=warm?max(0.,vT.x-2.):0.;vec3 tone=warm?vec3(.17,.155,.145):vec3(vT.x,vT.y,vT.z);
   float wrap=clamp(dot(n3,gSun)*.6+.4,0.,1.),thick=clamp(body*1.4,0.,1.);
   vec3 lit=gSunC*wrap*wrap*(1.-.45*thick)*.32+mix(uLow,uSky,n3.y*.5+.5);
   if(gFlash.w>0.){vec3 f=gFlash.xyz-vP;float fd=length(f);lit+=gFlashC*pow(clamp(1.-fd/gFlash.w,0.,1.),2.)*(.35+.65*clamp(dot(n3,f/max(fd,.01)),0.,1.))/(1.+fd*fd*.02)*.3;}
   vec3 col=tone*lit;float al=d*(1.-smoothstep(.55,1.,age))*vL.w;
   if(hot>0.){float h=clamp(hot*(body*1.5+n*.5)*(1.-age*1.5),0.,1.6);vec3 fire=vec3(1.,.33,.06)*h*h*20.+vec3(1.,.74,.36)*pow(h,5.)*20.;col+=fire;al=max(al,d*min(1.,h*2.)*(1.-smoothstep(.75,1.,age)));}
   col=mix(vAir.rgb,col,vAir.a);O=vec4(col*al,al);}`})
 const smoke=new T.Mesh(quad,cloud);smoke.frustumCulled=false;smoke.renderOrder=30;smoke.userData.scenery=true;smoke.userData.shadow=false;scene.add(smoke)
 // ---- sparks: short streaks along their own flight
 const line=new T.InstancedBufferGeometry();line.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));line.setIndex([0,1,2,0,2,3])
 const sa=A(SPARKS,4),sb=A(SPARKS,4);line.setAttribute('aAt',sa);line.setAttribute('aDir',sb);line.instanceCount=0
 const ember=new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`in vec4 aAt;in vec4 aDir;out vec2 vQ;out float vH;void main(){vec3 a=aAt.xyz,b=a-aDir.xyz;vec3 p=mix(b,a,position.y);vec3 s=normalize(cross(aDir.xyz+vec3(1e-4),cameraPosition-p)+vec3(1e-5));float w=max(aDir.w,length(cameraPosition-p)*.00085);p+=s*position.x*w;vQ=position.xy;vH=aAt.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`precision highp float;in vec2 vQ;in float vH;${outs}void main(){N=vec4(0.);M=vec4(0.);float k=(1.-abs(vQ.x))*smoothstep(0.,.7,vQ.y);O=vec4(mix(vec3(1.,.24,.04),vec3(1.,.74,.38),vH)*k*vH*46.,0.);}`})
 const rain=new T.Mesh(line,ember);rain.frustumCulled=false;rain.renderOrder=31;rain.userData.scenery=true;rain.userData.shadow=false;scene.add(rain)
 const puff=(x,y,z,o)=>{if(puffs.length>=PUFFS){let k=0;for(let i=1;i<puffs.length;i++)if(puffs[i].age/puffs[i].life>puffs[k].age/puffs[k].life)k=i;puffs.splice(k,1)}
  puffs.push({x,y,z,vx:0,vy:0,vz:0,a:.8,size:1,grow:1,life:1,age:0,spin:rnd(.5,-.5),turn:rnd(TAU),seed:rnd(9),drag:1.6,rise:0,hot:0,tone:[.34,.33,.32],floor:-1e4,...o})}
 const spark=(p,speed,size,life,up=.2)=>{if(sparks.length>=SPARKS)sparks.shift();const a=rnd(TAU),c=rnd(1,-up),s=Math.sqrt(Math.max(0,1-c*c)),q=speed*rnd(1,.35);sparks.push({x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*s*q,vy:c*q,vz:Math.sin(a)*s*q,size,life:life*rnd(1.1,.5),age:0,floor:ground(p.x,p.z,p.y+1)})}
 function light(p,power,reach,life,color=0xff9a4a){
  const near=clamp(1-eye.distanceTo(p)/(reach*5+160));if(power*near<lamp.power*(lamp.life/lamp.max)*.9)return
  lamp.at.copy(p);lamp.at.y+=reach*.05;lamp.color.set(color);lamp.power=power*near;lamp.life=lamp.max=life;lamp.reach=reach
 }
 // A hit, or a whole machine going up.
 function burst(p,scale=1,big=false){
  const f=ground(p.x,p.z,p.y+2),low=p.y-f<9*scale
  if(big){
   const k=clamp(scale,.35,1.6)
   for(let i=0;i<13;i++){const a=rnd(TAU),r=rnd(3.4)*k;puff(p.x+Math.cos(a)*r,p.y+rnd(4,-1)*k,p.z+Math.sin(a)*r,{hot:rnd(1.25,.7),size:rnd(4.6,2.4)*k,grow:rnd(4.6,2.2)*k,life:rnd(1.25,.6),vx:Math.cos(a)*rnd(16,3)*k,vz:Math.sin(a)*rnd(16,3)*k,vy:rnd(13,1)*k,drag:3.1,rise:9,a:.95,floor:f})}
   for(let i=0;i<15;i++){const a=rnd(TAU),r=rnd(4)*k,t=rnd(.27,.13);puff(p.x+Math.cos(a)*r,p.y+rnd(5)*k,p.z+Math.sin(a)*r,{size:rnd(4,2)*k,grow:rnd(5.4,3)*k,life:rnd(3.2,1.7),vx:Math.cos(a)*rnd(9,1)*k,vz:Math.sin(a)*rnd(9,1)*k,vy:rnd(9,2)*k,drag:1.7,rise:4.6,a:rnd(.72,.48),tone:[t,t*.96,t*.92],floor:f})}
   if(low)for(let i=0;i<12;i++){const a=i/12*TAU+rnd(.3);puff(p.x+Math.cos(a)*3*k,f+1.4*k,p.z+Math.sin(a)*3*k,{size:2.2*k,grow:4.6*k,life:rnd(2.2,1.2),vx:Math.cos(a)*rnd(34,20)*k,vz:Math.sin(a)*rnd(34,20)*k,vy:rnd(2.5),drag:3.4,a:.5,tone:dust,floor:f})}
   for(let i=0;i<54;i++)spark(p,46*k,.075*k,1.5,.1)
   light(p,560*k,95*k,.62)
  }else{
   for(let i=0;i<2;i++)puff(p.x,p.y,p.z,{hot:rnd(1.1,.7),size:.75*scale,grow:2.6*scale,life:rnd(.26,.14),vx:rnd(3,-3)*scale,vy:rnd(4)*scale,vz:rnd(3,-3)*scale,a:.8})
   for(let i=0;i<3;i++)puff(p.x,p.y,p.z,{size:.7*scale,grow:rnd(2.6,1.4)*scale,life:rnd(1.1,.5),vx:rnd(6,-6)*scale,vy:rnd(6)*scale,vz:rnd(6,-6)*scale,drag:3,a:.55,tone:low?dust:[.25,.245,.24],floor:f})
   for(let i=0,n=scale>.5?13:7;i<n;i++)spark(p,30*Math.max(.3,scale),.034*Math.max(.35,scale),.55,.3)
   light(p,60*scale,30*Math.max(.4,scale),.16)
  }
 }
 // Steel hit by a round: a white-hot core, a fan of sparks, a scrap of dark smoke that stays a moment.
 function struck(p,k,first=true){
  if(first){
   for(let i=0;i<3;i++)puff(p.x,p.y,p.z,{hot:rnd(1.5,1.05),size:.62*k,grow:2.1*k,life:rnd(.27,.13),vx:rnd(5,-5)*k,vy:rnd(5,-1)*k,vz:rnd(5,-5)*k,a:.95})
   puff(p.x,p.y,p.z,{size:.8*k,grow:2.5*k,life:rnd(.95,.6),vx:rnd(3,-3),vy:rnd(4,1),vz:rnd(3,-3),drag:3,rise:1.4,a:.5,tone:[.15,.145,.14]})
   light(p,150*k,34*Math.max(.7,k),.17,0xffb468)
  }
  for(let i=0,n=first?13:4;i<n;i++)spark(p,34*Math.max(.6,k),.042*k,.5,.35)
 }
 let dust=[.42,.39,.34]
 // Gas and a little smoke at the bore.
 // Guns that fire fast blow away the smoke of the last shot; theirs must not stand before the target.
 function muzzle(p,size,color,thin=false){
  for(let i=0;i<2;i++)puff(p.x+rnd(.2,-.2)*size,p.y+rnd(.2,-.2)*size,p.z+rnd(.2,-.2)*size,{size:.16*size,grow:.75*size,life:thin?rnd(.42,.22):rnd(1,.45),vx:rnd(2,-2)*(thin?2.4:1),vy:rnd(2.4)*(thin?2:1),vz:rnd(2,-2)*(thin?2.4:1),drag:3,rise:1.5,a:thin?.13:.34,tone:[.5,.49,.48]})
  light(p,size*17,9+size*7,.09,color)
 }
 // The big gun. Fire ahead of the brake, two jets out of its ports, smoke that hangs, dust blown off the ground.
 const ax=new T.Vector3()
 function cannon(p,d){
  ax.set(-d.z,0,d.x).normalize()
  for(let i=0;i<5;i++){const k=1+i*1.15,s=rnd(30,18);puff(p.x+d.x*k,p.y+d.y*k,p.z+d.z*k,{hot:rnd(1.25,.85),size:rnd(1.5,.9),grow:rnd(2.6,1.4),life:rnd(.2,.1),vx:d.x*s,vy:d.y*s,vz:d.z*s,drag:6,a:.95})}
  for(const e of [-1,1])for(let i=0;i<4;i++){const s=rnd(26,12)*e;puff(p.x-d.x*.6,p.y-d.y*.6,p.z-d.z*.6,{hot:i<2?rnd(1.1,.7):0,size:rnd(.9,.5),grow:rnd(2.8,1.5),life:i<2?rnd(.17,.1):rnd(1.5,.8),vx:ax.x*s-d.x*7,vy:rnd(3,-1),vz:ax.z*s-d.z*7,drag:4.6,rise:1.2,a:i<2?.9:.42,tone:[.46,.45,.43]})}
  for(let i=0;i<5;i++){const k=rnd(5,.5);puff(p.x+d.x*k,p.y+d.y*k,p.z+d.z*k,{size:rnd(1.3,.7),grow:rnd(3.2,1.8),life:rnd(2.2,1.1),vx:d.x*rnd(12,3)+rnd(2,-2),vy:rnd(2.6,.4),vz:d.z*rnd(12,3)+rnd(2,-2),drag:2.6,rise:1.3,a:rnd(.42,.24),tone:[.42,.41,.4]})}
  for(let i=0;i<9;i++)spark(p,26,.04,.3,.2)
  const f=ground(p.x,p.z,p.y+1);if(p.y-f<17)for(let i=0;i<14;i++){const a=rnd(TAU);puff(p.x+Math.cos(a)*rnd(3.4,1),f+.6,p.z+Math.sin(a)*2.5,{size:rnd(2.6,1.2),grow:rnd(5.6,3.2),life:rnd(1.3,.6),vx:Math.cos(a)*rnd(22,8),vz:Math.sin(a)*rnd(22,8),vy:rnd(1.2,.2),drag:3.2,rise:.4,a:rnd(.2,.09),tone:dust,floor:f})}
  light(p,330,80,.13,0xffb066)
 }
 // A thin line of smoke behind a shell in flight.
 function trace(p,vel,dt){const n=vel.length()*dt;for(let k=0;k<n;k+=2.6)if(Math.random()<.8)puff(p.x-vel.x*dt*k/n,p.y-vel.y*dt*k/n,p.z-vel.z*dt*k/n,{size:.2,grow:rnd(.75,.4),life:rnd(.75,.4),vx:rnd(.8,-.8),vy:rnd(.8,-.4),vz:rnd(.8,-.8),drag:2,a:.26,tone:[.62,.61,.6]})}
 // A wreck goes on burning: a column of dark smoke with a glow at its foot.
 function smoulder(p,k=1){
  const t=rnd(.36,.2),x=rnd(1.5,-1.5)*k,z=rnd(1.5,-1.5)*k
  puff(p.x+x,p.y,p.z+z,{size:1.3*k,grow:rnd(5.2,3)*k,life:rnd(4,2.4),vx:rnd(1.6,-.2),vz:rnd(1.6,-.2),vy:rnd(6,3.4)*k,drag:.45,rise:1.2,a:rnd(.92,.68),tone:[t,t*.96,t*.92]})
  if(Math.random()<.85)puff(p.x+x*.7,p.y-1.4*k,p.z+z*.7,{hot:rnd(1.2,.75),size:.8*k,grow:1.9*k,life:rnd(.7,.35),vy:rnd(6,2.4)*k,rise:5,a:.95})
  if(Math.random()<.2){for(let i=0;i<5;i++)spark(p,11*k,.035*k,.9,-.2);light(p,rnd(150,80)*k,30*k,.24,0xff7a30)}
 }
 // Ground stirred up by jets, landings and hulls coming down.
 function stir(p,size,n=1,out=0){const f=ground(p.x,p.z,p.y+1);for(let i=0;i<n;i++){const a=rnd(TAU);puff(p.x+Math.cos(a)*size,f+.5*size,p.z+Math.sin(a)*size,{size:.7*size,grow:2.4*size,life:rnd(1.7,.8),vx:Math.cos(a)*rnd(4+out,1+out*.4),vz:Math.sin(a)*rnd(4+out,1+out*.4),vy:rnd(2.4,.5),drag:2.6,rise:.6,a:rnd(.44,.24),tone:dust,floor:f})}}
 function water(p,size){const w=[.82,.88,.9];for(let i=0;i<20;i++){const a=rnd(TAU),r=rnd(3)*size;puff(p.x+Math.cos(a)*r,p.y,p.z+Math.sin(a)*r,{size:rnd(1.3,.6)*size,grow:rnd(2.4,1)*size,life:rnd(1.2,.6),vx:Math.cos(a)*rnd(8,2)*size,vz:Math.sin(a)*rnd(8,2)*size,vy:rnd(20,8)*(.45+size*.4),drag:.8,rise:-19,a:.7,tone:w,floor:p.y-1})}}
 function update(dt,cam){
  if(cam)eye.copy(cam.position)
  let j=0;for(const q of puffs){q.age+=dt;if(q.age>=q.life)continue;const k=Math.exp(-q.drag*dt);q.vx*=k;q.vz*=k;q.vy=q.vy*k+q.rise*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.turn+=q.spin*dt;puffs[j++]=q}
  puffs.length=j;for(const q of puffs)q.far=(q.x-eye.x)**2+(q.y-eye.y)**2+(q.z-eye.z)**2
  puffs.sort((a,b)=>b.far-a.far)
  puffs.forEach((q,i)=>{const t=q.age/q.life,e=1-(1-t)**2.4;pa.setXYZW(i,q.x,q.y,q.z,q.size+q.grow*e);pb.setXYZW(i,t,q.turn,q.seed,q.a);if(q.hot)pc.setXYZW(i,2+q.hot,0,0,q.floor);else pc.setXYZW(i,...q.tone,q.floor)})
  quad.instanceCount=j;smoke.visible=j>0;if(j)for(const a of [pa,pb,pc]){a.clearUpdateRanges();a.addUpdateRange(0,j*4);a.needsUpdate=true}
  j=0;for(const q of sparks){q.age+=dt;if(q.age>=q.life)continue;q.vy-=24*dt;const k=Math.exp(-1.1*dt);q.vx*=k;q.vy*=k;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<q.floor+.05&&q.vy<0){q.y=q.floor+.05;q.vy*=-.34;q.vx*=.6;q.vz*=.6}sparks[j++]=q}
  sparks.length=j;sparks.forEach((q,i)=>{const h=1-q.age/q.life;sa.setXYZW(i,q.x,q.y,q.z,h*h*.95+.05);sb.setXYZW(i,q.vx*.034,q.vy*.034,q.vz*.034,q.size)})
  line.instanceCount=j;rain.visible=j>0;if(j)for(const a of [sa,sb]){a.clearUpdateRanges();a.addUpdateRange(0,j*4);a.needsUpdate=true}
  lamp.life=Math.max(0,lamp.life-dt)
 }
 return {puff,spark,uni,burst,struck,muzzle,cannon,trace,stir,smoulder,water,light,update,
  // The renderer asks for the light of the moment just before it draws.
  shine(){const k=lamp.life/lamp.max;G.gFlash.value.set(lamp.at.x,lamp.at.y,lamp.at.z,k>0?lamp.reach:0);G.gFlashC.value.copy(lamp.color).multiplyScalar(lamp.power*k*k)},
  place(floor,tint,sky,low){ground=floor;dust=tint;uni.uSky.value.copy(sky);uni.uLow.value.copy(low)},
  clear(){puffs.length=sparks.length=0;lamp.life=0;update(0)}}
}
