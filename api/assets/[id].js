import { ObjectId } from 'mongodb';
import { getModelBucket } from '../../server/db.js';
import { json } from '../../server/http.js';
export default async function handler(req,res) {
  if(req.method!=='GET'){res.setHeader('Allow','GET');return json(res,405,{error:'Method not allowed'});}
  const id=req.query?.id;
  if(!ObjectId.isValid(id))return json(res,404,{error:'Model not found.'});
  const bucket=await getModelBucket(),files=await bucket.find({_id:new ObjectId(id)}).limit(1).toArray();
  if(!files.length)return json(res,404,{error:'Model not found.'});
  res.setHeader('Content-Type','model/gltf-binary');res.setHeader('Content-Length',files[0].length);res.setHeader('Cache-Control','public, max-age=31536000, immutable');
  await new Promise((resolve,reject)=>{const stream=bucket.openDownloadStream(new ObjectId(id));stream.pipe(res);stream.on('end',resolve);stream.on('error',reject);});
}
