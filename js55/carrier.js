// The carrier KAZAKIRI for the sky over a battle: the lighter shape of exterior.js.
import {metal,flat,mesh,group} from './parts.js'
import {exterior} from './exterior.js'
export async function carrier(scene){
 const list=await exterior('kaza2'),root=group(scene),plate=metal(0xffffff,{vertexColors:true,pbr:{nrm:'steel',space:'object',scale:.085,metal:.16,rough:1.05,bump:.8,own:false,defines:{}}}),mats={hull:plate,visor:plate,lampx:flat(0xffffff,{vertexColors:true,glow:5}),jet:flat(0xffffff,{vertexColors:true,glow:6})}
 for(const q of list){const o=mesh(root,q.geometry,mats[q.kind],0,0,0);o.frustumCulled=false;o.userData.shadow=q.kind==='hull'}
 return {root,place(q,t){root.position.set(q.x,q.y+Math.sin(t*.5)*.8,q.z);root.rotation.set(.004*Math.sin(t*.37),q.yaw||0,.008*Math.sin(t*.29))}}
}
