import { db } from '../../../server/db.js';
import { requireUser } from '../../../server/auth.js';
import { json, method, safeError, text } from '../../../server/http.js';

export default async function handler(req,res){
  try{
    const user=await requireUser(req,res,true);if(!user)return;
    if(req.method==='GET'){
      const rows=await db('asset_library?select=*&order=created_at.desc');
      return json(res,200,{assets:rows});
    }
    if(req.method==='POST'){
      const name=text(req.body?.name,120),category=text(req.body?.category,60)||'Imported model',modelUrl=text(req.body?.model_url,1200);
      const base=process.env.SUPABASE_URL?.replace(/\/$/,'');
      const prefix=`${base}/storage/v1/object/public/property-assets/`;
      if(name.length<2||!base||!modelUrl.startsWith(prefix))return json(res,400,{error:'A name and a model URL from the property-assets bucket are required.'});
      const width=Math.max(.2,Math.min(20,Number(req.body?.width)||1.5)),depth=Math.max(.2,Math.min(20,Number(req.body?.depth)||1.5));
      const color=/^#[0-9a-f]{6}$/i.test(req.body?.color||'')?req.body.color:'#a58b70';
      const rows=await db('asset_library',{method:'POST',body:JSON.stringify([{name,category,model_url:modelUrl,width,depth,color,created_by:user.id}])});
      return json(res,201,{asset:rows[0]});
    }
    return method(req,res,['GET','POST']);
  }catch(error){return safeError(res,error);}
}
