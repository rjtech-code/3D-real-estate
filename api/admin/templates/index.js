import { db } from '../../../server/db.js';
import { requireUser } from '../../../server/auth.js';
import { json, method, safeError, text } from '../../../server/http.js';

const validTypes = ['flat','villa','room'];
export default async function handler(req,res){
  try{
    const user=await requireUser(req,res,true);if(!user)return;
    if(req.method==='GET'){
      const type=text(req.query?.type,20);
      const filter=type&&validTypes.includes(type)?`&template_type=eq.${encodeURIComponent(type)}`:'';
      const rows=await db(`layout_templates?select=*&order=created_at.desc${filter}`);
      return json(res,200,{templates:rows});
    }
    if(req.method==='POST'){
      const body=req.body||{},name=text(body.name,100),type=text(body.template_type,20);
      const config=body.template_config;
      if(name.length<2||!validTypes.includes(type)||!config||typeof config!=='object'||Array.isArray(config))return json(res,400,{error:'A name, valid template type and template configuration are required.'});
      if(type==='flat'&&!Array.isArray(config.rooms))return json(res,400,{error:'A flat template must include a room layout.'});
      if(type==='room'&&(!Number.isFinite(Number(config.width))||!Number.isFinite(Number(config.depth))))return json(res,400,{error:'A room template must include width and depth.'});
      const rows=await db('layout_templates',{method:'POST',body:JSON.stringify([{name,template_type:type,template_config:config,created_by:user.id}])});
      return json(res,201,{template:rows[0]});
    }
    return method(req,res,['GET','POST']);
  }catch(error){return safeError(res,error);}
}
