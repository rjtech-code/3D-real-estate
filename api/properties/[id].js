import { db } from '../_lib/db.js';
import { requireUser } from '../_lib/auth.js';
import { json, method, safeError, text } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    const id = text(req.query?.id, 80);
    if (!id) return json(res, 400, { error: 'Property id is required.' });
    if (req.method === 'GET') {
      const user = (req.headers.cookie || '').includes('vg_session=') ? requireUser(req, res, false) : null;
      const admin = user?.role === 'admin';
      const rows = await db(`properties?select=*&id=eq.${encodeURIComponent(id)}${admin ? '' : '&status=eq.published'}&limit=1`);
      return rows.length ? json(res, 200, { property: rows[0] }) : json(res, 404, { error: 'Property not found.' });
    }
    const user = requireUser(req, res, true);
    if (!user) return;
    if (req.method === 'PATCH') {
      const allowed = ['name','slug','category','city','summary','status','featured','price_from','specs','scene_config','media'];
      const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
      if ('name' in patch) patch.name = text(patch.name, 120);
      if ('summary' in patch) patch.summary = text(patch.summary, 500);
      if ('status' in patch && !['draft','published','archived'].includes(patch.status)) return json(res, 400, { error: 'Invalid property status.' });
      const rows = await db(`properties?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) });
      return rows.length ? json(res, 200, { property: rows[0] }) : json(res, 404, { error: 'Property not found.' });
    }
    if (req.method === 'DELETE') {
      await db(`properties?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      return json(res, 200, { success: true });
    }
    return method(req, res, ['GET','PATCH','DELETE']);
  } catch (error) { return safeError(res, error); }
}
