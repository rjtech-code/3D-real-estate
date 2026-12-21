import { db } from '../server/db.js';
import { requireUser } from '../server/auth.js';
import { json, method, safeError, text } from '../server/http.js';

export default async function handler(req, res) {
  try {
    const user = await requireUser(req, res, false);
    if (!user) return;
    if (req.method === 'GET') {
      const rows = await db(`favorites?select=property_id,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`);
      return json(res, 200, { favorites: rows });
    }
    if (req.method === 'POST') {
      const propertyId = text(req.body?.property_id, 80);
      if (!propertyId) return json(res, 400, { error: 'Property id is required.' });
      const property = await db(`properties?select=id&id=eq.${encodeURIComponent(propertyId)}&status=eq.published&limit=1`);
      if (!property.length) return json(res, 404, { error: 'Published property not found.' });
      const rows = await db('favorites', { method: 'POST', body: JSON.stringify([{ user_id: user.id, property_id: propertyId }]) });
      return json(res, 201, { favorite: rows[0] });
    }
    if (req.method === 'DELETE') {
      const propertyId = text(req.query?.property_id, 80);
      if (!propertyId) return json(res, 400, { error: 'Property id is required.' });
      await db(`favorites?user_id=eq.${encodeURIComponent(user.id)}&property_id=eq.${encodeURIComponent(propertyId)}`, { method: 'DELETE' });
      return json(res, 200, { success: true });
    }
    return method(req, res, ['GET','POST','DELETE']);
  } catch (error) { return safeError(res, error); }
}
