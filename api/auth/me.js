import { json, method } from '../../server/http.js';
import { currentUser } from '../../server/auth.js';

export default async function handler(req, res) {
  if (!method(req, res, ['GET'])) return;
  const user = await currentUser(req);
  return json(res, 200, { user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null });
}
