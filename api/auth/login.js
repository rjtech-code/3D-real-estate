import { scryptSync, timingSafeEqual } from 'node:crypto';
import { json, method, safeError, text } from '../../server/http.js';
import { findUser, setSession } from '../../server/auth.js';

export default async function handler(req, res) {
  if (!method(req, res, ['POST'])) return;
  try {
    const email = text(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = await findUser(email);
    if (!user || !password || !user.password_salt || !user.password_hash) return json(res, 401, { error: 'Email or password is incorrect.' });
    const actual = scryptSync(password, user.password_salt, 64);
    const expected = Buffer.from(user.password_hash, 'hex');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json(res, 401, { error: 'Email or password is incorrect.' });
    setSession(res, user);
    return json(res, 200, { user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { return safeError(res, error); }
}
