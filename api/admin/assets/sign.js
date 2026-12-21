import { randomUUID } from 'node:crypto';
import { requireUser } from '../../../server/auth.js';
import { json, method, safeError, text } from '../../../server/http.js';

export default async function handler(req, res) {
  if (!method(req, res, ['POST'])) return;
  try {
    const user = await requireUser(req, res, true);
    if (!user) return;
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
  } catch (error) { return safeError(res, error); }
}
