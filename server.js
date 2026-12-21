import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { URL } from 'node:url';
import { json, safeError } from './server/http.js';
import { getMongo } from './server/db.js';
import authRegister from './api/auth/register.js';
import authLogin from './api/auth/login.js';
import authLogout from './api/auth/logout.js';
import authMe from './api/auth/me.js';
import bootstrapAdmin from './api/auth/bootstrap-admin.js';
import properties from './api/properties/index.js';
import propertyById from './api/properties/[id].js';
import favorites from './api/favorites.js';
import inquiries from './api/inquiries.js';
import adminAssets from './api/admin/assets/index.js';
import adminAssetUpload from './api/admin/assets/upload.js';
import assetById from './api/assets/[id].js';
import adminInquiries from './api/admin/inquiries.js';
import adminTemplates from './api/admin/templates/index.js';
const root=path.dirname(fileURLToPath(import.meta.url));
const routes=[
  [/^\/api\/auth\/register\/?$/,authRegister],[/^\/api\/auth\/login\/?$/,authLogin],[/^\/api\/auth\/logout\/?$/,authLogout],[/^\/api\/auth\/me\/?$/,authMe],[/^\/api\/auth\/bootstrap-admin\/?$/,bootstrapAdmin],
  [/^\/api\/properties\/?$/,properties],[/^\/api\/properties\/([^/]+)\/?$/,propertyById,'id'],
  [/^\/api\/favorites\/?$/,favorites],[/^\/api\/inquiries\/?$/,inquiries],
  [/^\/api\/admin\/assets\/?$/,adminAssets],[/^\/api\/admin\/assets\/upload\/?$/,adminAssetUpload],
  [/^\/api\/assets\/files\/([^/]+)\/?$/,assetById,'id'],
  [/^\/api\/admin\/inquiries\/?$/,adminInquiries],[/^\/api\/admin\/templates\/?$/,adminTemplates]
];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/healthz')return json(res,200,{ok:true});
    const route=routes.map(([pattern,handler,param])=>{const match=url.pathname.match(pattern);return match?{handler,param,match}:null;}).find(Boolean);
    if(route){
      req.query=Object.fromEntries(url.searchParams.entries());
      if(route.param)req.query[route.param]=decodeURIComponent(route.match[1]);
      if(req.method==='PUT'&&url.pathname==='/api/admin/assets/upload')return await route.handler(req,res);
      if(req.method!=='GET'&&req.method!=='HEAD'){
        let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2*1024*1024){res.writeHead(413);return res.end('Request body too large');}}
        req.body=raw?JSON.parse(raw):{};
      } else req.body={};
      return await route.handler(req,res);
    }
    if(url.pathname.startsWith('/api/'))return json(res,404,{error:'API route not found.'});
    const requested=decodeURIComponent(url.pathname);
    const candidate=path.resolve(root,'dist',requested.replace(/^\/+/,'')); 
    const dist=path.resolve(root,'dist');
    let target=candidate.startsWith(dist+path.sep)||candidate===dist?candidate:path.join(dist,'index.html');
    if(!fs.existsSync(target)||fs.statSync(target).isDirectory())target=path.join(dist,'index.html');
    res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');
    fs.createReadStream(target).pipe(res);
  } catch(error){if(!res.headersSent)safeError(res,error);else res.destroy(error);}
});
const port=Number(process.env.PORT)||10000;
server.listen(port,'0.0.0.0',()=>console.log('VultusGo Residences listening on '+port));
