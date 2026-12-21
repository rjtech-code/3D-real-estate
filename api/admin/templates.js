import { db } from '../../server/db.js';
import { requireUser } from '../../server/auth.js';
import { json, method, safeError, text } from '../../server/http.js';

export default async function handler(req,res){
  try{
    const user=await requireUser(req,res,true);if(!user)return;
    if(req.method==='GET'){
      const rows=await db('layout_templates?select=*&order=created_at.desc');
      return json(res,200,{templates:rows});
    }
    if(req.method==='POST'){
      const name=text(req.body?.name,120),type=req.body?.template_type,config=req.body?.template_config;
      if(name.length<2||!['flat','villa','room'].includes(type)||!config||typeof config!=='object'||Array.isArray(config))return json(res,400,{error:'Template name, type and configuration are required.'});
      if((type==='flat'||type==='villa')&&!Array.isArray(config.rooms))return json(res,400,{error:'A flat or villa template must include its room layout.'});
      if(type==='room'&&(!Number.isFinite(Number(config.width))||!Number.isFinite(Number(config.depth))))return json(res,400,{error:'A room template must include width and depth.'});
      const rows=await db('layout_templates',{method:'POST',body:JSON.stringify([{name,template_type:type,template_config:config,created_by:user.id}])});
      return json(res,201,{template:rows[0]});
    }
    return method(req,res,['GET','POST']);
  }catch(error){return safeError(res,error);}
}
