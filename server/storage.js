import { createHmac, timingSafeEqual } from 'node:crypto';
export function makeUploadToken(userId,fileName,modelId) {
  if(!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length<32){const e=new Error('SESSION_SECRET must contain at least 32 characters.');e.status=503;throw e;}
  const payload=Buffer.from(JSON.stringify({userId,fileName,modelId,exp:Date.now()+2*60*1000})).toString('base64url');
  const signature=createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest('base64url');
  return payload+'.'+signature;
}
export function verifyUploadToken(token) {
  const [payload,signature]=String(token||'').split('.');
  if(!payload||!signature||!process.env.SESSION_SECRET)return null;
  const expected=Buffer.from(createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest('base64url')),actual=Buffer.from(signature);
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
  try { const data=JSON.parse(Buffer.from(payload,'base64url').toString()); return data.exp>Date.now()?data:null; } catch { return null; }
}
