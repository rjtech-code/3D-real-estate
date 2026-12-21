import { json, method } from '../../server/http.js';
import { session } from '../../server/auth.js';

export default function handler(req, res) {
  if (!method(req, res, ['GET'])) return;
  const user = session(req);
  return json(res, 200, { user: user ? { id: user.id, email: user.email, role: user.role } : null });
}
