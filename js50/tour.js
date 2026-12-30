// On foot through the carrier KAZAKIRI: the rooms (ship.js and friends) with their stored light, doors and
// lifts, the crew, the four machines in their bays, and the sea the ship flies over. Like the launch film it
// borrows the renderer and gives everything back afterwards. The controls and signs over it are in stroll.js.
import {T,v,TAU,clamp,mix,ease,group,mesh,flat,metal,binary} from './parts.js'
import {G,turnGLSL} from './gfx.js'
import {SKIES} from './sky.js'
import {Rig} from './rig.js'
import {previewPilot,gait} from './gait.js'
import {construct,homeOf} from './berth.js'
import {ROOMS,DOORS,DECKS} from './ship.js'
import {SHEETS,paint} from './signs.js'
import {BAYS,BERTH} from './rooms.js'
import {CREW,SPOTS} from './tales.js'
import {uniform} from './uniforms.js'
import {exterior,HULL} from './exterior.js'
const LIVE=new Set(['hull','tower','deck','wings']),RAD=.27,TALL=1.74,EYE=1.62
const hazeOf=(r,g,b)=>{const t=new T.DataTexture(new Float32Array([r,g,b,1,r,g,b,1]),2,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t}
const picture=async src=>{const m=new Image();m.src=src;await m.decode();return m}
function light(img){const t=new T.Texture(img);t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
// ---- finishes ---------------------------------------------------------------------------------------
function finishes(prints,screens){
 const made={},B={G_BAKE:1,G_OPEN:1},vc={vertexColors:true},world=(nrm,scale,metalness,rough,bump=.7,more={})=>metal(0xffffff,{...vc,pbr:{nrm,space:'world',scale,metal:metalness,rough,bump,defines:B,own:false,...more}}),plain=(rough,m=0,more={})=>metal(0xffffff,{...vc,...more,pbr:{nrm:null,rough,metal:m,defines:B}})
 const list={
  paint:()=>world('steel',.23,.06,1.02,.55,{tint:.55}),enamel:()=>world('enamel',.45,.02,.95,.5,{tint:1}),chrome:()=>world('enamel',.6,.8,.66,.5,{tint:.6}),metal:()=>world('steel',.41,.78,.78,.6,{tint:.6}),dark:()=>world('rubber',.9,0,.95,.5),deck:()=>world('rubber',.31,.02,.60,.35,{tint:.7}),floor:()=>world('cement',.085,.04,.50,.35),
  tread:()=>world('checker',.62,.55,.86,.9),cloth:()=>world('cloth',1.5,0,1.05,.8),carpet:()=>world('cloth',.8,0,1.18,1.2),leather:()=>world('rubber',2.2,0,.82,.8),wood:()=>world('wood',.55,0,.95,.4,{tint:1}),plank:()=>world('plank',.42,0,.95,.45,{tint:1}),tile:()=>world('tile',.5,0,1,.6),card:()=>world('cement',.9,0,1.1,.25),
  gloss:()=>plain(.22),plastic:()=>plain(.46),food:()=>plain(.42),leaf:()=>plain(.55),mirror:()=>metal(0xdfe8ea,{pbr:{nrm:null,rough:.05,metal:1,defines:{G_OPEN:1}}}),bath:()=>metal(0xffffff,{...vc,transparent:true,opacity:.62,depthWrite:false,pbr:{nrm:null,rough:.06,metal:0,defines:B}}),
  glass:()=>metal(0x9fb6bd,{transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,pbr:{nrm:null,rough:.04,metal:0,defines:B}}),
  shade:()=>metal(0x121b22,{transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide,pbr:{nrm:null,rough:.05,metal:0,defines:B}}),
  print:()=>metal(0xffffff,{...vc,map:prints,alphaTest:.42,pbr:{nrm:'steel',space:'world',scale:.23,metal:.02,rough:1,bump:.25,tint:.3,own:false,defines:B}}),
  screen:()=>flat(0xffffff,{map:screens,glow:1.15}),visor:()=>metal(0xffffff,{...vc,pbr:{nrm:null,rough:.07,metal:.2,defines:{G_OPEN:1}}}),lamp:()=>flat(0xffffff,{...vc,glow:4.6}),dim:()=>flat(0xffffff,{...vc,glow:2.1}),lampx:()=>flat(0xffffff,{...vc,glow:5}),jet:()=>flat(0xffffff,{...vc,glow:5}),
  hull:()=>metal(0xffffff,{...vc,pbr:{nrm:'steel',space:'world',scale:.085,metal:.16,rough:1.12,bump:.8,tint:.4,own:false,defines:{G_OPEN:1}}}),treadx:()=>metal(0xffffff,{...vc,pbr:{nrm:'checker',space:'world',scale:.62,metal:.5,rough:1,bump:.8,own:false,defines:{G_OPEN:1}}}),metalx:()=>metal(0xffffff,{...vc,pbr:{nrm:'steel',space:'world',scale:.4,metal:.5,rough:.9,own:false,defines:{G_OPEN:1}}}),
  hullprint:()=>metal(0xffffff,{...vc,map:prints,alphaTest:.42,pbr:{nrm:'steel',space:'world',scale:.085,metal:.1,rough:1.1,bump:.5,own:false,defines:{G_OPEN:1}}})
 }
 return {get(k,live,clean){k=clean&&!live&&k==='paint'?'enamel':clean&&!live&&k==='metal'?'chrome':live&&(k==='metal'||k==='dark'||k==='paint')?'metalx':live&&k==='print'?'hullprint':k;return made[k]??=list[k]()},all:made}
}
const LINEAR=new Float32Array(256).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4})
export function voyage(E){
 const {renderer,pipe,heavens,assemble,makePilot,skin,dressUp}=E,pmrem=heavens.pmrem,cam=new T.PerspectiveCamera(70,1.6,.06,60000),scene=new T.Scene();scene.fog=new T.FogExp2(0,.001)
 const key=new T.DirectionalLight(0xffffff,1);scene.add(key,key.target)
 function roomLight(list,wall,floor,roof){
  const s=new T.Scene(),cube=new T.BoxGeometry(),put=(c,x,y,z,w,h,d)=>{const m=new T.Mesh(cube,new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{c:{value:new T.Vector3(...c)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform vec3 c;out vec4 O;void main(){O=vec4(c,1.);}'}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)}
  put(wall,0,0,0,40,16,40);put(floor,0,-7.8,0,39,.1,39);put(roof,0,7.8,0,39,.1,39);for(const q of list)put(...q);const map=pmrem.fromScene(s,.015,.1,90).texture;for(const o of s.children)o.material.dispose();cube.dispose();return map
 }
 // Two long lamps under the ceiling, brighter walls, a darker floor: what polished things see indoors.
 const inside=roomLight([[[9,9.4,9.8],-6,7.5,0,1.6,.2,30],[[9,9.4,9.8],6,7.5,0,1.6,.2,30]],[.95,.95,.94],[.42,.42,.42],[.8,.8,.8]),hazeIn=hazeOf(.20,.21,.22)
 const fleet=[],folk=[],zones=new Map(),doors=[],mats={},crew=[],machines=[];let Y=null,F=null,prints=null,screens=null,sea=null,holo=null,big=[],toys=[],lampList=[],grid=null,ready=false
 const S={talk:null,alarm:false,zone:'hangar',p:v(2,0,14.6),yaw:0,pitch:0,vy:0,eye:EYE,step:0,speed:0,outer:false,third:false,sit:null,t:0,fly:null,lift:null,shown:new Set(),walked:0,cycle:0,body:0}
 const me=E.hero,look_=()=>SKIES[S.night?4:1]
 // ---- putting it together ----------------------------------------------------------------------------
 const attr=(a,n,norm=false)=>new T.BufferAttribute(a,n,norm)
 function shape(bin,sheets,points,take){
  const n=bin.count,g=new T.BufferGeometry(),c=new Uint16Array(n*4),q=new Int8Array(n*4),l=new Float32Array(n*4)
  for(let i=0;i<n;i++){
   const k=bin.c[i];c[4*i]=LINEAR[k>>16&255]*65535;c[4*i+1]=LINEAR[k>>8&255]*65535;c[4*i+2]=LINEAR[k&255]*65535;c[4*i+3]=65535
   for(let a=0;a<3;a++)q[4*i+a]=Math.round(bin.n[3*i+a]*127)
   const s=bin.l[i];if(s>=0){const e=sheets(s);l[4*i]=(e[0]+bin.a[2*i]*e[2])/e[5];l[4*i+1]=(e[1]+bin.a[2*i+1]*e[3])/e[6];l[4*i+2]=e[4];l[4*i+3]=1}else if(take){const o=take(),f=2**(points[o+3]-128)/255;l[4*i]=points[o]*f;l[4*i+1]=points[o+1]*f;l[4*i+2]=points[o+2]*f}
  }
  g.setAttribute('position',attr(Float32Array.from(bin.p),3));g.setAttribute('normal',attr(q,4,true));g.setAttribute('color',attr(c,4,true));g.setAttribute('uv',attr(Float32Array.from(bin.u),2));g.setAttribute('aL',attr(l,4));g.setIndex(attr(n<65536?Uint16Array.from(bin.i):Uint32Array.from(bin.i),1));g.computeBoundingSphere();return g
 }
 async function build(tick,go,more){
  const rest=()=>new Promise(r=>setTimeout(r,0)),info=await fetch('ship.json').then(r=>r.json())
  const got=Promise.all([binary('ship'),picture('ship-a.webp'),picture('ship-b.webp'),exterior('kaza1'),exterior('kaza2')]);let n=0
  const it=construct();for(;;){const q=it.next();await rest();if(!go())return false;tick(.06+.06*++n);if(q.done){Y=q.value;break}}
  const [raw,a,b,shell,small]=await got;tick(.48);const head=new DataView(raw),points=new Uint8Array(raw,info.sheets*12)
  if(Y.sheets.length!==info.sheets)throw Error('light of another ship: '+Y.sheets.length+' / '+info.sheets)
  G.gLmA.value=light(a);G.gLmB.value=light(b)
  const ink=await Promise.all([0,1].map(i=>paint(i,rest)));if(!go())return false;tick(.62)
  ;[prints,screens]=ink.map((c,i)=>{const small=innerWidth*innerHeight<5e5&&!i;let k=c;if(small){k=document.createElement('canvas');k.width=c.width*.75;k.height=c.height*.75;const g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,k.width,k.height);c.width=c.height=1}const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})
  F=finishes(prints,screens)
  const sheets=s=>{const o=s*12;return [head.getUint16(o,true),head.getUint16(o+2,true),head.getUint16(o+4,true),head.getUint16(o+6,true),head.getFloat32(o+8,true),info.W,info.H]};let at=0;const take=()=>{const o=at;at+=4;return o}
  const spec=new Map(Y.doors.map(d=>[d.id,d]))
  for(const [name,bins] of Y.zones){
   const live=LIVE.has(homeOf(name)),door=name.startsWith('d:')?name.split(':'):null;let root
   if(door){const d=spec.get(door[1]);d.leaves??=Array.from({length:d.n},()=>{const g=group(scene);g.visible=false;return g});root=d.leaves[+door[2]]}
   else{root=group(scene);root.visible=false;zones.set(name,root)}
   for(const [k,bin] of bins){
    const o=new T.Mesh(shape(bin,sheets,points,live?null:take),F.get(k,live,!/^(hangar|shop|engine)$/.test(homeOf(name))));root.add(o);o.userData.shadow=live&&!['jet','lampx','hullprint','visor'].includes(k);o.renderOrder=k==='glass'||k==='shade'||k==='bath'?5:0
    if(!door){o.matrixAutoUpdate=false;o.userData.scenery=true}
   }
   if(n++%6===0){await rest();if(!go())return false}
  }
  Y.zones=null;Y.sheets=null
  // The great shape of the ship: her hull, and apart from it what lies out to the sides, which the windows show
  for(const q of shell){const name=q.zone===HULL?'hull':'wings';let root=zones.get(name);if(!root){root=group(scene);root.visible=false;zones.set(name,root)}const o=new T.Mesh(q.geometry,F.get(q.kind,true));root.add(o);o.userData.shadow=false;o.userData.scenery=true}
  // Shadows come from the lighter shape, drawn in by a hand's breadth or two so that it never darkens the plates it stands for
  for(const q of small){if(q.kind!=='hull')continue;const g=new T.BufferGeometry(),p=q.geometry.attributes.position.array.slice(),n=q.geometry.attributes.normal.array;for(let i=0,k=0;i<p.length;i+=3,k+=4)for(let a=0;a<3;a++)p[i+a]-=n[k+a]/127*.4;g.setAttribute('position',attr(p,3));g.setIndex(q.geometry.index);g.computeBoundingSphere();const o=new T.Mesh(g);o.layers.set(3);o.userData.settled=o.userData.scenery=true;zones.get(q.zone===HULL?'hull':'wings').add(o)}
  // and small under glass, in the lobby of the officers' deck and in the captain's cabin
  {const coat=metal(0xa8a8a8,{vertexColors:true,pbr:{nrm:null,rough:.42,metal:.06}});for(const [zone,x,y,z] of [['lobbyA',0,16.59,22.74],['captain',-16.6,16.59,38]]){const g=group(scene,x,y,z);g.rotation.y=Math.PI/2;g.scale.setScalar(.0034);for(const q of small){if(q.kind==='lampx'||q.kind==='jet')continue;const o=mesh(g,q.geometry,coat,0,0,27.5);o.userData.shadow=false}toys.push({mesh:g,zone})}}
  for(const d of Y.doors)if(d.leaves){d.open=0;d.want=false;doors.push(d)}
  // Lamps for what moves: the crew and the machines
  lampList=Y.lamps.filter(l=>!l.sky&&!LIVE.has(l.zone)).map(l=>{const a=Math.hypot(l.eu[1]*l.ev[2]-l.eu[2]*l.ev[1],l.eu[2]*l.ev[0]-l.eu[0]*l.ev[2],l.eu[0]*l.ev[1]-l.eu[1]*l.ev[0]);return {zone:homeOf(l.zone),x:l.o[0]+(l.eu[0]+l.ev[0])/2,y:l.o[1]+(l.eu[1]+l.ev[1])/2,z:l.o[2]+(l.eu[2]+l.ev[2])/2,c:l.rgb.map(q=>q*a*(l.gain||1))}})
  {const hall=lampList.filter(l=>l.zone==='hangar'&&l.y>22&&l.x>0);lampList=lampList.filter(l=>l.zone!=='hangar'||l.y<22&&false);for(const l of hall)lampList.push({...l,x:0,c:l.c.map(q=>q*2)})}
  buildGrid();tick(.72);await rest();populate(more);if(!go())return false;tick(.8);await rest();return true
 }
 // ---- walls and floors to the feet -------------------------------------------------------------------
 const CELL=3,cellOf=(x,z)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL)
 function buildGrid(){grid=new Map();Y.solids.forEach((q,i)=>{for(let a=Math.floor((q[0]-.5)/CELL);a<=Math.floor((q[3]+.5)/CELL);a++)for(let b=Math.floor((q[2]-.5)/CELL);b<=Math.floor((q[5]+.5)/CELL);b++){const k=a*4096+b;grid.has(k)?grid.get(k).push(q):grid.set(k,[q])}})}
 const near=(x,z)=>grid.get(cellOf(x,z))||[]
 function gates(){const out=[];for(const d of doors){if(d.open>.8||Math.abs(d.y-S.p.y)>6)continue;const m=(d.from+d.to)/2,h=d.w/2+.1;out.push(d.ax==='z'?[d.at-h,d.y,m-.12,d.at+h,d.y+d.h,m+.12]:[m-.12,d.y,d.at-h,m+.12,d.y+d.h,d.at+h])}return out}
 function push(p,q,r){if(q[4]<=p.y+.44||q[1]>=p.y+TALL)return;const x=clamp(p.x,q[0],q[3]),z=clamp(p.z,q[2],q[5]),dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d>=r)return;if(d>1e-5){p.x=x+dx/d*r;p.z=z+dz/d*r}else{const a=[p.x-q[0]+r,q[3]-p.x+r,p.z-q[2]+r,q[5]-p.z+r],k=a.indexOf(Math.min(...a));if(k===0)p.x=q[0]-r;else if(k===1)p.x=q[3]+r;else if(k===2)p.z=q[2]-r;else p.z=q[5]+r}}
 function fence(p,s,r){if(s[1]+s[6]<=p.y+.44||s[1]>=p.y+TALL)return;const dx=s[3]-s[0],dz=s[5]-s[2],t=clamp(((p.x-s[0])*dx+(p.z-s[2])*dz)/(dx*dx+dz*dz)),x=s[0]+dx*t,z=s[2]+dz*t,ex=p.x-x,ez=p.z-z,d=Math.hypot(ex,ez);if(d<r&&d>1e-5){p.x=x+ex/d*r;p.z=z+ez/d*r}}
 function floorAt(x,z,y){let top=-1e9;for(const q of near(x,z))if(q[4]<=y+.46&&q[4]>top&&x>q[0]-.1&&x<q[3]+.1&&z>q[2]-.1&&z<q[5]+.1)top=q[4];return top}
 function walk(dx,dz){
  const p=S.p,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12)),shut=gates();for(let i=0;i<n;i++){const x0=p.x,z0=p.z;p.x+=dx/n;p.z+=dz/n;for(let k=0;k<3;k++){for(const q of near(p.x,p.z))push(p,q,RAD);for(const q of shut)push(p,q,RAD);for(const s of Y.segs)fence(p,s,RAD);for(const c of crew)if(c.root.visible&&!c.at.sit&&Math.abs(c.root.position.y-p.y)<1.5){const ex=p.x-c.root.position.x,ez=p.z-c.root.position.z,d=Math.hypot(ex,ez);if(d<.55&&d>1e-4){p.x+=ex/d*(.55-d);p.z+=ez/d*(.55-d)}}}
   if(floorAt(p.x,p.z,p.y)<p.y-3.2){p.x=x0;p.z=z0;break}}
 }
 // ---- where am I, what can be seen -------------------------------------------------------------------
 const within=(q,p,m=.45)=>p.x>q.x0-m&&p.x<q.x1+m&&p.z>q.z0-m&&p.z<q.z1+m&&p.y>q.y-1.2&&p.y<q.y+q.h-.3
 function locate(p){const own=ROOMS[S.zone];if(S.zone!=='deck'&&within(own,p,.18))return S.zone;for(const n in ROOMS)if(n!=='deck'&&within(ROOMS[n],p,.02))return n;for(const n in ROOMS)if(n!=='deck'&&within(ROOMS[n],p,.2))return n;return p.y>25&&!within(ROOMS.hangar,p)?'deck':S.zone}
 function outlook(){
  const seen=new Set([S.zone]),todo=[[S.zone,0]];while(todo.length){const [n,k]=todo.pop();if(k>5)continue;for(const s of ROOMS[n]?.see||[])if(!seen.has(s)){seen.add(s)}for(const d of DOORS){if(d.a!==n&&d.b!==n)continue;const o=d.a===n?d.b:d.a;if(!o||seen.has(o))continue;const door=doors.find(q=>q.id===d.id);if(d.kind==='open'||door&&door.open>.004){seen.add(o);todo.push([o,k+1])}}}
  return seen
 }
 let known='',sky=false,wide=false
 function reveal(){
  const seen=outlook();wide=seen.has('deck')||seen.has('bridge');sky=wide||[...seen].some(n=>ROOMS[n]?.sky)
  const k=[...seen].sort().join()+doors.map(d=>d.open>.004?1:0).join('');if(k===known)return seen;known=k
  for(const [n,g] of zones)g.visible=n==='wings'?sky:LIVE.has(n)?wide:seen.has(n)
  // The shoulders of the hull stand as high as the lower rooms. From their windows they are seen a little lower than they are.
  {const g=zones.get('wings');if(g)g.position.y=wide||S.fly?0:-[8.4,8.4,4.4,0][ROOMS[S.zone]?.deck??3]}
  for(const d of doors)for(const g of d.leaves)g.visible=seen.has(d.a)||seen.has(d.b)
  sea.visible=sky;heavens.mesh.visible=sky;for(const m of machines)m.root.visible=seen.has('hangar');for(const o of [lines,line])if(o)o.visible=seen.has('hangar');for(const c of crew)c.root.visible=seen.has(c.at.zone)&&!c.at.off;if(holo)holo.visible=seen.has('brief');for(const b of big)b.mesh.visible=seen.has(b.zone);for(const b of toys)b.mesh.visible=seen.has(b.zone);S.seen=seen;return seen
 }
 // ---- crew and machines ------------------------------------------------------------------------------
 function populate(more){
  // The sea, far below, and clouds between
  sea=new T.Mesh(new T.CircleGeometry(1,64),new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{gHaze:G.gHaze,gNoise:G.gNoise,gPVP:G.gPVP,gScat:G.gScat,uSun:{value:SKIES[1].dir},uDim:heavens.uni.uDim,uSunC:{value:new T.Color().setRGB(...look_().color,T.LinearSRGBColorSpace)},uGo:{value:0},uVP:{value:new T.Matrix4()}},
   vertexShader:'out vec3 vP;out vec4 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;vN=gl_Position;}',
   fragmentShader:`precision highp float;${turnGLSL}in vec3 vP;in vec4 vN;uniform sampler2D gHaze;uniform sampler2D gNoise;uniform vec4 gScat;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uDim;uniform float uGo;uniform mat4 gPVP;layout(location=0) out vec4 O;layout(location=1) out vec4 N;layout(location=2) out vec4 M;
   float puff(vec2 p){float a=texture(gNoise,p*.000052).r,b=texture(gNoise,p*.00021+.3).g,c=texture(gNoise,p*.00083+.7).r,d=texture(gNoise,p*.0033).r;return a*.52+b*.27+c*.14+d*.09;}
   void main(){vec3 d=normalize(vP-cameraPosition);float far=length(vP-cameraPosition);vec2 g=vec2(0.,-uGo);
    vec2 s=vP.xz+g;vec3 n1=texture(gNoise,s*.0021).rgb,n2=texture(gNoise,s*.0091+.4).rgb,n3=texture(gNoise,s*.00031).rgb;vec2 w=((n1.rg-.5)*.16+(n2.rg-.5)*.12)*smoothstep(26000.,1500.,far)+(n3.rg-.5)*.03;vec3 n=normalize(vec3(w.x,1.,w.y));
    float fr=.02+.98*pow(1.-clamp(dot(-d,n),0.,1.),5.);vec3 r=reflect(d,n);r.y=abs(r.y);vec3 up=mix(vec3(.62,.86,1.25),vec3(1.5,1.35,1.15),pow(1.-r.y,4.));vec3 c=vec3(.012,.042,.060)*2.2+n3.b*vec3(.0,.01,.012);c=mix(c,up,fr*.8)*uDim;c+=uSunC*pow(max(dot(r,uSun),0.),220.)*1.6+uSunC*pow(max(dot(r,uSun),0.),24.)*.035;
    // clouds lie at two thirds of the way down
    for(int k=0;k<2;k++){float t=((k==0?-820.:-640.)-cameraPosition.y)/d.y;if(t<0.)continue;vec2 q=(cameraPosition+d*t).xz+g*1.;float a=puff(q),b=puff(q-uSun.xz*340.),e=smoothstep(.55+.03*float(k),.70,a);vec3 lit=mix(vec3(.50,.60,.76),vec3(1.9,1.72,1.42),clamp(.52+(a-b)*4.6,0.,1.));c=mix(c,lit*uDim,e*(k==0?.92:.8));}
    vec3 haze=texture(gHaze,vec2(gTurn(d.xz),.5)).rgb;float mu=dot(d,uSun),gg=gScat.y;haze+=uSunC*(1.-gg*gg)/pow(1.+gg*gg-2.*gg*mu,1.5)*.0796*gScat.x;c=mix(haze,c,exp(-far*.000017));
    O=vec4(c,1.);N=vec4(.5,.5,1.,0.);vec4 b=gPVP*vec4(vP,1.);M=vec4((vN.xy/vN.w-b.xy/b.w)*.5,0.,1.);}`}));sea.rotation.x=-Math.PI/2;sea.position.y=-1250;sea.scale.setScalar(58000);sea.frustumCulled=false;sea.renderOrder=-40;sea.userData.scenery=true;sea.userData.shadow=false;scene.add(sea)
  BERTH.forEach((b,role)=>{const q=BAYS[b],m=fleet[role]??=assemble(scene,false,true);scene.add(m.root);m.shade.visible=false;m.equip(role);dressUp(m,role);m.root.position.set(q.x,.44,q.z);m.root.rotation.y=q.ry;m.detail(3);m.pose({weapon:role===2?2:0,snipe:false,open:role===E.role?1:0,time:role*3.1});for(const c of [m.mat,...m.coats])c.emissiveIntensity=0;m.rig=new Rig(m.root,m.j.pelvis,scene);machines.push(m)});lines=streak(3)
  for(const [i,c] of [...CREW,...more].entries()){const p=folk[i]??=makePilot(scene,1);scene.add(p.root);p.wear(uniform(c.suit)||skin(c.suit,'suit'),null);p.own=c;p.phase=(i*7.31)%20;post(p,c);crew.push(p)}
  // The chart that hangs over the table in the briefing room
  {const N=44,g=new T.BufferGeometry(),P=[],h=(x,z)=>.42*Math.exp(-((x-.5)**2*3+(z+.2)**2*7))+.30*Math.exp(-((x+.9)**2*5+(z-.35)**2*6))+.06*Math.sin(x*6+z*3)*Math.cos(z*7),X=i=>-1.85+3.7*i/N,Z=i=>-1.1+2.2*i/N;for(let i=0;i<=N;i++)for(let k=0;k<N;k++){if(i%2===0)P.push(X(i),h(X(i),Z(k)),Z(k),X(i),h(X(i),Z(k+1)),Z(k+1));if(i%2===0)P.push(X(k),h(X(k),Z(i)),Z(i),X(k+1),h(X(k+1),Z(i)),Z(i))}g.setAttribute('position',new T.Float32BufferAttribute(P,3));holo=group(scene,8,15.6+1.02,35.5);const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0x4fd8ff,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));l.material.defines={G_GLOW:'1.3',G_ADD:1};holo.add(l);const pin=flat(0xffa040,{glow:4});for(const [x,z] of [[.5,-.2],[-.9,.35],[1.4,.6]]){const m=mesh(holo,new T.OctahedronGeometry(.05),pin,x,h(x,z)+.2,z);m.userData.shadow=false}}
  // Three live screens on the bridge
  for(const [i,[x,ry]] of [[-3.15,.16],[0,0],[3.15,-.16]].entries()){const c=document.createElement('canvas');c.width=512;c.height=164;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const g=group(scene,x,33+3.95,10.6);g.rotation.set(.16,ry,0,'XYZ');const m=mesh(g,new T.PlaneGeometry(2.9,.93),flat(0xffffff,{map:t,glow:1.25}),0,0,.012);m.userData.shadow=false;big.push({mesh:g,zone:'bridge',c,t,i})}
  for(const b of big)glass(b)
 }
 let bigAt=-9
 function screensLive(){
  if(S.zone!=='bridge'||S.t-bigAt<.16)return;bigAt=S.t;glass(big[Math.floor(S.t/.16)%3])
 }
 function glass(b){
  const g=b.c.getContext('2d'),W=512,H=164,t=S.t;g.fillStyle='#04121a';g.fillRect(0,0,W,H)
  const txt=(s,x,y,z,c,a='left')=>{g.fillStyle=c;g.font='700 '+z+'px "Hiragino Sans","Noto Sans CJK JP",sans-serif';g.textAlign=a;g.textBaseline='middle';g.fillText(s,x,y)}
  if(b.i===0){const x=98,y=88;g.strokeStyle='#5dffb466';for(let i=1;i<4;i++){g.beginPath();g.arc(x,y,i*22,0,TAU);g.stroke()}const a=t*1.6;g.fillStyle='#5dffb433';g.beginPath();g.moveTo(x,y);g.arc(x,y,66,a-.7,a);g.fill();for(const [q,r,n] of [[.6,40,1],[2.4,55,2],[4.1,28,3]]){const k=((a-q)%TAU+TAU)%TAU;g.fillStyle=`rgba(255,177,74,${Math.max(.15,1-k/5)})`;g.beginPath();g.arc(x+Math.cos(q+t*.01)*r,y+Math.sin(q+t*.01)*r,4,0,TAU);g.fill()}txt('周辺警戒',14,16,17,'#5dffb4');[['方位 040','漁船'],['方位 138','味方輸送機'],['方位 235','雲']].forEach((q,i)=>{txt(q[0],200,48+i*36,22,'#59e0ff');txt(q[1],498,48+i*36,22,'#fff','right')})}
  else if(b.i===1){txt('針路',14,18,17,'#59e0ff');const h=286+Math.sin(t*.05)*3;for(let i=-9;i<10;i++){const q=Math.round(h/5)*5+i*5,x=256+(q-h)*9;g.fillStyle='#59e0ff';g.fillRect(x-1,40,2,q%10?10:18);if(q%10===0)txt(String((q+360)%360),x,74,16,'#59e0ff','center')}g.fillStyle='#ffb14a';g.beginPath();g.moveTo(256,38);g.lineTo(249,26);g.lineTo(263,26);g.fill();txt('高度',60,104,17,'#8fb6c4','center');txt(String(1240+Math.round(4*Math.sin(t*.21))),60,136,34,'#fff','center');txt('対気速度',256,104,17,'#8fb6c4','center');txt(String(186+Math.round(2*Math.sin(t*.33))),256,136,34,'#fff','center');txt('燃料',452,104,17,'#8fb6c4','center');txt('81%',452,136,34,'#5dffb4','center')}
  else{txt('機関',14,18,17,'#ffb14a');for(let i=0;i<4;i++){const k=.72+.08*Math.sin(t*(.7+i*.23)+i*2);g.fillStyle='#ffb14a30';g.fillRect(70,38+i*30,330,18);g.fillStyle='#ffb14a';g.fillRect(70,38+i*30,330*k,18);txt((i+1)+'番',14,47+i*30,19,'#fff');txt(Math.round(k*100)+'%',498,47+i*30,20,'#fff','right')}}
  b.t.needsUpdate=true
 }
 const P0=v(),idle={}
 // Everybody has a post of their own; the story may send them elsewhere, or out of sight.
 function post(p,c){p.at=c;p.path=0;p.look=0;p.root.position.set(...c.p);p.root.rotation.y=c.ry||0}
 function cast(list){for(const p of crew){const q=list[p.own.name];if(q!==undefined)post(p,q?{...p.own,...q}:{...p.own,off:true})}known=''}
 const facing=(x,z)=>Math.atan2(-x,-z),off=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
 // Hands of somebody who is explaining something.
 const hands=t=>[[.25+.03*Math.sin(t*1.3),.17+.06*Math.sin(t*2.1),-.33-.04*Math.sin(t*1.7),.75,.25,-.35],[-.26,.02+.03*Math.sin(t*1.1),-.24,.45,-.2,.3]]
 function people(dt){
  let here=0;for(const p of crew)if(p.root.visible)here++;const full=here>9 // a crowd is drawn with less detail from nearer on
  for(const p of crew){
   if(!p.root.visible)continue;const c=p.at,t=S.t+p.phase,far=P0.copy(p.root.position).setY(p.root.position.y+1).distanceTo(cam.position);p.detail(S.talk?.who===p?0:far>(full?8:16)?2:far>(full?2.6:7)?1:0)
   if(c.sit){p.root.position.set(c.p[0],c.p[1]+(c.h??c.sit)+.785,c.p[2]);const k=Math.sin(t*.7),q=Math.sin(t*1.9);const told=S.talk?.crew.has(p);p.pose({chair:.09-(c.h??c.sit)-.785,cycle:0,recoil:0,turn:told?0:.25*Math.sin(t*.31),pitch:0,weapon:0,arms:S.talk?.who===p&&S.talk.hands&&!c.arms?hands(t):c.arms||[[.24,-.02+.015*q,-.47],[-.24,-.02-.012*k,-.47]]},t,true);if(told){regard(p,dt);nod(p,t)}else p.j.head.rotation.y+=(c.watch??.35)*Math.sin(t*.23)*Math.sin(t*.11);p.j.pack.visible=false;continue}
   let mode='idle',speed=0
   if(c.path){const q=c.path,seg=[];let L=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,l]);L+=l}const near_=Math.hypot(S.p.x-p.root.position.x,S.p.z-p.root.position.z)<1.5&&Math.abs(S.p.y-p.root.position.y)<2;p.go=mix(p.go??1,near_?0:1,1-Math.exp(-dt*5));speed=1.35*p.go;p.path=(p.path+speed*dt)%L;let s=p.path;for(const [a,b,l] of seg){if(s<=l){p.root.position.set(mix(a[0],b[0],s/l),c.p[1],mix(a[1],b[1],s/l));const want=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));let d=want-p.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.root.rotation.y+=d*(1-Math.exp(-dt*6));break}s-=l}mode=p.go>.3?'walk':'idle'}
   const told=S.talk?.crew.has(p)
  if(!c.path){const want=told&&!c.firm?facing(S.p.x-p.root.position.x,S.p.z-p.root.position.z):c.ry||0;p.root.rotation.y+=off(want,p.root.rotation.y)*(1-Math.exp(-dt*(told?5:2)))}
  p.pose({...previewPilot(idle,t,mode,0),arms:S.talk?.who===p&&S.talk.hands&&!c.arms?hands(t):c.arms||true},t);p.j.pack.visible=false
  if(told){regard(p,dt);nod(p,t);continue}
   if(!c.path&&far<3.4){ // turns its head to whoever comes close
    let a=Math.atan2(-(cam.position.x-p.root.position.x),-(cam.position.z-p.root.position.z))-p.root.rotation.y;a=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.1,1.1);p.look=mix(p.look||0,a,1-Math.exp(-dt*5))}else p.look=mix(p.look||0,0,1-Math.exp(-dt*3));p.j.head.rotation.y+=p.look
  }
 }
 // In a conversation heads turn to whoever speaks, and whoever speaks moves a little with the words.
 function regard(p,dt){const w=S.talk.who,q=w===p||!w?S.p:w.root.position,a=clamp(off(facing(q.x-p.root.position.x,q.z-p.root.position.z),p.root.rotation.y),-1.15,1.15);p.look=mix(p.look||0,a,1-Math.exp(-dt*6));p.j.head.rotation.y+=p.look}
 function nod(p,t){if(S.talk.who!==p||S.t-S.talk.at>S.talk.span)return;p.j.head.rotation.x+=.045*Math.sin(t*5.3)*Math.sin(t*1.9);p.j.head.rotation.z+=.022*Math.sin(t*2.7)}
 // ---- light for this place ---------------------------------------------------------------------------
 const was={};let lit=''
 function air(dt){
  const out=S.zone==='deck'||S.fly;G.gMurk.value.set(0,0,0,0);G.gHallC.value.set(0,0,0,0);G.gWeather.value.set(0,0,0,0);for(const q of G.gDimB.value)q.w=-1e9
  const env=sky?heavens.env:inside;if(scene.environment!==env){scene.environment=env;scene.environmentIntensity=1}
  // How bright the surroundings are that polished things mirror, against the light stored for the place.
  G.gBakeP.value.set(S.night?sky?.36:.66:sky?.62:.80,.55,.06,0);const k=sky&&!out?1:sky?look_().env:1;scene.environmentIntensity=sky?look_().env*(out?1:.62):1
  G.gAmb.value.set(1,1,1,.85);if(!sky){const a=S.zone==='hangar'||S.seen?.has('hangar')&&S.p.y>5?.95:.9;G.gAmb.value.set(a,a,a,1)}
  if(sky){G.gHaze.value=heavens.hazeRT.texture;G.gFog.value.set(.000028,.0009,-200,1);G.gScat.value.set(.42,.7,0,0);G.gSun.value.copy(look_().dir);G.gSunC.value.setRGB(...look_().color,T.LinearSRGBColorSpace)}
  else{G.gHaze.value=hazeIn;G.gFog.value.set(S.seen?.has('hangar')?.0042:S.zone==='engine'?.006:.002,.0,0,1);G.gScat.value.set(0,.5,0,0);G.gSun.value.set(.2,.95,.2).normalize();G.gSunC.value.setRGB(0,0,0)}
  key.position.copy(G.gSun.value).multiplyScalar(200);key.color.copy(G.gSunC.value)
  // The eight lamps that matter most here
  let n=0;if(!S.fly){const p=S.p,list=[];for(const l of lampList){if(!S.seen?.has(l.zone))continue;const d=Math.hypot(l.x-p.x,l.y-p.y-1.4,l.z-p.z);list.push([(.2126*l.c[0]+.7152*l.c[1]+.0722*l.c[2])/(d*d+1),l])}list.sort((a,b)=>b[0]-a[0]);if(S.talk&&S.night&&sky){ // a little light from beside the camera, so that whoever speaks does not sink into the dark
    const c=cam.position;G.gLampP.value[0].set(c.x+.5,c.y+.9,c.z,14);G.gLampC.value[0].set(.95,1.02,1.15,0);n=1}
   for(const [,l] of list.slice(0,8-n)){G.gLampP.value[n].set(l.x,l.y,l.z,l.zone==='hangar'?60:14);{const k=S.night&&sky?.24:1;G.gLampC.value[n].set(l.c[0]*k,l.c[1]*k,l.c[2]*k,0)};n++}}G.gLampN.value.x=n
 }
 // ---- the view ---------------------------------------------------------------------------------------
 const base=()=>cam.aspect<1?mix(84,74,clamp((cam.aspect-.45)/.55)):mix(66,58,clamp((cam.aspect-1.3)/1))
 function lens(f,near,far){if(cam.fov!==f||cam.near!==near||cam.far!==far){cam.fov=f;cam.near=near;cam.far=far;cam.updateProjectionMatrix()}}
 let bob=0,eyeY=null
 // The camera steps out of the player's head while people talk: a shot of whoever speaks, chosen so that no wall
 // and nobody else stands in between.
 const HP=v(),SIDE=[.36,-.36,.75,-.75,1.15,-1.15,.05,1.6,-1.6]
 function headOf(q){(q?q.j.head:me.j.head).getWorldPosition(HP);HP.y+=q?.05:.05;return HP}
 function choose(k){
  const h=headOf(k.who),room=ROOMS[S.zone],r=k.who?k.who.root:me.root,front=r.rotation.y,far=(k.far?2.7:k.close?1.22:1.62)*(cam.aspect<.8?1.22:1),to=k.who?facing(S.p.x-h.x,S.p.z-h.z):front,lean=k.who&&Math.hypot(S.p.x-h.x,S.p.z-h.z)>.5?clamp(off(to,front),-.8,.8):0;let best=null
  for(const s of SIDE){
   const a=front+lean+s*(k.flip?-1:1),d=v(-Math.sin(a),0,-Math.cos(a));let n=far;for(let i=.35;i<=far+.12;i+=.08)if(blocked(P0.copy(h).addScaledVector(d,i))||S.zone!=='deck'&&!(P0.x>room.x0+.12&&P0.x<room.x1-.12&&P0.z>room.z0+.12&&P0.z<room.z1-.12)){n=i-.2;break}
   for(const p of crew)if(p!==k.who&&p.root.visible){const x=p.root.position.x-h.x,z=p.root.position.z-h.z,u=x*d.x+z*d.z,w=Math.abs(x*d.z-z*d.x);if(u>.1&&u<far+.45&&w<.42)n=Math.min(n,Math.max(.2,u-.55))}
   const score=n-(Math.abs(s)>1?.35:0);if(!best||score>best.score+.05)best={score,n,d,s};if(n>=far)break
  }
  k.d=best.d;k.n=Math.max(.7,best.n);k.dir=Math.sign(best.s)*(k.flip?-1:1)||1
  // The player's own figure steps aside when it would stand before the lens.
  if(k.who){const x=S.p.x-h.x,z=S.p.z-h.z,u=x*k.d.x+z*k.d.z,w=Math.abs(x*k.d.z-z*k.d.x);k.bare=u>-.2&&u<k.n+1.1&&w<.72}
 }
 // Three white lines on the shield of the 07, and the fourth that is brushed on from the top (Todo, last chapter).
 let line=null,lines=null
 const bar=n=>{const z=.31*(n-1.5),x=-1.532;return [[x,3.74,z+.02],[x,3.74,z+.16],[x,2.98,z-.02],[x,2.98,z-.16]]}
 const streak=(count,own=false)=>{
  const g=new T.BufferGeometry(),p=[],n=[],ix=[];for(let k=0;k<count;k++){for(const q of bar(own?3:k)){p.push(...q);n.push(-1,0,0)}ix.push(4*k,4*k+1,4*k+2,4*k,4*k+2,4*k+3)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(count*8),2));g.setIndex(ix)
  const m=machines[0],o=new T.Mesh(g,metal(0xf3f1e8,{side:T.DoubleSide,pbr:{nrm:null,rough:.42,metal:0}}));m.root.updateMatrixWorld(true);o.matrixAutoUpdate=false;o.matrix.copy(m.j.shield.matrixWorld);o.frustumCulled=false;o.userData.shadow=false;scene.add(o);return o}
 function stripe(whole){if(!machines[0]||line)return;line=streak(1,true);line.k=whole?1:0;brush(0)}
 function brush(dt){if(!line)return;line.k=Math.min(1,line.k+dt/2.6);const p=line.geometry.attributes.position,k=line.done?1:ease(line.k),B=bar(3),q=[B[0],B[1],B[1].map((e,i)=>mix(e,B[2][i],k)),B[0].map((e,i)=>mix(e,B[3][i],k))];q.forEach((e,i)=>p.setXYZ(i,...e));p.needsUpdate=true}
 function shoulder(dt,k){
  const j=machines[0].j.shield,at=v(-1.52,3.30,.0).applyMatrix4(j.matrixWorld),out=v(-1,0,0).transformDirection(j.matrixWorld),side=v(0,0,-1).transformDirection(j.matrixWorld);if(!k.d){k.d=out;k.n=1;k.t=0;pipe.cut=true}k.t+=dt
  const n=(cam.aspect<.8?6.4:5.0)-.5*ease(Math.min(1,k.t/6));cam.up.set(0,1,0);cam.position.copy(at).addScaledVector(out,n).addScaledVector(side,1.1);cam.position.y+=.25;P0.copy(at);P0.y-=cam.aspect<.8?.7:.55;cam.lookAt(P0);lens(cam.aspect<.8?46:34,.055,260);brush(dt)
 }
 function shot(dt){
  const k=S.talk;if(k.site)return shoulder(dt,k);const h=headOf(k.who);if(!k.d){choose(k);pipe.cut=true;k.t=0}k.t+=dt
  const n=k.n-.05*Math.min(1,k.t/7),tall=cam.aspect<.8,x=tall?0:.17*k.dir*n/1.6,right=v(-k.d.z,0,k.d.x)
  cam.up.set(0,1,0);cam.position.copy(h).addScaledVector(k.d,n);cam.position.y+=.03+.02*n;P0.copy(h).addScaledVector(right,x);P0.y-=tall?.20*n:.155*n;cam.lookAt(P0);lens(tall?50:38,.055,sky?60000:260)
 }
 function look(dt){
  if(S.talk)return shot(dt)
  const p=S.p;if(eyeY===null||Math.abs(p.y-eyeY)>1.2)eyeY=p.y;eyeY=mix(eyeY,p.y,1-Math.exp(-dt*13));const sit=S.sit,h=sit?sit.eye:EYE;S.eye=mix(S.eye,h,1-Math.exp(-dt*7));bob=mix(bob,sit?0:Math.min(1,S.speed/3.4),1-Math.exp(-dt*8))
  const a=S.cycle*TAU,x=.014*bob*Math.sin(a),y=.019*bob*Math.cos(a*2),head=v(p.x,eyeY+S.eye+y,p.z);cam.up.set(0,1,0);cam.rotation.set(S.pitch,S.yaw,0,'YXZ')
  if(S.third&&!sit){const back=v(.42,.12,2.5).applyEuler(cam.rotation),n=back.length(),d=back.clone().divideScalar(n);let r=n;for(let s=.2;s<=n;s+=.1){const q=head.clone().addScaledVector(d,s);if(blocked(q)){r=Math.max(.25,s-.18);break}}S.boom=S.boom===undefined?r:r<S.boom?r:mix(S.boom,r,1-Math.exp(-dt*5));cam.position.copy(head).addScaledVector(d,S.boom)}
  else{S.boom=undefined;cam.position.copy(head);cam.translateX(x)}
  lens(base(),.055,sky?60000:260)
 }
 function blocked(q){for(const s of near(q.x,q.z))if(q.x>s[0]-.1&&q.x<s[3]+.1&&q.y>s[1]-.1&&q.y<s[4]+.1&&q.z>s[2]-.1&&q.z<s[5]+.1)return true;for(const s of gates())if(q.x>s[0]&&q.x<s[3]&&q.y>s[1]&&q.y<s[4]&&q.z>s[2]&&q.z<s[5])return true;return q.y>(ROOMS[S.zone].y+ROOMS[S.zone].h-.15)&&S.zone!=='deck'}
 function body(dt){
  const on=(S.talk?!S.sit:S.third&&!S.sit&&(S.boom??1)>.7)&&!S.fly&&!S.talk?.bare;me.root.visible=on;if(!on)return;me.root.position.set(S.p.x,eyeY??S.p.y,S.p.z);const run=S.speed>2.4;if(S.speed>.2){let d=S.head-S.body;d=Math.atan2(Math.sin(d),Math.cos(d));S.body+=d*(1-Math.exp(-dt*10))}me.root.rotation.set(0,S.body,0);me.detail(0);me.pose({...previewPilot(idle,S.t,S.speed>.2?run?'run':'walk':'idle',0),strideSpeed:S.speed,cycle:S.cycle,pace:S.speed>.2?1:0,arms:S.talk&&S.talk.mine&&S.talk.hands?hands(S.t):true},S.t);me.j.pack.visible=true;if(S.talk?.mine)me.j.head.rotation.x+=.04*Math.sin(S.t*5.1)*Math.sin(S.t*1.7)
 }
 // ---- doors and lifts --------------------------------------------------------------------------------
 function swing(dt,say){
  for(const d of doors){
   if(d.kind==='lock'){d.open=0;continue}
   const m=(d.from+d.to)/2,x=d.ax==='z'?d.at:m,z=d.ax==='z'?m:d.at,near_=q=>Math.hypot(q.x-x,q.z-z)<(d.slow?6.4:d.kind==='lift'?1.9:2.3)&&Math.abs(q.y-d.y)<1.6
   let want=near_(S.p)&&!(S.lift&&d.kind==='lift');if(!want)for(const c of crew)if(c.at.path&&near_(c.root.position)){want=true;break}
   if(d.kind==='lift'&&want){const here=S.cab===d.lift;if(!here&&S.zone!=='lift'+'CBAT'[d.lift]){if(!d.call){d.call=S.t;say('call',d)}want=S.t-d.call>1.1;if(want)S.cab=d.lift}}else if(d.kind==='lift')d.call=0
   if(want!==d.want){d.want=want;if(Math.abs((want?1:0)-d.open)>.02)say(want?'open':'close',d)}
   const rate=dt/(d.slow?1.9:d.kind==='lift'?.7:.42),o=clamp(d.open+(d.want?rate:-rate));if(o===d.open)continue;d.open=o;const k=ease(o);d.leaves.forEach((g,i)=>{const s=d.n===2?(i?1:-1)*d.w/2*.96:d.w*.96;g.position[d.ax==='z'?'x':'z']=s*k})
  }
 }
 function ride(dt,say){
  const l=S.lift;if(!l)return;l.t+=dt;const here=doors.find(d=>d.lift===l.from),there=doors.find(d=>d.lift===l.to)
  if(l.stage===0&&here.open<=0){l.stage=1;l.t=0;say('ride',l)}
  if(l.stage===1){const n=1.5+.75*Math.abs(l.to-l.from);l.k=clamp(l.t/n);if(l.t>n*.5&&!l.moved){l.moved=true;const dy=DECKS[l.to].y-DECKS[l.from].y;S.p.y+=dy;eyeY=(eyeY??S.p.y)+dy;S.zone='lift'+'CBAT'[l.to];S.cab=l.to;known='';pipe.cut=true;reveal()}if(l.t>n){S.lift=null;say('arrive',l)}}
 }
 // ---- the opening flight -----------------------------------------------------------------------------
 function flight(){
  const t=S.fly.t,k=clamp(t/9),e=ease(k);let p,q,f
  if(S.fly.kind==='roll'){ // the long way round, for the names at the end
   const u=t/46,tall=clamp((1.25-cam.aspect)/.75),a=mix(-2.2,.9,u),r=mix(272,345,Math.sin(u*Math.PI))*mix(1,1.5,tall);cam.up.set(0,1,0);cam.position.set(Math.sin(a)*r,mix(26,74,ease(u))*mix(1,1.5,tall),-44+Math.cos(a)*-r*1.15);cam.lookAt(mix(26,-26,u)*(1-tall),mix(4,14,u),-40);lens(cam.aspect<1.2?54:36,.5,60000);return
  }
  if(t<5.2){const a=mix(-2.55,-1.75,ease(t/5.2)),r=mix(262,242,t/5.2);const tall=clamp((1.25-cam.aspect)/.75);p=v(Math.sin(a)*r*mix(1,1.95,tall),mix(58,34,t/5.2)*mix(1,2.7,tall),-46+Math.cos(a)*-r*mix(1.05,1.95,tall));q=v(6,10,-8);f=38}
  else{const s=ease((t-5.2)/4.6);p=v(mix(-46,-13.5,s),mix(60,36.0,s),mix(-74,-6,s));q=v(mix(4,0,s),mix(26,35.5,s),mix(2,14,s));f=mix(52,60,s)}
  cam.up.set(0,1,0);cam.position.copy(p);cam.lookAt(q);cam.rotateZ(.03*Math.sin(t*.5));lens(cam.aspect<1.2?f*1.45:f,.5,60000);return t>=5.2&&!S.fly.cut?(S.fly.cut=pipe.cut=true):0
 }
 // ---- one frame --------------------------------------------------------------------------------------
 const none=()=>{};let say=none
 const redden=k=>({tint:[1.12+.16*k,.80-.20*k,.74-.20*k],lift:[.010*k,-.001,0],sat:1.02,contrast:1.12})
 function step(dt,A){
  S.t+=dt;S.go=(S.go||0)+dt*52
  if(S.fly){S.fly.t+=dt;return}
  ride(dt,say);swing(dt,say)
  S.yaw-=A.yaw;S.pitch=clamp(S.pitch-A.pitch,-1.35,1.35)
  if(S.talk){S.speed=0;S.vx=S.vz=0;S.zone=locate(S.p);return}
  let mx=A.x,mz=A.z;const m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m}
  if(S.sit){if(m>.35){const b=S.sit.back;S.p.set(...b);S.sit=null;say('stand')}S.speed=0}
  else{
   const top=A.run?5.4:2.55,want=Math.min(1,m)*top,c=Math.cos(S.yaw),s=Math.sin(S.yaw),wx=mx*c+mz*s,wz=-mx*s+mz*c;S.vx=mix(S.vx||0,wx*top,1-Math.exp(-dt*11));S.vz=mix(S.vz||0,wz*top,1-Math.exp(-dt*11))
   const x=S.p.x,z=S.p.z;if(Math.hypot(S.vx,S.vz)>.02&&!(S.lift&&S.lift.stage===1&&false))walk(S.vx*dt,S.vz*dt);const got=Math.hypot(S.p.x-x,S.p.z-z)/Math.max(dt,1e-3);S.speed=mix(S.speed,got,1-Math.exp(-dt*12));if(S.speed>.3)S.head=Math.atan2(-(S.p.x-x),-(S.p.z-z))
   const f=floorAt(S.p.x,S.p.z,S.p.y);if(f>S.p.y-.02||S.vy===0&&S.p.y-f<.5){S.p.y=f;S.vy=0}else if(f>-1e8){S.vy-=9.81*dt;S.p.y=Math.max(f,S.p.y+S.vy*dt);if(S.p.y===f){if(S.vy<-3)say('land');S.vy=0}}
   const len=gait(Math.max(.8,S.speed)).length,c0=S.cycle;S.cycle=(S.cycle+S.speed*dt/len)%1;if(S.speed>.5&&(Math.floor(c0*2)!==Math.floor(S.cycle*2)))say('foot',S.speed)
  }
  S.zone=locate(S.p)
 }
 function draw(dt,o={}){
  if(S.talk&&!S.fly){reveal();people(dt);body(dt);look(dt)}else{if(S.fly)flight();else{reveal();look(dt)}people(dt);body(dt)}
  if(holo?.visible)holo.rotation.y=.10*Math.sin(S.t*.2);screensLive();air(dt);sea.position.x=cam.position.x;sea.position.z=cam.position.z;sea.material.uniforms.uGo.value=S.go||0
  const out=S.zone==='deck'||!!S.fly,sun=wide||S.fly,q=!sun&&!sky
  pipe.render(scene,cam,{rigs:machines[0]?.root.visible?machines.map(m=>m.rig):[],local:.2,time:S.t,dt,sky:sky?heavens:null,span:S.fly?[40,130,420]:[10,46,190],key:out?S.night?.095:.165:S.night?.15:.20,expoMin:.03,expoMax:S.night?out?1.5:S.zone==='brief'?.36:.42:out?.62:S.zone==='brief'?.36:.5,motion:.35,grade:out?look_().grade:S.alarm?redden(.5+.5*Math.sin(S.t*3.7)):S.night?{tint:[.95,.99,1.06],lift:[-.001,0,.005],sat:.98,contrast:1.1}:{tint:[1.01,1,.985],lift:[-.001,0,.003],sat:1.03,contrast:1.08},bloom:.05,vignette:.9,flare:!!out,sunlit:!!sun,...o})
 }
 return {
  S,cam,ROOMS,DECKS,SPOTS,get crew(){return crew},get doors(){return doors},get machines(){return machines},step,draw,listen(f){say=f||none},
  async open(role,tick,go,more=[]){
   E.role=role;S.talk=null;S.alarm=false;S.night=false;heavens.use(1,renderer.skies[1]);scene.add(heavens.mesh,me.root);me.root.visible=false;me.root.scale.setScalar(1)
   if(!await build(tick,go,more))return false
   const main=pipe.main,aside=!!renderer.getContext().getExtension('KHR_parallel_shader_compile');sky=wide=true;for(const g of zones.values())g.visible=true;for(const d of doors)for(const g of d.leaves)g.visible=true;air(0);await (aside?renderer.compileAsync(scene,cam):renderer.compile(scene,cam));tick(.9);if(!go())return false
   known='';S.zone='hangar'
   try{let i=0;for(const [z,p] of [['deck',[-12,33,10]],['bridge',[0,33,18]],['mess',[-9,11.2,46]],['hangar',[2,0,14.6]]]){S.zone=z;S.p.set(...p);known='';pipe.cut=true;main.scissor.set(0,0,24,24);main.scissorTest=true;draw(1/60);tick(.9+.025*++i);await new Promise(r=>setTimeout(r,0));if(!go())return false}}finally{main.scissorTest=false;main.scissor.set(0,0,main.width,main.height)}
   S.p.set(2,0,14.6);S.yaw=S.pitch=S.body=0;S.sit=S.lift=null;S.cab=0;S.third=false;S.zone='hangar';known='';pipe.cut=true;ready=true;return true
  },
  begin(film,kind=''){S.fly=film?{t:0,kind}:null;pipe.cut=true;if(film){S.zone='deck';known='';reveal()}},
  land(zone='hangar'){S.fly=null;S.zone=zone;known='';pipe.cut=true},
  dusk(on){S.night=!!on;const q=look_();heavens.use(on?4:1,renderer.skies[1]);sea.material.uniforms.uSunC.value.setRGB(...q.color,T.LinearSRGBColorSpace);scene.environment=null;pipe.cut=true},
  cast,person:name=>crew.find(p=>p.own.name===name&&!p.at.off)||null,near:p=>!!S.seen?.has(p.at.zone)&&Math.abs(p.root.position.y-S.p.y)<3&&Math.hypot(p.root.position.x-S.p.x,p.root.position.z-S.p.z)<17,
  stripe,
  // who: the speaker, or null for the player. group: everyone who takes part.
  shoot(o){if(!o){if(S.talk){S.talk=null;pipe.cut=true;eyeY=null}return}const was=S.talk,same=was&&was.who===o.who&&!o.fresh;S.talk={...o,crew:new Set(o.group),at:S.t,span:o.span||3,...same?{d:was.d,n:was.n,dir:was.dir,t:was.t,bare:was.bare}:{}}},
  face(p){S.yaw=facing(p.root.position.x-S.p.x,p.root.position.z-S.p.z);S.body=S.yaw;S.head=S.yaw;S.pitch=p.at.sit?-.12:0},
  info:()=>({calls:renderer.info.render.calls,tris:Math.round(renderer.info.render.triangles/1000)}),
  shape(a){cam.aspect=a;cam.updateProjectionMatrix()},
  put(p,yaw=0,zone=null){S.sit=null;S.lift=null;S.p.set(...p);S.yaw=yaw;S.pitch=0;S.vx=S.vz=S.speed=0;S.vy=0;eyeY=null;known='';if(zone)S.zone=zone;S.zone=locate(S.p);if(S.zone.startsWith('lift'))S.cab='CBAT'.indexOf(S.zone[4]);pipe.cut=true},
  sit(q){S.sit={eye:q.eye,back:[S.p.x,S.p.y,S.p.z]};S.p.set(q.at[0],q.at[1],q.at[2]);S.yaw=q.yaw;S.pitch=q.pitch||0;eyeY=null;S.vx=S.vz=0},
  lift(to){const from=S.cab??0;if(S.lift||to===from)return false;S.lift={from,to,t:0,stage:0};const d=doors.find(q=>q.lift===from);d.want=false;say('close',d);return true},
  floor(x,z,y){return floorAt(x,z,y)},
  leave(){
   ready=false;for(const o of [lines,line])if(o){o.geometry.dispose();o.removeFromParent()}line=lines=null;G.gLampN.value.x=0;me.root.visible=false;heavens.mesh.visible=true;for(const m of machines){m.rig?.drop();m.root.removeFromParent();for(const c of [m.mat,...m.coats])c.emissiveIntensity=1}for(const c of crew)c.root.removeFromParent()
   for(const g of [...zones.values(),...doors.flatMap(d=>d.leaves)]){g.traverse(o=>o.geometry?.dispose());g.removeFromParent()}for(const b of big){b.t.dispose();b.mesh.removeFromParent()}for(const b of toys){b.mesh.traverse(o=>o.geometry?.dispose());b.mesh.removeFromParent()}holo?.traverse(o=>o.geometry?.dispose());holo?.removeFromParent();sea?.geometry.dispose();sea?.removeFromParent()
   for(const m of Object.values(F?.all||{}))m.dispose();prints?.dispose();screens?.dispose();G.gLmA.value?.dispose();G.gLmB.value?.dispose();G.gLmA.value=G.gLmB.value=null;zones.clear();doors.length=crew.length=machines.length=big.length=toys.length=0;Y=F=prints=screens=sea=holo=grid=null;known='';heavens.mesh.removeFromParent();me.root.removeFromParent()
  }
 }
}
