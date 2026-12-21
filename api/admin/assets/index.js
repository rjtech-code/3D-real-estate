import { randomUUID } from 'node:crypto';
import { db } from '../../../server/db.js';
import { requireUser } from '../../../server/auth.js';
import { json, method, safeError, text } from '../../../server/http.js';

const supportedKinds = new Set(['custom','sofa','sofa-l','bed','table','dining','desk','counter','console','wardrobe','fridge','vanity','toilet','shower','plant','lamp','rug']);
export default async function handler(req, res) {
  try {
    const user = await requireUser(req, res, true);
    if (!user) return;
    if (req.method === 'GET') {
      const rows = await db('asset_library?select=*&order=created_at.desc');
      return json(res, 200, { assets: rows });
    }
    if (req.method === 'POST' && req.body?.action === 'sign') {
      const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!base || !key) return json(res, 503, { error: 'Storage is not configured. Set the Supabase server environment variables.' });
      const fileName = text(req.body?.fileName, 120).replace(/[^a-zA-Z0-9._-]/g, '-');
      const contentType = text(req.body?.contentType, 80);
      if (!fileName.toLowerCase().endsWith('.glb') || contentType !== 'model/gltf-binary') return json(res, 400, { error: 'Only binary GLB models are supported.' });
      const path = `models/${user.id}/${randomUUID()}-${fileName}`;
      const response = await fetch(`${base}/storage/v1/object/upload/sign/property-assets/${path.split('/').map(encodeURIComponent).join('/')}`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresIn: 120 }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return json(res, response.status, { error: data.message || 'Could not create secure upload URL.' });
      const signedPath = data.url || data.signedURL || data.signedUrl;
      if (!signedPath) return json(res, 502, { error: 'Storage did not return a signed upload URL.' });
      const signedUrl = signedPath.startsWith('http') ? signedPath : `${base}/storage/v1${signedPath.startsWith('/') ? signedPath : '/' + signedPath}`;
      const url = new URL(signedUrl);
      if (data.token && !url.searchParams.has('token')) url.searchParams.set('token', data.token);
      if (!url.searchParams.has('token')) return json(res, 502, { error: 'Storage did not return an upload token.' });
      const publicUrl = `${base}/storage/v1/object/public/property-assets/${path.split('/').map(encodeURIComponent).join('/')}`;
      return json(res, 200, { signedUrl: url.toString(), publicUrl, path });
    }
    if (req.method === 'POST') {
      const name = text(req.body?.name, 120);
      const category = text(req.body?.category, 60) || 'Custom';
      const modelUrl = text(req.body?.model_url, 1200);
      const kind = text(req.body?.kind, 40) || 'custom';
      const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
      const prefix = base ? `${base}/storage/v1/object/public/property-assets/` : '';
      if (name.length < 2 || (modelUrl && (!base || !modelUrl.startsWith(prefix)))) {
        return json(res, 400, { error: 'Enter a name and, when using a 3D model, a URL from the property-assets bucket.' });
      }
      if (!supportedKinds.has(kind)) return json(res, 400, { error: 'Unsupported goods type.' });
      const width = Math.max(.2, Math.min(20, Number(req.body?.width) || 1));
      const depth = Math.max(.2, Math.min(20, Number(req.body?.depth) || 1));
      const color = /^#[0-9a-f]{6}$/i.test(req.body?.color || '') ? req.body.color : '#a58b70';
      const rows = await db('asset_library', {
        method: 'POST',
        body: JSON.stringify([{ name, category, model_url: modelUrl || null, kind, width, depth, color, created_by: user.id }])
      });
      return json(res, 201, { asset: rows[0] });
    }
    return method(req, res, ['GET', 'POST']);
  } catch (error) { return safeError(res, error); }
}
