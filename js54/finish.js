import * as T from '../vendor/three.core.min.js'
// All rigid pieces share one shader. A fixed gutter separates paint, milled
// metal, soft seals, optics, foil and caution markings within every map.
const swatch=[0,0,2,2,4,3,1,1,1,7,5,6,3,6,4,0,7]
// Where a point of a plate of this paint finds its finish. `extra` lifts it to the storey for ornaments.
export const place=(id,u,t,extra)=>{const tile=swatch[id];return [((tile%4)+.5+.431*Math.tanh(u*.316))/4,((tile>>2)+.5+.431*Math.tanh(t*.316))/2+(extra?1:0)]}
export function decode(info,bin){
 const view=new DataView(bin)
 const friendly=info.palette.map(h=>new T.Color('#'+h)),hostile=friendly.slice()
 for(const [i,h] of Object.entries({0:'47586a',1:'36465a',2:'2e353f',6:'b33410',7:'eb7322',8:'762719',9:'e29755',10:'ff5813'}))hostile[+i]=new T.Color('#'+h)
 for(const [i,h] of Object.entries(info.hostile||{}))hostile[+i]=new T.Color('#'+h)
 const skins=[[],[]]
 for(const bone of info.bones){
   const pairs=[[],[]]
   for(const [base,count,start,n] of [bone.near,bone.far]){
     const position=new Float32Array(count*3),normal=new Float32Array(count*3)
     const slot=new Uint8Array(count*2),uv=new Float32Array(count*2),colors=[new Float32Array(count*3),new Float32Array(count*3)]
     for(let i=0,k=base*12;i<count;i++,k+=12){
       const j=i*3
       for(let a=0;a<3;a++){
         position[j+a]=view.getInt16(k+2*a,true)/(info.precision||2000)
         normal[j+a]=view.getInt8(k+6+a)/127
       }
       const id=view.getUint8(k+9),tile=swatch[id],axis=view.getUint8(k+11)
       const u=position[j+(axis===1?2:0)],t=position[j+(axis===2?2:1)]
       uv[2*i]=((tile%4)+.5+.431*Math.tanh(u*.316))/4
       uv[2*i+1]=((tile>>2)+.5+.431*Math.tanh(t*.316))/2
       if(info.visor&&bone.name==='head')uv[2*i]+=id===10?1:2 // gfx.js lights the visor by this
       const ao=id===10?1.5:view.getUint8(k+10)/236;slot[2*i]=id;slot[2*i+1]=view.getUint8(k+10)
       for(let idx=0;idx<2;idx++){
         const c=(idx?hostile:friendly)[id]
         colors[idx][j]=c.r*ao;colors[idx][j+1]=c.g*ao;colors[idx][j+2]=c.b*ao
       }
     }
     // Team colours share the rigid surfaces. Only the paint differs.
     // The moving cape already has a private copy in parts.js.
     const index=new T.BufferAttribute(new Uint16Array(bin,info.indices+2*start,n),1)
     const pos=new T.BufferAttribute(position,3);pos.slot=slot;const norm=new T.BufferAttribute(normal,3)
     const tex=new T.BufferAttribute(uv,2)
     for(const idx of [0,1]){
       const g=new T.BufferGeometry()
       g.setIndex(index)
       g.setAttribute('position',pos)
       g.setAttribute('normal',norm)
       g.setAttribute('uv',tex)
       g.setAttribute('color',new T.BufferAttribute(colors[idx],3))
       pairs[idx].push(g)
     }
   }
   // Two lighter lists of faces over the same corners: 2 for a machine seen from outside, 3 for the middle distance.
   for(const pair of pairs)for(const [k,name] of [[2,'fine'],[3,'mid']]){
     const at=bone[name],g=pair[k]=new T.BufferGeometry();g.attributes={...pair[0].attributes}
     g.setIndex(at?.[1]?new T.BufferAttribute(new Uint16Array(bin,info.indices+2*at[0],at[1]),1):pair[0].index)
   }
   skins[0].push(pairs[0]);skins[1].push(pairs[1])
 }
 return skins
}
export function atlas(rng){
 const S=192,w=S*4,h=S*2
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d',{willReadFrequently:true}),img=g.getImageData(0,0,w,h)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 if(img.data.length!==w*h*4)return {map}
 const orm=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4),light=new Uint8Array(w*h*4)
 for(let row=0;row<h;row++){
   const y=h-1-row
   for(let x=0;x<w;x++){
     const p=(row*w+x)*4,tile=(x/S|0)+4*(y/S|0),metal=[2,4,6].includes(tile)
     const grain=rng()-.5,jitter=rng()-.5
     const brush=metal?Math.sin(y*2.71)+Math.sin(y*.54)*.68:0
     const trail=.57*Math.sin(x*.071)*Math.sin(y*.044+x*.018)+.43*Math.sin(x*.078+y*.084)
     const lum=tile===5?255:245+grain*11+3.1*brush+6*trail
     img.data[p]=img.data[p+1]=img.data[p+2]=lum;img.data[p+3]=255
     orm[p]=255;orm[p+1]=Math.min(249,[98,93,138,197,118,57,69,112][tile]+grain*17+brush*5-trail*10)
     orm[p+2]=[54,72,178,26,201,20,226,75][tile];orm[p+3]=255
     const strength=tile===5?0:metal?17:11
     normal[p]=128+grain*strength;normal[p+1]=128+jitter*strength+4*brush;normal[p+2]=255;normal[p+3]=255
     light[p]=light[p+1]=light[p+2]=tile===5?255:0;light[p+3]=255
   }
 }
 g.putImageData(img,0,0)
 for(let i=0;i<800;i++){
   const x=rng()*w,y=rng()*h
   if(x>S&&x<2*S&&y<S)continue
   g.beginPath();g.lineWidth=.29+rng()*.56;g.strokeStyle=rng()>.44?'#211d191e':'#ffffff9f'
   g.moveTo(x,y);g.lineTo(x+1+rng()*12,y+rng()*2.7);g.stroke()
 }
 function texture(bytes){
   const t=new T.DataTexture(bytes,w,h)
   t.flipY=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
   t.needsUpdate=true;return t
 }
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 return {map,orm:texture(orm),normal:texture(normal),light:texture(light)}
}
export function coating(a,hostile){
 const m=new T.MeshStandardMaterial({map:a.map,vertexColors:true,roughness:1,metalness:1,
    roughnessMap:a.orm||null,metalnessMap:a.orm||null,normalMap:a.normal||null,
    normalScale:new T.Vector2(.58,.58),emissiveMap:a.light||null,
    emissive:a.light?(hostile?0xff390b:0xff220a):0x000000,emissiveIntensity:1.75})
 if(a.orm)m.defines={...m.defines,G_SUIT:'.42',G_ENV:'1.3'}
 m.userData.cast=true
 return m
}
export function reflection(bay){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
 const g=canvas.getContext('2d'),sky=g.createLinearGradient(0,0,0,256)
 sky.addColorStop(0,bay?'#566d87':'#84aeca');sky.addColorStop(.43,bay?'#304054':'#e3e7eb')
 sky.addColorStop(.56,bay?'#0d1929':'#575961');sky.addColorStop(1,bay?'#263447':'#88837f')
 g.fillStyle=sky;g.fillRect(0,0,512,256)
 for(let i=0;i<17;i++){
   g.fillStyle=bay?'#172530':'#525963'
   g.fillRect(i*31,101+(17*i)%26,26,37)
   if(bay){g.fillStyle=i%3?'#ceecff':'#fff0d9';g.fillRect(i*31+6,42+(23*i)%73,i%4===2?16:6,54)}
 }
 const out=new T.CanvasTexture(canvas)
 out.colorSpace=T.SRGBColorSpace;out.mapping=T.EquirectangularReflectionMapping
 return out
}
