import { db } from '../../server/db.js';
import { requireUser } from '../../server/auth.js';
import { json, method, safeError, text } from '../../server/http.js';

export default async function handler(req, res) {
  try {
    const admin = await requireUser(req, res, true);
    if (!admin) return;
    if (req.method === 'GET') {
      const rows = await db('inquiries?select=*&order=created_at.desc');
      return json(res, 200, { inquiries: rows });
    }
    if (req.method === 'PATCH') {
      const id = text(req.query?.id || req.body?.id, 80);
      const status = req.body?.status;
      if (!id || !['new','contacted','visit_scheduled','closed'].includes(status)) return json(res, 400, { error: 'Valid inquiry id and status are required.' });
      const rows = await db(`inquiries?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      return rows.length ? json(res, 200, { inquiry: rows[0] }) : json(res, 404, { error: 'Inquiry not found.' });
    }
    return method(req, res, ['GET','PATCH']);
  } catch (error) { return safeError(res, error); }
}
