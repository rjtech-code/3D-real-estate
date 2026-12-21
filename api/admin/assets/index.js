import { randomUUID } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { db, getMongo } from '../../../server/db.js';
import { requireUser } from '../../../server/auth.js';
import { makeUploadToken } from '../../../server/storage.js';
import { json, method, safeError, text } from '../../../server/http.js';
const supportedKinds=new Set(['custom','sofa','sofa-l','bed','table','dining','desk','counter','console','wardrobe','fridge','vanity','toilet','shower','plant','lamp','rug']);
export default async function handler(req,res) {
  try {
    const user=await requireUser(req,res,true); if(!user)return;
    if(req.method==='GET') return json(res,200,{assets:await db('asset_library?select=*&order=created_at.desc')});
    if(req.method==='POST' && req.body?.action==='sign') {
      const fileName=text(req.body.fileName,120).replace(/[^a-zA-Z0-9._-]/g,'-');
      if(!fileName.toLowerCase().endsWith('.glb')||text(req.body.contentType,80)!=='model/gltf-binary') return json(res,400,{error:'Only binary GLB models are supported.'});
      const modelId=new ObjectId();
      const token=makeUploadToken(user.id,fileName,String(modelId));
      return json(res,200,{signedUrl:'/api/admin/assets/upload?token='+encodeURIComponent(token),publicUrl:'/api/assets/files/'+modelId,path:'models/'+user.id+'/'+randomUUID()+'-'+fileName});
    }
    if(req.method==='POST') {
      const name=text(req.body?.name,120),category=text(req.body?.category,60)||'Custom',modelUrl=text(req.body?.model_url,1200),kind=text(req.body?.kind,40)||'custom';
      if(name.length<2) return json(res,400,{error:'Enter an asset name.'});
      if(modelUrl && !modelUrl.startsWith('/api/assets/files/')) return json(res,400,{error:'Model URL must reference a model uploaded to this service.'});
      if(!supportedKinds.has(kind)) return json(res,400,{error:'Unsupported goods type.'});
      const rows=await db('asset_library',{method:'POST',body:JSON.stringify([{name,category,model_url:modelUrl||null,kind,width:Math.max(.2,Math.min(20,Number(req.body?.width)||1)),depth:Math.max(.2,Math.min(20,Number(req.body?.depth)||1)),color:/^#[0-9a-f]{6}$/i.test(req.body?.color||'')?req.body.color:'#a58b70',created_by:user.id}])});
      return json(res,201,{asset:rows[0]});
    }
    return method(req,res,['GET','POST']);
  } catch(error){return safeError(res,error);}
}
