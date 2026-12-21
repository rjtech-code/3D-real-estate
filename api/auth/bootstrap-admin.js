import { db } from '../../server/db.js';
import { json, method, safeError, text } from '../../server/http.js';
import { passwordHash, setSession } from '../../server/auth.js';

export default async function handler(req, res) {
  if (!method(req, res, ['POST'])) return;
  try {
    const token = req.headers['x-admin-bootstrap-token'];
    if (!process.env.ADMIN_BOOTSTRAP_TOKEN || token !== process.env.ADMIN_BOOTSTRAP_TOKEN) return json(res, 403, { error: 'Bootstrap access denied.' });
    const email = text(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 14) return json(res, 400, { error: 'Use a valid email and an admin password of at least 14 characters.' });
    const credentials = passwordHash(password);
    const existing = await db(`users?select=id&email=eq.${encodeURIComponent(email)}&limit=1`);
    const payload = { name: 'Platform Administrator', email, role: 'admin', password_hash: credentials.hash, password_salt: credentials.salt };
    const rows = existing.length
      ? await db(`users?id=eq.${existing[0].id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await db('users', { method: 'POST', body: JSON.stringify([payload]) });
    setSession(res, rows[0]);
    return json(res, 200, { user: { id: rows[0].id, email: rows[0].email, role: rows[0].role } });
  } catch (error) { return safeError(res, error); }
}
