import { MongoClient, ObjectId, GridFSBucket } from 'mongodb';
let clientPromise;
export async function getMongo() {
  if (!process.env.MONGODB_URI) { const e=new Error('MONGODB_URI is not configured.'); e.status=503; throw e; }
  if (!clientPromise) { const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}); clientPromise=client.connect().catch(err=>{clientPromise=null;throw err;}); }
  const client=await clientPromise;
  const dbName=process.env.MONGODB_DB || 'vultusgo_residences';
  const database=client.db(dbName);
  await Promise.all([
    database.collection('users').createIndex({email:1},{unique:true}),
    database.collection('properties').createIndex({slug:1},{unique:true}),
    database.collection('favorites').createIndex({user_id:1,property_id:1},{unique:true}),
    database.collection('properties').createIndex({status:1,featured:-1,created_at:-1}),
    database.collection('inquiries').createIndex({created_at:-1}),
    database.collection('asset_library').createIndex({created_at:-1}),
    database.collection('layout_templates').createIndex({template_type:1,created_at:-1})
  ]);
  return {database, bucket:new GridFSBucket(database,{bucketName:'property_models'}), client};
}
const collections=new Set(['users','properties','inquiries','favorites','asset_library','layout_templates']);
function parseFilter(params) {
  const filter={};
  for(const [key,value] of params.entries()) {
    if(['select','order','limit','offset'].includes(key)) continue;
    const [op,...rest]=value.split('.');
    const raw=rest.join('.');
    if(op!=='eq') continue;
    if(key==='id' && ObjectId.isValid(raw)) filter._id=new ObjectId(raw);
    else filter[key]=raw==='null'?null:raw==='true'?true:raw==='false'?false:raw;
  }
  return filter;
}
function projection(select) {
  if(!select || select==='*') return null;
  const fields=select.split(',').filter(x=>!x.includes('(')).map(x=>x.trim()).filter(Boolean);
  return fields.length?Object.fromEntries(fields.map(f=>[f,1])):null;
}
function clean(doc) { if(!doc)return doc; const {_id,...rest}=doc; return {id:String(_id),...rest}; }
async function hydrate(database, collection, doc, select) {
  const result=clean(doc);
  if(collection==='inquiries' && select?.includes('properties(') && result.property_id) {
    const property=await database.collection('properties').findOne({_id:ObjectId.isValid(result.property_id)?new ObjectId(result.property_id):result.property_id},{projection:{name:1,slug:1}});
    result.properties=property?{name:property.name,slug:property.slug}:null;
  }
  return result;
}
export async function db(path, options={}) {
  const {database}=await getMongo();
  const [name,query='']=path.split('?');
  if(!collections.has(name)){const e=new Error('Unknown database collection.');e.status=400;throw e;}
  const collection=database.collection(name), params=new URLSearchParams(query), method=options.method||'GET';
  try {
    if(method==='POST') {
      const payload=JSON.parse(options.body||'[]');
      const docs=(Array.isArray(payload)?payload:[payload]).map(x=>({...x,created_at:x.created_at||new Date().toISOString()}));
      const result=await collection.insertMany(docs);
      return docs.map((doc,i)=>clean({...doc,_id:result.insertedIds[i]}));
    }
    if(method==='PATCH') {
      const update=JSON.parse(options.body||'{}');
      const result=await collection.findOneAndUpdate(parseFilter(params),{$set:update},{returnDocument:'after'});
      const doc=result?.value ?? result;
      return doc?[clean(doc)]:[];
    }
    if(method==='DELETE') { await collection.deleteMany(parseFilter(params)); return []; }
    let cursor=collection.find(parseFilter(params),{projection:projection(params.get('select'))});
    const order=params.get('order');
    if(order) { const sort={}; for(const item of order.split(',')){const [field,direction]=item.split('.');sort[field]=direction==='desc'?-1:1;} cursor=cursor.sort(sort); }
    if(params.has('limit')) cursor=cursor.limit(Math.min(500,Math.max(1,Number(params.get('limit'))||100)));
    const docs=await cursor.toArray();
    return await Promise.all(docs.map(doc=>hydrate(database,name,doc,params.get('select'))));
  } catch(error) {
    if(error.code===11000){const e=new Error(name==='users'?'An account with this email already exists.':'A record with the same unique value already exists.');e.status=409;throw e;}
    throw error;
  }
}
export async function getModelBucket(){const {bucket}=await getMongo();return bucket;}
