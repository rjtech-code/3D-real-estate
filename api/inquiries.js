import { db } from '../server/db.js';
import { json, method, safeError, text } from '../server/http.js';
import { currentUser, requireUser } from '../server/auth.js';

export default async function handler(req, res) {
  if (!method(req, res, ['GET', 'POST'])) return;
  try {
    if (req.method === 'GET') {
      const user = await requireUser(req, res, false);
      if (!user) return;
      const rows = await db(`inquiries?select=id,property_id,request_type,status,created_at,message,properties(name,slug)&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`);
      return json(res, 200, { inquiries: rows });
    }
    const body = req.body || {};
    const name = text(body.name, 80), email = text(body.email, 254).toLowerCase();
    const phone = text(body.phone, 24), propertyId = text(body.property_id, 80);
    const message = text(body.message, 1500);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 8 || !propertyId) {
      return json(res, 400, { error: 'Name, valid email, phone and property are required.' });
    }
    const property = await db(`properties?select=id&id=eq.${encodeURIComponent(propertyId)}&status=eq.published&limit=1`);
    if (!property.length) return json(res, 404, { error: 'This property is not available for inquiries.' });
    const user = await currentUser(req);
    const rows = await db('inquiries', { method: 'POST', body: JSON.stringify([{
      user_id: user?.id || null, property_id: propertyId, name, email, phone, message,
      request_type: ['site_visit','callback','purchase'].includes(body.request_type) ? body.request_type : 'callback',
      status: 'new',
    }]) });
    return json(res, 201, { inquiry: { id: rows[0].id, status: rows[0].status }, message: 'Your inquiry has been received.' });
  } catch (error) { return safeError(res, error); }
}
