import { db } from '../../server/db.js';
import { requireUser, currentUser } from '../../server/auth.js';
import { json, method, safeError, text } from '../../server/http.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const user = await currentUser(req);
      const admin = user?.role === 'admin';
      const visibility = admin ? '' : '&status=eq.published';
      const rows = await db(`properties?select=*&order=featured.desc,created_at.desc${visibility}`);
      return json(res, 200, { properties: rows });
    }
    if (req.method === 'POST') {
      const user = await requireUser(req, res, true);
      if (!user) return;
      const body = req.body || {};
      const name = text(body.name, 120);
      const slug = text(body.slug, 140).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      if (name.length < 3 || slug.length < 3) return json(res, 400, { error: 'Property name and a valid slug are required.' });
      const payload = {
        name, slug, category: text(body.category, 40) || 'Apartment',
        city: text(body.city, 80), summary: text(body.summary, 500),
        status: ['draft', 'published', 'archived'].includes(body.status) ? body.status : 'draft',
        featured: body.featured === true,
        price_from: body.price_from !== null && body.price_from !== '' && Number.isFinite(Number(body.price_from)) ? Number(body.price_from) : null,
        specs: body.specs && typeof body.specs === 'object' ? body.specs : {},
        scene_config: body.scene_config && typeof body.scene_config === 'object' ? body.scene_config : {},
        media: Array.isArray(body.media) ? body.media : [],
        created_by: user.id,
      };
      const rows = await db('properties', { method: 'POST', body: JSON.stringify([payload]) });
      return json(res, 201, { property: rows[0] });
    }
    return method(req, res, ['GET', 'POST']);
  } catch (error) { return safeError(res, error); }
}
