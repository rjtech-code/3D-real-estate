import { ObjectId } from 'mongodb';
import { getModelBucket } from '../../../server/db.js';
import { verifyUploadToken } from '../../../server/storage.js';
import { json } from '../../../server/http.js';
export default async function handler(req,res) {
  if(req.method!=='PUT'){res.setHeader('Allow','PUT');return json(res,405,{error:'Method not allowed'});}
  const token=req.query?.token,claims=verifyUploadToken(token);
  if(!claims||!ObjectId.isValid(claims.modelId))return json(res,401,{error:'Upload link is invalid or expired. Request a new one.'});
  const contentType=req.headers['content-type']||'';
  if(contentType!=='model/gltf-binary')return json(res,415,{error:'Upload must use model/gltf-binary content type.'});
  const bucket=await getModelBucket();
  const upload=bucket.openUploadStreamWithId(new ObjectId(claims.modelId),claims.fileName,{contentType:'model/gltf-binary',metadata:{ownerId:claims.userId}});
  await new Promise((resolve,reject)=>{req.pipe(upload);upload.on('finish',resolve);upload.on('error',reject);req.on('error',reject);});
  return json(res,201,{success:true});
}
