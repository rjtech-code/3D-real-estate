import { db } from '../../server/db.js';
import { requireUser, currentUser } from '../../server/auth.js';
import { json, method, safeError, text } from '../../server/http.js';

export default async function handler(req, res) {
  try {
    const id = text(req.query?.id, 80);
    if (!id) return json(res, 400, { error: 'Property id is required.' });
    if (req.method === 'GET') {
      const user = await currentUser(req);
      const admin = user?.role === 'admin';
      const rows = await db(`properties?select=*&id=eq.${encodeURIComponent(id)}${admin ? '' : '&status=eq.published'}&limit=1`);
      return rows.length ? json(res, 200, { property: rows[0] }) : json(res, 404, { error: 'Property not found.' });
    }
    const user = await requireUser(req, res, true);
    if (!user) return;
    if (req.method === 'PATCH') {
      const allowed = ['name','slug','category','city','summary','status','featured','price_from','specs','scene_config','media'];
      const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
      if ('name' in patch) { patch.name = text(patch.name, 120); if (patch.name.length < 3) return json(res, 400, { error: 'Property name must be at least 3 characters.' }); }
      if ('summary' in patch) patch.summary = text(patch.summary, 500);
      if ('status' in patch && !['draft','published','archived'].includes(patch.status)) return json(res, 400, { error: 'Invalid property status.' });
      if ('slug' in patch) { patch.slug = text(patch.slug, 140).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'); if (patch.slug.length < 3) return json(res, 400, { error: 'A valid property slug is required.' }); }
      if ('price_from' in patch && patch.price_from !== null && (!Number.isFinite(Number(patch.price_from)) || Number(patch.price_from) < 0)) return json(res, 400, { error: 'Starting price must be a non-negative number.' });
      if (patch.status === 'published' || ('scene_config' in patch && patch.scene_config?.editorStatus === 'ready' && !patch.status)) {
        const scene = patch.scene_config;
        if (!scene || scene.editorStatus !== 'ready' || !scene.building || !Array.isArray(scene.floors) || !scene.floors.some(f => Array.isArray(f.units) && f.units.length > 0 && f.units.some(u => Array.isArray(u.rooms) && u.rooms.length > 0))) return json(res, 400, { error: 'Add at least one flat or villa with rooms in the 3D editor before publishing.' });
      }
      patch.updated_at = new Date().toISOString();
      if (!Object.keys(patch).length) return json(res, 400, { error: 'No valid property fields supplied.' });
      const rows = await db(`properties?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) });
      return rows.length ? json(res, 200, { property: rows[0] }) : json(res, 404, { error: 'Property not found.' });
    }
    return method(req, res, ['GET','PATCH']);
  } catch (error) { return safeError(res, error); }
}
