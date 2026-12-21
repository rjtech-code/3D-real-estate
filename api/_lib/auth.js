import { createHmac, timingSafeEqual, scryptSync, randomBytes } from 'node:crypto';
import { db } from './db.js';

const COOKIE = 'vg_session';
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    const error = new Error('SESSION_SECRET must be configured with at least 32 characters.');
    error.status = 503;
    throw error;
  }
  return process.env.SESSION_SECRET;
}
function sign(value) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}
function cookieOptions(value, maxAge = MAX_AGE) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}
export function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
}
export function setSession(res, user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, email: user.email, role: user.role, exp: Date.now() + MAX_AGE * 1000 })).toString('base64url');
  res.setHeader('Set-Cookie', cookieOptions(`${payload}.${sign(payload)}`));
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', cookieOptions('', 0));
}
export function session(req) {
  const raw = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return user.exp > Date.now() ? user : null;
  } catch { return null; }
}
export function requireUser(req, res, admin = false) {
  const user = session(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return null;
  }
  if (admin && user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return null;
  }
  return user;
}
export async function findUser(email) {
  const rows = await db(`users?select=id,email,role,password_hash,password_salt&email=eq.${encodeURIComponent(email)}&limit=1`);
  return rows?.[0] || null;
}
