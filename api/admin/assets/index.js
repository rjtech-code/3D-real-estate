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
