import { json, method } from '../_lib/http.js';
import { session } from '../_lib/auth.js';

export default function handler(req, res) {
  if (!method(req, res, ['GET'])) return;
  const user = session(req);
  return json(res, 200, { user: user ? { id: user.id, email: user.email, role: user.role } : null });
}
