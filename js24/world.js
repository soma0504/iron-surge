import {T,gfx,v,group,mesh,box,face,flat,metal,Batch,seed,radial,sheet,clamp} from './parts.js'
const grey=0x455461,steel=0x74828a,ink=0x1c2934,gold=0xe6a338,ivory=0xdce5e6
function materialMap(type){
 const rand=seed(278+type),{g,map}=sheet(512,512,true)
 g.fillStyle=['#828485','#b7b8af','#a7b6bf','#70777a'][type];g.fillRect(0,0,512,512)
 if(type==0||type==3){
  for(let i=0;i<1200;i++){
   const x=rand()*512,y=rand()*512,rr=rand()*54+3
   const c=rand()>.5?'227,217,204':'21,29,36',grad=g.createRadialGradient(x,y,0,x,y,rr)
   grad.addColorStop(0,'rgba('+c+',.103)');grad.addColorStop(1,'rgba('+c+',0)')
   g.fillStyle=grad;g.fillRect(x-rr,y-rr,rr*2,rr*2)
  }
  for(let j=0;j<512;j+=type?64:256){
   g.fillStyle='#25303b88';g.fillRect(j,0,2,512);g.fillRect(0,j,512,2)
   g.fillStyle='#f4f5eb55';g.fillRect(j+2,0,1,512);g.fillRect(0,j+2,512,1)
   if(type)for(let x=0;x<512;x+=16){g.fillStyle='#13202c33';g.fillRect(0,x,512,2)}
   for(let x=6;x<512;x+=32){g.fillStyle='#13202c99';g.fillRect(j+6,x,3,3)}
  }
  if(!type)for(let j=0;j<14;j++){let x=rand()*512,y=rand()*512;g.beginPath();g.moveTo(x,y);for(let a=0;a<11;a++)g.lineTo(x+=rand()*10-4,y+=rand()*8-1);g.strokeStyle='#27272c6d';g.stroke()}
 }else{
   for(let y=0;y<512;y+=64){
    g.fillStyle='#454c55';g.fillRect(0,y,512,4)
    g.fillStyle='#d2d2ce';g.fillRect(0,y+4,512,4)
    for(let x=0;x<512;x+=64){
     let f=type==1?10:2;let n=rand()
     g.fillStyle='#202e3b';g.fillRect(x+f,y+10,64-2*f,44)
     let grad=g.createLinearGradient(x,y+11,x+11,y+52)
     grad.addColorStop(0,n>.93?'#f4cb88':n>.34?'#2e4051':'#425a6d')
     grad.addColorStop(1,n>.93?'#a59273':n>.34?'#607484':'#93a4ab')
     g.fillStyle=grad;g.fillRect(x+f+3,y+13,58-2*f,38)
     g.fillStyle='#192635';g.fillRect(x+31,y+11,2,42);g.fillStyle='#4a5760';g.fillRect(x+f,y+25,64-2*f,1)
     g.fillStyle='#e6ebe6';g.fillRect(x+f-2,y+54,68-2*f,2)
     g.fillStyle='#222b3569';g.fillRect(x+f-2,y+56,68-2*f,5)
     if(n<.18){g.fillStyle='#cbd8de87';g.fillRect(x+f+2,y+12,60-2*f,rand()*33)}
    }
   }
 }
 const im=g.getImageData(0,0,512,512),d=im.data
 for(let i=0;i<d.length;i+=4){let s=(rand()-.5)*(type?21:46);d[i]+=s;d[i+1]+=s;d[i+2]+=s}
 g.putImageData(im,0,0);map.anisotropy=4;return map
}
function tarmac(){
 const {g,map}=sheet(512,512,true),r=seed(18307)
 g.fillStyle='#989a9b';g.fillRect(0,0,512,512)
 for(let i=0;i<135;i++){
   let x=r()*512,y=r()*512,w=9+r()*120
   let c=g.createRadialGradient(x,y,0,x,y,w)
   c.addColorStop(0,r()>.52?'#e7d7b31a':'#15191f27');c.addColorStop(1,'rgba(82,84,87,0)')
   g.fillStyle=c;g.fillRect(x-w,y-w,2*w,2*w)
 }
 for(let i=0;i<11;i++){
  let x=r()*492+10,y=r()*440+12
  g.beginPath();g.moveTo(x,y)
  for(let j=0;j<23;j++)g.lineTo(x+=r()*10-4.6,y+=r()*7-1.2)
  g.lineWidth=.5+r()*1.4;g.strokeStyle='#22263379';g.stroke()
 }
 for(let lane of [65,188,324,447])for(let dx of [-17,17]){
   let x=lane+dx
   let c=g.createLinearGradient(x-13,0,x+13,0)
   c.addColorStop(0,'#11192000');c.addColorStop(.5,'#1119201a');c.addColorStop(1,'#11192000')
   g.fillStyle=c;g.fillRect(x-13,0,26,512)
 }
 let img=g.getImageData(0,0,512,512)
 for(let i=0;i<img.data.length;i+=4){let noise=(r()-.5)*23;for(let k=0;k<3;k++)img.data[i+k]+=noise}
 g.putImageData(img,0,0);map.anisotropy=4;return map
}
// Keep the mountains on the horizon while curving the upper part of the sky into a dome.
function atmosphere(sky,skyTex){
 // Project the cloud band onto the vertical portion, then fade it smoothly into
 // the upper sky. A uniform zenith avoids pinching and mirrored sun streaks.
 if(skyTex.image){
   const w=skyTex.image.width,h=skyTex.image.height,extra=Math.round(h*.5)
   const {g,map}=sheet(w,h+extra)
   g.drawImage(skyTex.image,0,extra)
   const blue=g.createLinearGradient(0,0,0,extra+h*.24)
   blue.addColorStop(0,'#07396b');blue.addColorStop(.62,'#105589');blue.addColorStop(.71,'#155d96');blue.addColorStop(1,'rgba(30,100,156,0)')
   g.fillStyle=blue;g.fillRect(0,0,w,extra+h*.24)
   map.wrapS=T.MirroredRepeatWrapping;map.repeat.x=4;skyTex=map
 }
 const dome=new T.CylinderGeometry(810,810,580,64,6,true),p=dome.attributes.position,uv=dome.attributes.uv
 for(let i=0;i<p.count;i++){
   const u=uv.getY(i),bend=clamp((u-2/3)*3)
   const radius=Math.cos(bend*Math.PI*.5),height=Math.min(532,u*870-48)+Math.sin(bend*1.57)*350
   p.setXYZ(i,p.getX(i)*radius,height,p.getZ(i)*radius)
 }
 const shell=mesh(sky,dome,flat(0xffffff,{map:skyTex,side:T.BackSide,fog:false}),0,0,0)
 shell.scale.x=-1;shell.rotation.y=.68
}
export function landscape(scene,assemble,skyTex){
 const rand=seed(127),obstacles=[],root=group(scene),hangar=group(root),outdoor=group(root),white=0xffffff
 scene.background=new T.Color(0x99bed7);scene.fog=new T.FogExp2(0xb7ccda,.0036)
 let hemi=new T.HemisphereLight(0xe2f3ff,0x887869,1.47);scene.add(hemi)
 let key=new T.DirectionalLight(0xfff2d9,2.27);key.position.set(116,151,-74);scene.add(key)
 let rim=new T.DirectionalLight(0xaccfff,.7);rim.position.set(-84,12,110);scene.add(rim)
 const sky=group(scene);if(skyTex){skyTex.colorSpace=T.SRGBColorSpace;skyTex.wrapS=T.MirroredRepeatWrapping;skyTex.repeat.x=4;atmosphere(sky,skyTex)}
 const mats={}
 for(let [k,i] of ['pavement','office','glass','panel'].entries())mats[i]=metal(white,{map:materialMap(k),vertexColors:true,specular:k==2?0x647685:0x13171a,shininess:38,pbr:{nrm:['stone','facade','glass','panel'][k],pic:true,defines:{G_LAND:1,...(k===0?{G_WET:'.58'}:{G_WALL:1})}}})
 mats.road=metal(white,{map:tarmac(),vertexColors:true,specular:0x15191c,shininess:13,pbr:{nrm:'road',pic:true,defines:{G_LAND:1,G_GRAIN:'.34',G_WET:'.56'}}})
 const b=new Batch(),h=new Batch(),a=new Batch(),bridge=group(hangar),glow=radial()
 const p=(x,z,w,d,c,y=.04)=>b.plane(c,x,y,z,w,d,-Math.PI/2)
 const shadow=sheet(2048,2048),ctx=shadow.g
 ctx.scale(2048/540,2048/540);ctx.translate(270,492)
 const addShadow=(x,z,w,d,H)=>{
   let l=x-w/2,r=x+w/2,f=z-d/2,t=z+d/2,dx=-H*.768,dz=H*.49
   ctx.fillStyle='#15212d';ctx.beginPath();ctx.moveTo(l,f);ctx.lineTo(r,f);ctx.lineTo(r,t);ctx.lineTo(r+dx,t+dz);ctx.lineTo(l+dx,t+dz);ctx.lineTo(l+dx,f+dz);ctx.fill()
 }
 function solid(x,z,w,d,y,base=0){obstacles.push(new T.Box3(v(x-w/2,base,z-d/2),v(x+w/2,y,z+d/2)))}
 function sign(par,msg,x,y,z,w,h,angle=0,fill='#ced7d7',bg='#27394b'){
   let {g,map}=sheet(512,128);g.fillStyle=bg;g.fillRect(0,0,512,128)
   g.fillStyle=fill;g.font='900 87px Arial';g.textAlign='center';g.fillText(msg,256,96,482)
   let ob=face(par,flat(white,{map}),x,y,z,w,h);ob.rotation.y=angle;return ob
 }
 b.plane(0xd1d5d5,0,0,-220,526,534,-Math.PI/2,0,0,'pavement',30,30)
 b.plane(0x426578,0,-1.9,-180,1500,1500,-Math.PI/2,0,0,'pavement',31,31)
 for(let x of [-177,-92,0,92,177]){
  b.plane(0x747e88,x,.018,-251,33,438,-Math.PI/2,0,0,'road',1,14)
  for(let s of [-1,1]){
   p(x+s*15.6,-252,.23,435,ivory,.036);p(x+s*.21,-258,.16,425,gold,.036)
   for(let j=0;j<39;j++)p(x+s*7.7,-44-j*11,.2,4.7,0xd4d6cf,.044)
  }
 }
 for(let z of [-106,-192,-278,-364,-450]){
  b.plane(0x75838b,0,.027,z,26,436,-Math.PI/2,Math.PI/2,0,'road',1,15)
  for(let j=0;j<48;j++)p(-211+j*9,z,4,.23,0xffd998,.059)
  for(let x of [-177,-92,0,92,177])for(let i=-5;i<=5;i++)for(let s of [-1,1])p(x+i*2.56,z+s*16,1.14,4,ivory,.062)
 }
 for(let j=0;j<12;j++)for(let s of [-1,1])p(s*11.8,-38-j*4,4,.66,0xf9f5e8,.058)
 function block(x,z,w,d,H){
  let type=rand()<.52?'office':'glass',c=rand()>.5?0xecf2fd:0xdcd9cb
  solid(x,z,w,d,H+1);addShadow(x,z,w,d,H)
  b.box(0x48545c,x,H/2,z,w,H,d)
  b.box(0x9a9d9b,x,.3,z,w+5,.64,d+5)
  for(let s of [-1,1]){
    b.plane(c,x,H*.5+.8,z+s*(d*.5+.055),w,H-1.6,0,s==1?0:Math.PI,0,type,w/27,H/30)
    b.plane(c,x+s*(w*.5+.055),H*.5+.8,z,d,H-1.6,0,s*Math.PI/2,0,type,d/27,H/30)
    for(let i of [-1,1])b.box(0x91999d,x+s*w/2,H*.5,z+i*d/2,.9,H,1.1)
    b.box(0x9a9da0,x+s*w*.29,H*.5,z,.77,H,d+.66)
  }
  for(let y=4.5;y<H;y+=14)b.box(0x899295,x,y,z,w+1,.57,d+1)
  b.box(0xa6aba7,x,H,z,w+1,.83,d+1)
  b.box(0x4b5a66,x,H+.44,z,w-1,.22,d-1)
  b.box(0x8c918f,x-w*.2,H+2,z-d*.2,w*.35,4,d*.39)
  for(let j=0;j<4;j++){
    let dx=x+3+Math.floor(j/2)*5,dz=z+(j%2)*6-4
    b.box(0x919794,dx,H+1.6,dz,3.8,2.6,4.2);b.box(0x344752,dx,H+2.92,dz,3.1,.3,3.1)
  }
  b.box(steel,x-w*.22,H+8,z-d*.18,.31,16,.31);b.box(0xff5022,x-w*.22,H+16,z-d*.18,.61,.61,.61,0,0,0,'light')
 }
 function warehouse(x,z,w,d,H){
   solid(x,z,w,d,H);addShadow(x,z,w,d,H)
   b.box(0x8f999e,x,H/2,z,w,H,d,0,0,0,'panel',3,2)
   b.box(0x4f636f,x,H,z,w+1.5,.87,d+1.5)
   for(let s of [-1,1]){
     b.box(steel,x+w*.5*s,H/2,z,1.24,H,d)
     b.plane(0xc2cdd3,x+(w*.5+.64)*s,H/2,z,d,H,0,s*Math.PI/2,0,'panel',d/12,H/8)
     b.box(0x253644,x+(w*.5+.68)*s,H*.68,z,.22,H*.22,d+.04)
     b.plane(0xdcebf3,x+(w*.5+.81)*s,H*.68,z,d-.01,H*.19,0,s*Math.PI/2,0,'glass',d/15,.122)
     b.box(0xc07933,x+(w*.5+.86)*s,H*.52,z,.15,.28,d)
     for(let j=-2;j<=2;j++)b.box(0x53626b,x+(w*.5+.84)*s,H*.48,z+d*j*.24,.39,H*.94,.37)
     for(let j=-2;j<=2;j++){
       b.box(0x283945,x+j*w*.18,7.21,z+s*(d*.5+.36),5.6,.27,.78)
       b.box(0xffebb8,x+j*w*.18,7.01,z+s*(d*.5+.56),2.4,.15,.22,0,0,0,'light')
     }
     b.box(0x304353,x,H*.66,z+s*d*.5,w,.72,.35)
     for(let k=-2;k<=2;k++)b.box(0x303e46,x+k*w*.18,3.45,z+s*d*.5,5,6.9,.43,0,0,0,'panel',.4,1)
   }
   if(Math.abs(x)<60){
    const code=(x<0?'W':'E')+(z<-200?'04':'02')
    sign(outdoor,'DOCK   /   '+code,x,H-.97,z+d/2+.31,11.8,1.62,0,'#f4f6ec','#253948')
    for(let j=0;j<4;j++)b.box(j%2?ink:gold,x+9.5+j*1.19,H-.97,z+d/2+.22,.94,1.67,.21,0,0,-.31)
   }
   for(let i=-2;i<=2;i++)b.box(0x92a2ab,x+w*.18*i,H+.59,z,2.4,.26,d*.84)
 }
 const spool=new T.CylinderGeometry(1,1,1,16),fir=new T.SphereGeometry(1,7,5)
 const leaves=seed(743)
 for(let i=0;i<fir.attributes.position.count;i++){
   const pos=fir.attributes.position,x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   let wiggle=.94+.15*Math.sin(x*51+y*8.7+z*4.2)
   pos.setXYZ(i,x*wiggle,y*.54*wiggle,z*wiggle)
 }
 fir.computeVertexNormals()
 function grove(x,z){
  for(let i=-2;i<=2;i++){
   let H=3+rand()*4;b.box(0x463b32,x,H*.35,z+i*7,.4,H*.7,.4)
   const tilt=leaves()-.5,R=1.57+leaves()*.6
   b.add(fir,rand()>.5?0x425e44:0x516544,x,H*.74,z+i*7,R,H*.75,R,.18,tilt*7,.15)
   b.add(fir,0x596f45,x+tilt,H*.97,z+i*7+.47,R*.88,H*.77,R*.82,.18,-tilt*7,-.15)
   addShadow(x,z+i*7,2.6,2.6,1.12*H)
  }
 }
 for(let s of [-1,1])for(let j=0;j<5;j++){
   let z=-149-86*j
   if(j<4){
    if(j%2==0)warehouse(s*48,z,35,34,12)
    else block(s*48,z,33,33,29+rand()*32)
    block(s*135,z+6,31,28,24+rand()*51)
    warehouse(s*137,z-17,38,12,8)
    grove(s*24,z);grove(s*107,z)
   }
   for(let i=0;i<3;i++)block(s*(220+rand()*18),z+i*31,22+rand()*13,23,36+rand()*81)
 }
 for(let j=-6;j<=6;j++)block(33*j,-474,23,22,15+rand()*56)
 for(let s of [-1,1]){
   for(let i=0;i<4;i++){
    let x=s*(83+i*25),z=-59
    b.add(spool,0xa0a8ad,x,10,z,10,20,10);solid(x,z,18,18,20);addShadow(x,z,19,19,20)
    for(let y of [1,15,19])b.add(spool,y==15?0xc74729:0xc4cbcd,x,y,z,10.18,1.1,10.18)
   }
   for(let j=0;j<10;j++){
    let x=s*(42+(j%2)*14),z=-58-Math.floor(j/2)*7
    b.box([0xa3452b,0x3d5768,0x847252][j%3],x,2,z,12,4,5,0,0,0,'panel',2,1)
    b.box(ink,x,3.96,z,12.1,.12,5.1);solid(x,z,12,5,4);addShadow(x,z,12,5,4)
   }
   let x=s*29
   for(let j=0;j<2;j++){
    let Z=-45-44*j
    b.add(spool,steel,x,11,Z,.39,22,.39);b.box(ink,x,22,Z,5,2,.56)
    for(let k=-2;k<=2;k++)b.box(white,x+k*.94,22,Z+.34,.68,1.16,.088,0,0,0,'light')
   }
   for(let j=0;j<4;j++){
    let x=s*(75+39*j),z=-19
    for(let dx of [-1,1]){
     b.box(gold,x+dx*1.39,23,z,.6,46,.81)
     b.box(gold,x+dx*1.5,47,z,.5,.6,55)
    }
    for(let i=0;i<6;i++)b.box(gold,x,3.81+i*7.5,z,.46,8.08,.48,0,0,i%2?.352:-.352)
    b.box(gold,x,48.63,z,4.1,.64,55)
    for(let i=0;i<14;i++)b.box(gold,x,47.8,z-25.37+3.9*i,.52,.38,4.25,i%2?.413:-.413)
    for(let k of [-1,1])b.box(0x52646d,x,53,z+7*k,.14,.16,24,k*.43)
    b.box(gold,x,53,z,.81,10.5,.86)
    b.box(0xff4c18,x,58.5,z,.58,.55,.58,0,0,0,'light')
    for(let k=0;k<8;k++)b.box(ink,x,49,z+3*k-11,5.9,.33,.71)
    b.box(grey,x,49,z+19,6.45,7,7);b.box(ink,x,39,z-22,.14,15,.14)
   }
 }
 b.finish(outdoor,mats)
 // Dock structure. Launch lane runs down -Z.
 h.box(ink,0,15,19,106,30,1,0,0,0,'panel',13,4);solid(0,18.05,106,2.9,30) // Include the upright ribs and projecting bay sign
 h.box(0x3a4852,0,29.9,-8,106,1,55,0,0,0,'panel',13,8);solid(0,-8,106,55,30.4,26.4) // Crossbeams below the ceiling
 h.box(0x303d49,0,27,-35,105,6,1);solid(0,-35,105,1,30,24)
 ctx.fillStyle='#122336';ctx.fillRect(-54,-35,108,55)
 const allies=[]
 sign(hangar,'07   /   LAUNCH GATE',0,26.55,-34.45,19,3.8)
 for(let s of [-1,1]){
  h.box(0x283846,s*52,15,-8,1,30,55,0,0,0,'panel',10,5);solid(s*52,-8,1,55,30)
  h.box(0x2f3e49,s*35.5,12,-35,34,24,1,0,0,0,'panel',6,4);solid(35.5*s,-35,34,1,24)
  h.box(steel,s*19,12,-34.6,1.12,24,1.9)
  for(let j=0;j<12;j++)h.box(j%2?0x111517:gold,19*s,j*.71+.42,-33.52,.94,.64,.21,0,0,-.31)
  h.box(gold,s*10,.06,-9,.19,.02,50)
  for(let j=0;j<4;j++){
    let x=s*(7+j*12)
    for(let i=-2;i<=2;i++){
     let z=-8+i*10
     h.box(ink,x,28.3,z,2,.74,8.7)
     for(let k of [-1,1])h.box(0xebfaff,x+k*.49,27.91,z,.3,.068,7.28,0,0,0,'light')
    }
  }
  for(let j=-2;j<=2;j++){
    let z=-8+j*10
    h.box(ink,s*45,13,z,1.51,26,1.6);h.box(steel,s*45,24.3,z,2,9,2.3,0,0,s*.54)
    h.box(0x77818b,s*45,12,z,1.88,1,2.12)
    h.box(0xb7eaff,s*44.22,15,z,.2,6,.38,0,0,0,'light')
    h.box(0x14212b,0,27.1,z,104,1.2,.42)
    h.box(0x4a5b68,0,26.54,z,104,.23,1.4)
  }
  h.box(gold,s*31.5,23,-7,1.25,1.84,53)
  for(let i=0;i<2;i++){
    let z=5-i*27
    let ally=assemble(hangar,false,true);ally.root.position.set(32*s,0,z);ally.root.rotation.y=s*1.57
    ally.pose({open:i==0?1:0});ally.mat.color.set(0xb7c0c9);allies.push(ally)
    sign(hangar,(s<0?'A':'B')+'0'+(i+1),s*51.36,20,z,12,4,-s*1.57)
    solid(s*32,z,10,13,19)
    for(let y of [5,11.25]) {
     h.box(grey,39*s,y,z,8,.52,16)
     for(let j=-4;j<=4;j++)h.box(ink,s*35,y+1,z+j*2,.084,1.74,.09)
     h.box(gold,s*35,y+1.86,z,.16,.11,16)
    }
  }
  h.box(ink,s*12.6,11.14,3,3,.62,24)
  for(let i=0;i<13;i++){
    h.box(steel,s*11.22,12,15-i*2,.081,1.19,.08);h.box(steel,s*13.7,12,15-i*2,.081,1.19,.08)
    h.box(grey,s*12.55,5.55,15-i*2,.57,11,.51)
  }
  solid(s*12.6,3,3,24,13)
  for(let y of [11.97,12.55])h.box(y>12?gold:steel,s*11.22,y,3,.1,.091,24)
  for(let z of [-7,-18,3,13]){
    h.box(ink,s*18,10.64,z,1.76,21,1.76)
    h.box(0x758390,s*18,20.13,z,2.32,2,2.54);solid(s*18,z,2,2,22)
    h.box(0xffe3ad,s*16.88,14,z,.25,.26,.74,0,0,0,'light')
  }
  const light=new T.PointLight(s<0?0x9ed8ff:0xffc488,112,32,1.52);light.position.set(s*6,17,-7);hangar.add(light)
 }
 for(let i=0;i<14;i++)h.box(i%2?0x4b5964:0x2e3e49,(i-6)*7,16,18,1.3,31,2.4)
 sign(hangar,'MAINTENANCE   /   07',0,19,16.6,20,4)
 for(let s of [-1,1]){
  a.box(gold,s*1.12,11.32,-7.17,.19,.19,9.77)
  for(let z=-2.5;z>=-12;z-=1.5)a.box(steel,s*1.09,11.99,z,.076,1.19,.076)
  for(let y of [12,12.52])a.box(steel,s*1.09,y,-7.17,.078,.081,9.6)
 }
 a.box(ink,0,11.16,-7.17,2.18,.26,9.84)
 for(let i=0;i<25;i++)a.box(0x929ea1,0,11.31,-2.46-i*.389,2.04,.12,.37)
 a.finish(bridge);h.finish(hangar,mats)
 if(!gfx.on){const shade=face(root,flat(0xffffff,{map:shadow.map,transparent:true,opacity:.49,depthWrite:false}),0,.078,-222,540,540);shade.rotation.x=-Math.PI/2}
 // Bin structural geometry by city block for frustum and distance culling.
 const chunks=[]
 for(const item of outdoor.children.slice()){
  const geo=item.geometry
  if(geo.attributes.position.count<20000||item.material.map)continue
  const tiles=new Map(),points=geo.attributes.position,index=geo.index.array
  for(let i=0;i<index.length;i+=3){
   let k=index[i],x=points.getX(k),z=points.getZ(k)
   const key=Math.floor(x/108)*100+Math.floor(z/108)
   if(!tiles.has(key))tiles.set(key,[])
   tiles.get(key).push(k,index[i+1],index[i+2])
  }
  for(const indices of tiles.values()){
   let g=new T.BufferGeometry(),used=new Map(),take=[],ix=[]
   for(const index of indices){
    if(!used.has(index)){used.set(index,take.length);take.push(index)}
    ix.push(used.get(index))
   }
   for(const [name,attr] of Object.entries(geo.attributes)){
    const size=attr.itemSize,data=new Float32Array(take.length*size)
    take.forEach((key,i)=>{for(let j=0;j<size;j++)data[i*size+j]=attr.array[key*size+j]})
    g.setAttribute(name,new T.BufferAttribute(data,size))
   }
   g.setIndex(ix);g.computeBoundingSphere()
   chunks.push(mesh(outdoor,g,item.material,0,0,0))
  }
  outdoor.remove(item);geo.dispose()
 }
 const freeze=o=>{if(o.isMesh){
   o.userData.scenery=true
   o.userData.floor=o.material===mats.pavement||o.material===mats.road
 }}
 root.traverse(freeze);sky.traverse(freeze)
 return {root,mats,sky,obstacles,bridge,hangar,allies,hemi,key,rim,indoors:0,update(camera){
   for(let part of chunks){
     let sphere=part.geometry.boundingSphere
     part.visible=camera.position.distanceTo(sphere.center)<sphere.radius+385
   }
   sky.position.copy(camera.position);hangar.visible=camera.position.z>-185
   const indoors=clamp((camera.position.z+42)/17)*clamp((59-Math.abs(camera.position.x))/11)
   this.indoors=indoors;if(!gfx.on){key.intensity=2.36-indoors*1.21;hemi.intensity=1.69-indoors*.32}
 }}
}
