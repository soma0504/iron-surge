// Compatibility path for browsers with hardware acceleration disabled.
// Rasterize the very same Three.js geometry and instrument textures into an RGBA buffer.
import {T} from './parts.js'
const textures=new WeakMap()
function pixels(map){
 if(!map||!map.image)return null
 let out=textures.get(map)
 if(out&&out.version===map.version)return out
 const c=map.image,w=c.width,h=c.height
 let context
 if(c.getContext)context=c.getContext('2d')
 else{
  let a=document.createElement('canvas');a.width=w;a.height=h;context=a.getContext('2d',{willReadFrequently:true});context.drawImage(c,0,0)
 }
 const rgba=context.getImageData(0,0,w,h).data
 out={version:map.version,w,h,data:new Uint32Array(rgba.buffer),x:map.wrapS,y:map.wrapT,u:map.repeat.x,v:map.repeat.y}
 textures.set(map,out)
 return out
}
function wrap(v,mode){
 if(mode===1000)return v-Math.floor(v)
 if(mode===1002)return 1-Math.abs((v-Math.floor(v/2)*2)-1)
 return v<0?0:v>=1?.999999:v
}
function vertex(){return {x:0,y:0,z:0,u:0,v:0,r:0,g:0,b:0}}
function lerp(out,a,b){
 const k=(.04-a.z)/(b.z-a.z)
 out.x=a.x+(b.x-a.x)*k;out.y=a.y+(b.y-a.y)*k;out.z=.04;out.u=a.u+(b.u-a.u)*k;out.v=a.v+(b.v-a.v)*k
 out.r=a.r+k*(b.r-a.r);out.g=a.g+k*(b.g-a.g);out.b=a.b+k*(b.b-a.b)
 return out
}
const g255=new Int32Array(4097)
for(let i=0;i<=4096;i++)g255[i]=Math.min(255,Math.round(255*(i/2048)**.4545))
const rgb=x=>g255[Math.min(4096,Math.max(0,x*2048|0))]
// Evaluate the cast surfaces at shared vertices, then interpolate lighting
// perspective-correctly inside each triangle. The CPU path has no GPU maps.
function surfaceLight(dst,offset,n,N,C,uv,scale,view,half,sun,red,green,blue){
 const x=N[offset],y=N[offset+1],z=N[offset+2]
 const nx=x*n[0]+y*n[3]+z*n[6],ny=x*n[1]+y*n[4]+z*n[7],nz=x*n[2]+y*n[5]+z*n[8]
 const tile=(uv[2*offset/3]*4|0)+4*(uv[2*offset/3+1]*2|0)
 const metal=tile===2||tile===4||tile===6,optic=tile===5
 let ax=Math.max(0,nx*.521+ny*.689-nz*.503),bounce=Math.max(0,-nx*.698+ny*.257+nz*.669)
 const diffuse=.389+.201*ny+.922*ax*sun+.306*bounce
 const nv=Math.max(0,nx*view.x+ny*view.y+nz*view.z)
 let highlight=Math.max(0,nx*half.x+ny*half.y+nz*half.z)
 highlight*=highlight;highlight*=highlight;highlight*=highlight;highlight*=highlight
 const shine=highlight*highlight*(tile===3?.024:metal?.49:.18)*sun
 const edge=(1-nv)*(1-nv)*(1-nv)*(.28+.47*bounce+.2*ny)
 const horizon=ny*(nv*2)-view.y
 const strip=Math.max(0,1-Math.abs(horizon-.43)*7)
 const rim=strip*strip*(metal?.163:.039)+edge*(metal?.55:.276)
 const level=optic?1.32:diffuse
 dst[offset]=rgb(C[offset]*red*level+shine+rim*.56)*scale
 dst[offset+1]=rgb(C[offset+1]*green*level+shine*.952+rim*.82)*scale
 dst[offset+2]=rgb(C[offset+2]*blue*level+shine*.871+rim)*scale
}
function tint(a,t,i){a.r=t[i];a.g=t[i+1];a.b=t[i+2]}
export class CPU{
 constructor(){
  this.domElement=document.createElement('canvas')
  this.ctx=this.domElement.getContext('2d',{alpha:false})
  this.isSoftware=true;this.vp=new T.Matrix4();this.mvp=new T.Matrix4();this.frustum=new T.Frustum()
  this.n=new T.Matrix3();this.color=new T.Color();this.items=[];this.alpha=[];this.cabin=[];this.scenery=[];this.shadows=[];this.anchor=new T.Matrix4();this.view=new T.Matrix4();this.local=new T.Matrix4()
  this.buf=new Float32Array(0);this.clip=[vertex(),vertex(),vertex(),vertex(),vertex()]
  this.ctx.imageSmoothingEnabled=false
  this.lights=new Float32Array(0);this.eyeDir=new T.Vector3();this.halfDir=new T.Vector3();this.main=new T.Vector3(.521,.689,-.503)
 }
 setSize(w,h){
  this.w=this.domElement.width=w;this.h=this.domElement.height=h
  this.img=this.ctx.createImageData(w,h);this.buf32=new Uint32Array(this.img.data.buffer)
  this.z=new Float32Array(w*h)
  this.cachedZ=new Float32Array(w*h);this.cachedColor=new Uint32Array(w*h)
  this.shellZ=new Float32Array(w*h);this.shellColor=new Uint32Array(w*h)
  this.shellOK=this.backgroundOK=false
 }
 render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  {
   const f=scene.fog,b=scene.background?.isColor?scene.background:null,s=c=>[g255[Math.min(4096,c.r*2048|0)],g255[Math.min(4096,c.g*2048|0)],g255[Math.min(4096,c.b*2048|0)]]
   const [r,g,bl]=b?s(b):[153,190,215];this.back=0xff000000|bl<<16|g<<8|r;this.back>>>=0
   this.haze=f?s(f.color):[183,204,218];this.thick=f?f.density*f.density/9:0
  }
  this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  this.frustum.setFromProjectionMatrix(this.vp)
  this.items.length=this.alpha.length=this.scenery.length=this.shadows.length=this.cabin.length=0
  let stamp=0
  scene.traverseVisible(o=>{
    if(o.isDirectionalLight&&o.position.x>0)this.sun=o.intensity
    if(!o.isMesh&&!o.isSprite)return
    if(o.isMesh&&o.frustumCulled&&!this.frustum.intersectsObject(o))return
    if(o.userData.consoleShell){this.cabin.push(o);return}
    if(o.userData.scenery){
     stamp=(stamp*31+o.id)|0
     if(o.material.transparent)this.shadows.push(o)
     else this.scenery.push(o)
     return
    }
    if(o.material.transparent)this.alpha.push(o);else this.items.push(o)
  })
  // Reuse static dashboard depth in camera space. The dials and handles are dynamic.
  let shellReuse=false
  if(this.cabin.length){
   const local=this.local.multiplyMatrices(cam.matrixWorldInverse,this.cabin[0].matrixWorld)
   shellReuse=this.shellOK&&this.shellFov===cam.fov&&this.shellCount===this.cabin.length
   for(let i=0;i<16&&shellReuse;i++)if(Math.abs(local.elements[i]-this.anchor.elements[i])>.00001)shellReuse=false
   if(!shellReuse){
    this.z.fill(0);this.buf32.fill(this.back)
    for(const item of this.cabin)this.mesh(item,cam)
    this.shellZ.set(this.z);this.shellColor.set(this.buf32)
    this.anchor.copy(local);this.shellOK=true;this.shellFov=cam.fov;this.shellCount=this.cabin.length
   }
  }else {shellReuse=this.shellCount===0;this.shellOK=false;this.shellCount=0}
  if(this.backgroundOK&&this.view.equals(this.vp)&&this.lastStamp===stamp&&shellReuse){
   this.z.set(this.cachedZ);this.buf32.set(this.cachedColor)
  }else{
   if(this.shellOK){
    if(shellReuse){this.z.set(this.shellZ);this.buf32.set(this.shellColor)}
   }else{this.z.fill(0);this.buf32.fill(this.back)}
   for(let o of this.scenery)if(o.material.fog&&!o.userData.floor)this.mesh(o,cam)
   for(let i=this.scenery.length-1;i>=0;i--)if(this.scenery[i].userData.floor)this.mesh(this.scenery[i],cam)
   for(let o of this.scenery)if(!o.material.fog)this.mesh(o,cam)
   for(let o of this.shadows)this.mesh(o,cam)
   this.view.copy(this.vp);this.lastStamp=stamp;this.backgroundOK=true
   this.cachedZ.set(this.z);this.cachedColor.set(this.buf32)
  }
  for(let k=this.items.length-1;k>=0;k--)this.mesh(this.items[k],cam)
  for(const o of this.alpha)if(o.isMesh)this.mesh(o,cam)
  this.ctx.putImageData(this.img,0,0)
  for(const o of this.alpha)if(o.isSprite){
   const center=new T.Vector3().setFromMatrixPosition(o.matrixWorld),p=center.clone().project(cam)
   if(p.z>1||p.z<0)continue
   let w=o.scale.x*this.h*cam.projectionMatrix.elements[5]/center.distanceTo(cam.position)
   this.ctx.globalCompositeOperation='lighter';this.ctx.globalAlpha=o.material.opacity*.68
   this.ctx.drawImage(o.material.map.image,(1+p.x)*this.w/2-w/2,(1-p.y)*this.h/2-w/2,w,w)
   this.ctx.globalAlpha=1;this.ctx.globalCompositeOperation='source-over'
  }
 }
 mesh(o,cam){
  const mat=o.material,g=o.geometry,A=g.attributes,P=A.position.array,N=A.normal?.array,C=A.color?.array,U=A.uv?.array,J=g.index?.array
  const m=this.mvp.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld).elements,n=this.n.getNormalMatrix(o.matrixWorld).elements
  const tex=pixels(mat.map),size=P.length/3
  if(this.buf.length<size*4)this.buf=new Float32Array(size*4)
  const f=this.buf,w=this.w,h=this.h,sx=cam.projectionMatrix.elements[0],sy=cam.projectionMatrix.elements[5]
  for(let i=0,k=0;i<P.length;i+=3,k+=4){
   let x=P[i],y=P[i+1],z=P[i+2]
   let px=(m[0]*x+m[4]*y+m[8]*z+m[12])*sx
   let py=(m[1]*x+m[5]*y+m[9]*z+m[13])*sy
   let pz=-(m[2]*x+m[6]*y+m[10]*z+m[14])
   f[k]=px;f[k+1]=py;f[k+2]=pz
   f[k+3]=(px< -pz?1:0)|(px>pz?2:0)|(py< -pz?4:0)|(py>pz?8:0)|(pz<.04?16:0)
  }
  let len=J?J.length:size,unlit=mat.isMeshBasicMaterial,ts=this.sun||2.25,red=mat.color.r,green=mat.color.g,blue=mat.color.b
  const smooth=this.shaded=!!mat.userData.cast
  if(smooth){
    if(this.lights.length<P.length)this.lights=new Float32Array(P.length)
    const v=this.eyeDir.setFromMatrixPosition(o.matrixWorld).sub(cam.position).normalize().negate()
    const half=this.halfDir.copy(v).add(this.main).normalize()
    for(let k=0;k<P.length;k+=3)surfaceLight(this.lights,k,n,N,C,U,1,v,half,ts*.423,red,green,blue)
  }
  let rev=o.matrixWorld.determinant()<0?-1:1
  const areaCut=smooth?.001:o.userData.scenery&&this.w*this.h<=260000?1.34:.38
  for(let i=0;i<len;i+=3){
    const a=J?J[i]:i,b=J?J[i+1]:i+1,c=J?J[i+2]:i+2,ia=a*4,ib=b*4,ic=c*4
    if(f[ia+3]&f[ib+3]&f[ic+3])continue
    const z0=f[ia+2],z1=f[ib+2],z2=f[ic+2]
    const X=this.clip[0],Y=this.clip[1],Z=this.clip[2]
    X.x=f[ia];X.y=f[ia+1];X.z=z0;Y.x=f[ib];Y.y=f[ib+1];Y.z=z1;Z.x=f[ic];Z.y=f[ic+1];Z.z=z2
    const facing=(X.x*(Y.y*z2-Z.y*z1)+Y.x*(Z.y*z0-X.y*z2)+Z.x*(X.y*z1-Y.y*z0))*rev
    if((mat.side===0&&facing<=0)||(mat.side===1&&facing>=0))continue
    if(z0>.04&&z1>.04&&z2>.04&&Math.abs(facing)*w*h<z0*z1*z2*areaCut)continue
    let k=a*3,r=red,gn=green,bl=blue
    if(smooth){
      tint(X,this.lights,a*3);tint(Y,this.lights,b*3);tint(Z,this.lights,c*3)
    }else if(C){r*=C[k];gn*=C[k+1];bl*=C[k+2]}
    if(!smooth&&!unlit&&N){
     let x=N[k],y=N[k+1],z=N[k+2]
     let nx=x*n[0]+y*n[3]+z*n[6],ny=x*n[1]+y*n[4]+z*n[7],nz=x*n[2]+y*n[5]+z*n[8]
     let norm=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
     nx*=norm;ny*=norm;nz*=norm
     const l=Math.max(0,nx*.57+ny*.74-nz*.36)*ts*.39,bounce=Math.max(0,-nx*.67+ny*.09+nz*.75)*.22
     let amt=(ny*.19+.34)
     r*=amt*.90+l+bounce*.61;gn*=amt+l*.91+bounce*.87;bl*=amt*1.16+l*.74+bounce
    }
    let fog=mat.fog?Math.min(.96,1-Math.exp(-this.thick*(z0+z1+z2)**2)):0
    if(tex){
      X.u=U[2*a]*tex.u;X.v=U[2*a+1]*tex.v
      Y.u=U[2*b]*tex.u;Y.v=U[2*b+1]*tex.v
      Z.u=U[2*c]*tex.u;Z.v=U[2*c+1]*tex.v
    }
    this.R=rgb(r)*(1-fog);this.G=rgb(gn)*(1-fog);this.B=rgb(bl)*(1-fog);this.fog=fog
    if(Math.min(z0,z1,z2)>=.04)this.tri(X,Y,Z,tex,mat.opacity)
    else{
      let A=X,B=Y,C=Z
      if((B.z<.04)===(C.z<.04)){}
      else if((A.z<.04)===(C.z<.04)){A=Y;B=Z;C=X}
      else {A=Z;B=X;C=Y}
      let d=lerp(this.clip[3],A,B),e=lerp(this.clip[4],A,C)
      if(A.z<.04){this.tri(B,C,d,tex,mat.opacity);this.tri(d,C,e,tex,mat.opacity)}
      else this.tri(A,d,e,tex,mat.opacity)
    }
  }
 }
 tri(a,b,c,map,alpha){
  const w=this.w,h=this.h,D=this.z,buf=this.buf32
  const za=1/a.z,zb=1/b.z,zc=1/c.z
  const ax=(a.x*za+1)*w*.5,ay=(1-a.y*za)*h*.5,bx=(b.x*zb+1)*w*.5,by=(1-b.y*zb)*h*.5,cx=(c.x*zc+1)*w*.5,cy=(1-c.y*zc)*h*.5
  let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
  let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
  if(x0>x1||y0>y1)return
  const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(area)<.05)return
  const inv=1/area,adx=(by-cy)*inv,ady=(cx-bx)*inv,bdx=(cy-ay)*inv,bdy=(ax-cx)*inv
  const rr=this.R,gg=this.G,bb=this.B,fr=this.haze[0]*this.fog,fg=this.haze[1]*this.fog,fb=this.haze[2]*this.fog
  const textured=!!map,opaque=alpha>=1,tw=map?map.w:0,th=map?map.h:0,repeat=map&&map.x===1000&&map.y===1000
  const clamped=map&&map.x===1001&&map.y===1001
  const shaded=this.shaded,level=1-this.fog
  const au=a.u,av=a.v,bu=b.u,bv0=b.v,cu=c.u,cv=c.v
  const solid=0xff000000|((bb+fb)<<16)|((gg+fg)<<8)|(rr+fr)
  // Scan-line edge intersection avoids iterating huge off-screen bounding boxes.
  for(let y=y0;y<=y1;y++){
   let left=x1+1,right=x0-1
   if((ay<=y&&by>=y)||(by<=y&&ay>=y)){
    let x=ax+(y-ay)*(bx-ax)/(by-ay||1);left=Math.min(left,x);right=Math.max(right,x)
   }
   if((by<=y&&cy>=y)||(cy<=y&&by>=y)){
    let x=bx+(y-by)*(cx-bx)/(cy-by||1);left=Math.min(left,x);right=Math.max(right,x)
   }
   if((cy<=y&&ay>=y)||(ay<=y&&cy>=y)){
    let x=cx+(y-cy)*(ax-cx)/(ay-cy||1);left=Math.min(left,x);right=Math.max(right,x)
   }
   let x=Math.max(x0,Math.ceil(left-.00005)),end=Math.min(x1,Math.floor(right+.00005))
   let sa=(x-cx)*adx+(y-cy)*ady,sb=(x-cx)*bdx+(y-cy)*bdy
   for(let k=y*w+x;x<=end;x++,k++,sa+=adx,sb+=bdx){
    let wa=sa*za,wb=sb*zb,wc=(1-sa-sb)*zc,depth=wa+wb+wc
    if(depth<=D[k])continue
    if(!textured&&opaque){D[k]=depth;buf[k]=solid;continue}
    let r=rr+fr,g=gg+fg,bv=bb+fb,opacity=alpha
    if(textured){
      const invZ=1/depth
      let u=(wa*au+wb*bu+wc*cu)*invZ,v=1-(wa*av+wb*bv0+wc*cv)*invZ
      if(repeat){u-=Math.floor(u);v-=Math.floor(v)}
      else if(clamped){u=u<0?0:u>1?1:u;v=v<0?0:v>1?1:v}
      else{u=wrap(u,map.x);v=wrap(v,map.y)}
      const px=map.data[Math.min(th-1,v*th|0)*tw+Math.min(tw-1,u*tw|0)]
      if(!opaque){
       const coverage=px>>>24
       if(!coverage)continue
       opacity*=coverage/255
      }
      if(shaded){
        const weight=level*invZ*(px&255)/255
        r=fr+(a.r*wa+b.r*wb+c.r*wc)*weight
        g=fg+(a.g*wa+b.g*wb+c.g*wc)*weight
        bv=fb+(a.b*wa+b.b*wb+c.b*wc)*weight
      }else{r=fr+rr*(px&255)/255;g=fg+gg*((px>>8)&255)/255;bv=fb+bb*((px>>16)&255)/255}
    }
    if(opacity<.993){
     let old=buf[k],j=1-opacity;r=r*opacity+(old&255)*j;g=g*opacity+((old>>8)&255)*j;bv=bv*opacity+((old>>16)&255)*j
    }else D[k]=depth
    buf[k]=0xff000000|(bv<<16)|(g<<8)|r
   }
  }
 }
}
