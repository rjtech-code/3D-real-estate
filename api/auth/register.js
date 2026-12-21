import { db } from '../../server/db.js';
import { json, method, safeError, text } from '../../server/http.js';
import { passwordHash, setSession } from '../../server/auth.js';

export default async function handler(req, res) {
  if (!method(req, res, ['POST'])) return;
  try {
    const name = text(req.body?.name, 80);
    const email = text(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return json(res, 400, { error: 'Enter a valid name, email and password (at least 10 characters).' });
    }
    const credentials = passwordHash(password);
    const rows = await db('users', { method: 'POST', body: JSON.stringify([{ name, email, role: 'buyer', password_hash: credentials.hash, password_salt: credentials.salt }]) });
    const user = rows[0];
    setSession(res, user);
    return json(res, 201, { user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    if (error.status === 409) error.message = 'An account with this email already exists.';
    return safeError(res, error);
  }
}
