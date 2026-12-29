// The instruments used to be painted on a canvas and sent to the graphics card whenever a needle moved.
// On an iPhone every such delivery makes the whole game wait. Here the same few strokes (boxes, lines,
// arcs, letters) become a list of small quads that the card paints into a picture of its own. Only a
// letter that was never used before still has to be drawn by hand, once.
import {T,gfx} from './parts.js'
import {pass} from './surfaces.js'
const SIDE=1024,PAD=2,DEN=1.5
let R=null,book=null
const hues=new Map(),probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
function hue(c){
 let q=hues.get(c);if(q)return q
 probe.fillStyle='#000';probe.fillStyle=c;const s=probe.fillStyle
 if(s[0]==='#')q=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255).concat(1);else{const n=s.match(/[\d.]+/g).map(Number);q=[n[0]/255,n[1]/255,n[2]/255,n[3]??1]}
 if(hues.size>400)hues.clear();hues.set(c,q);return q
}
// The letters, each once per size, in one picture.
class Book{
 constructor(){
  const c=this.c=document.createElement('canvas');c.width=c.height=SIDE;this.g=c.getContext('2d',{willReadFrequently:true});this.at=new Map();this.x=this.y=PAD;this.row=0
  const m=this.map=new T.CanvasTexture(c);m.generateMipmaps=false;m.minFilter=m.magFilter=T.LinearFilter;m.flipY=false;m.premultiplyAlpha=false
 }
 glyph(ch,size){
  const key=size+ch;let q=this.at.get(key);if(q)return q
  const g=this.g,px=size*DEN;g.font='bold '+px+'px monospace';const m=g.measureText(ch),l=Math.ceil(m.actualBoundingBoxLeft)+1,r=Math.ceil(m.actualBoundingBoxRight)+1,u=Math.ceil(m.actualBoundingBoxAscent)+1,d=Math.ceil(m.actualBoundingBoxDescent)+1,w=Math.max(1,l+r),h=Math.max(1,u+d)
  if(this.x+w+PAD>SIDE){this.x=PAD;this.y+=this.row+PAD;this.row=0}
  if(this.y+h+PAD>SIDE){this.at.clear();g.clearRect(0,0,SIDE,SIDE);this.x=this.y=PAD;this.row=0}
  g.fillStyle='#fff';g.textAlign='left';g.textBaseline='alphabetic';g.fillText(ch,this.x+l,this.y+u)
  q={x:this.x/SIDE,y:this.y/SIDE,w:w/SIDE,h:h/SIDE,l:l/DEN,u:u/DEN,W:w/DEN,H:h/DEN,step:m.width/DEN};this.x+=w+PAD;this.row=Math.max(this.row,h);this.map.needsUpdate=true
  this.at.set(key,q);return q
 }
}
const shader={
 vertexShader:'in vec4 box;in vec4 tint;in vec4 form;uniform vec2 size;out vec2 p;out vec4 c;out vec4 f;void main(){p=box.zw;c=tint;f=form;gl_Position=vec4(box.x/size.x*2.-1.,1.-box.y/size.y*2.,0.,1.);}',
 // form.w tells what the quad is: 0 plain, 1 a line (half length, half width), 2 an arc (radius, half width,
 // half its angle), 3 a letter, 4 a round glow that fades to its rim.
 fragmentShader:`precision highp float;in vec2 p;in vec4 c;in vec4 f;uniform sampler2D book;out vec4 O;
 void main(){float a=1.;vec3 q=c.rgb;int k=int(f.w+.5);
  if(k==1){vec2 d=abs(p)-f.xy;a=clamp(.5-d.x*${DEN.toFixed(2)},0.,1.)*clamp(.5-d.y*${DEN.toFixed(2)},0.,1.);}
  else if(k==2){float r=length(p);a=clamp(.5-(abs(r-f.x)-f.y)*${DEN.toFixed(2)},0.,1.);if(f.z<3.14159)a*=clamp(.5-(abs(atan(p.y,p.x))-f.z)*r*${DEN.toFixed(2)},0.,1.);}
  else if(k==3)a=textureLod(book,p,0.).a;
  else if(k==4){float t=clamp((length(p)-2.)/126.,0.,1.);q=mix(vec3(.1608,.2706,.2667),vec3(.0392,.0863,.1098),t);}
  a*=c.a;O=vec4(q*a,a);}`
}
let camera=null,stage=null,sheetMesh=null,mat=null
const MOST=700,data=new Float32Array(MOST*4*12)
function studio(){
 camera=new T.OrthographicCamera();stage=new T.Scene();stage.matrixWorldAutoUpdate=false;book=new Book()
 mat=new T.ShaderMaterial({glslVersion:T.GLSL3,...shader,uniforms:{size:{value:new T.Vector2()},book:{value:book.map}},depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,side:T.DoubleSide})
 const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(data,12);b.setUsage(T.DynamicDrawUsage);for(const [k,at] of [['box',0],['tint',4],['form',8]])g.setAttribute(k,new T.InterleavedBufferAttribute(b,4,at))
 g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0))
 const ix=new Uint16Array(MOST*6);for(let i=0;i<MOST;i++)ix.set([0,1,2,2,1,3].map(k=>i*4+k),i*6);g.setIndex(new T.BufferAttribute(ix,1))
 sheetMesh=new T.Mesh(g,mat);sheetMesh.frustumCulled=false;stage.add(sheetMesh)
}
// Enough of the canvas language for the instruments.
class Pen{
 constructor(w,h){this.w=w;this.h=h;this.list=[];this.x=this.y=0;this.sx=this.sy=1;this.kept=[];this.fillStyle=this.strokeStyle='#fff';this.lineWidth=1;this.globalAlpha=1;this.textAlign='left';this.path=[];this.font='bold 10px monospace'}
 save(){this.kept.push([this.x,this.y,this.sx,this.sy,this.fillStyle,this.strokeStyle,this.lineWidth,this.globalAlpha,this.textAlign])}
 restore(){const q=this.kept.pop();if(q)[this.x,this.y,this.sx,this.sy,this.fillStyle,this.strokeStyle,this.lineWidth,this.globalAlpha,this.textAlign]=q}
 translate(x,y){this.x+=x*this.sx;this.y+=y*this.sy}
 scale(x,y){this.sx*=x;this.sy*=y}
 quad(x0,y0,x1,y1,x2,y2,x3,y3,u0,v0,u1,v1,c,f0,f1,f2,kind){const a=c[3]*this.globalAlpha;this.list.push([x0,y0,u0,v0,x1,y1,u1,v0,x2,y2,u0,v1,x3,y3,u1,v1,c[0],c[1],c[2],a,f0,f1,f2,kind])}
 fillRect(x,y,w,h){
  x=this.x+x*this.sx;y=this.y+y*this.sy;w*=this.sx;h*=this.sy;if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
  const glow=this.fillStyle?.glow,all=x<=0&&y<=0&&x+w>=this.w&&y+h>=this.h;if(all)this.list.length=0
  if(glow){this.quad(x,y,x+w,y,x,y+h,x+w,y+h,x-glow[0],y-glow[1],x+w-glow[0],y+h-glow[1],[1,1,1,1],0,0,0,4);return}
  const c=hue(this.fillStyle);if(all)this.quad(x,y,x+w,y,x,y+h,x+w,y+h,0,0,0,0,c,0,0,0,0)
  else this.bar(x+w/2,y+h/2,1,0,w/2,h/2,c)
 }
 // A box of any slant with soft edges.
 bar(x,y,ux,uy,a,b,c){const A=a+1,B=b+1,X=ux*A,Y=uy*A,P=-uy*B,Q=ux*B;this.quad(x-X-P,y-Y-Q,x+X-P,y+Y-Q,x-X+P,y-Y+Q,x+X+P,y+Y+Q,-A,-B,A,B,c,a,b,0,1)}
 strokeRect(x,y,w,h){
  const c=hue(this.strokeStyle),t=this.lineWidth*Math.abs(this.sx)/2;x=this.x+x*this.sx;y=this.y+y*this.sy;w*=this.sx;h*=this.sy;if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
  this.bar(x+w/2,y,1,0,w/2+t,t,c);this.bar(x+w/2,y+h,1,0,w/2+t,t,c);this.bar(x,y+h/2,0,1,h/2-t,t,c);this.bar(x+w,y+h/2,0,1,h/2-t,t,c)
 }
 beginPath(){this.path.length=0}
 moveTo(x,y){this.path.push(0,x,y)}
 lineTo(x,y){this.path.push(1,x,y)}
 arc(x,y,r,a,b){this.path.push(2,x,y,r,a,b)}
 stroke(){
  const c=hue(this.strokeStyle),t=this.lineWidth/2,p=this.path;let x=0,y=0
  for(let i=0;i<p.length;){
   if(p[i]===2){
    const [,X,Y,r,a,b]=p.slice(i,i+6),m=(a+b)/2,k=Math.min(Math.PI,Math.abs(b-a)/2),q=r+t+1,C=Math.cos(m),S=Math.sin(m),cx=this.x+X*this.sx,cy=this.y+Y*this.sy,at=(u,v)=>[cx+u*C-v*S,cy+u*S+v*C]
    this.quad(...at(-q,-q),...at(q,-q),...at(-q,q),...at(q,q),-q,-q,q,q,c,r,t,k,2);i+=6;continue
   }
   const X=this.x+p[i+1]*this.sx,Y=this.y+p[i+2]*this.sy
   if(p[i]===1){const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy)||1e-6;this.bar((x+X)/2,(y+Y)/2,dx/l,dy/l,l/2,t*Math.abs(this.sx),c)}
   x=X;y=Y;i+=3
  }
 }
 fillText(msg,x,y){
  const size=parseFloat(this.font.match(/([\d.]+)px/)[1]),c=hue(this.fillStyle),s=[...String(msg)].map(ch=>book.glyph(ch,size));let w=0;for(const q of s)w+=q.step
  x-=this.textAlign==='center'?w/2:this.textAlign==='right'?w:0
  for(const q of s){const X=x-q.l,Y=y-q.u;this.quad(X,Y,X+q.W,Y,X,Y+q.H,X+q.W,Y+q.H,q.x,q.y,q.x+q.w,q.y+q.h,c,0,0,0,3);x+=q.step}
 }
 createRadialGradient(x,y){return {glow:[x,y],addColorStop(){}}}
}
export const ready=()=>gfx.on&&!!R
export function hold(renderer){R=renderer}
// Make letters ahead of time: pairs of a text and the sizes it is written in.
export function learn(list){if(!book)studio();for(const [t,sizes] of list)for(const k of sizes)for(const ch of new Set(t))book.glyph(ch,k)}
const due=new Set()
// Paint whatever asked for an update since the last time.
export function flush(){for(const f of due)f();due.clear()}
// The same three things that sheet() gives: a size, something to draw with, and a map.
export function sketch(w,h){
 if(!book)studio()
 const pen=new Pen(w,h),target=new T.WebGLRenderTarget(Math.round(w*DEN),Math.round(h*DEN),{depthBuffer:false,generateMipmaps:false}),map=target.texture;map.colorSpace=T.NoColorSpace
 const paint=()=>{
  const L=pen.list,n=Math.min(MOST,L.length);let o=0
  for(let i=0;i<n;i++){const q=L[i];for(let k=0;k<4;k++){data[o++]=q[k*4];data[o++]=q[k*4+1];data[o++]=q[k*4+2];data[o++]=q[k*4+3];for(let e=16;e<24;e++)data[o++]=q[e]}}
  const g=sheetMesh.geometry,b=g.attributes.box.data;b.clearUpdateRanges();b.addUpdateRange(0,n*48);b.needsUpdate=true;g.setDrawRange(0,n*6);mat.uniforms.size.value.set(w,h)
  const old=R.getRenderTarget(),auto=R.autoClear;R.autoClear=false;R.setRenderTarget(target);R.getContext().clearBufferfv(6144,0,[0,0,0,1]);R.render(stage,camera);R.setRenderTarget(old);R.autoClear=auto
 }
 Object.defineProperty(map,'needsUpdate',{set(v){if(v)due.add(paint)}})
 return {c:{width:w,height:h},g:pen,map}
}
