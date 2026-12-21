import { db } from '../../server/db.js';
import { requireUser } from '../../server/auth.js';
import { json, method, safeError, text } from '../../server/http.js';

export default async function handler(req,res){
  try{
    const user=await requireUser(req,res,true);if(!user)return;
    if(req.method==='GET'){
      const rows=await db('scene_templates?select=*&order=created_at.desc');
      return json(res,200,{templates:rows});
    }
    if(req.method==='POST'){
      const name=text(req.body?.name,120),type=req.body?.template_type,data=req.body?.data;
      if(name.length<2||!['flat','room'].includes(type)||!data||typeof data!=='object'||Array.isArray(data))return json(res,400,{error:'Template name, type and scene data are required.'});
      if(type==='flat'&&!Array.isArray(data.rooms))return json(res,400,{error:'A flat template must include its room layout.'});
      if(type==='room'&&(!Number.isFinite(Number(data.width))||!Number.isFinite(Number(data.depth))))return json(res,400,{error:'A room template must include width and depth.'});
      const rows=await db('scene_templates',{method:'POST',body:JSON.stringify([{name,template_type:type,data,created_by:user.id}])});
      return json(res,201,{template:rows[0]});
    }
    return method(req,res,['GET','POST']);
  }catch(error){return safeError(res,error);}
}
