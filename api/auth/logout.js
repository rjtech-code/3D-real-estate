import { clearSession } from '../../server/auth.js';
import { json, method } from '../../server/http.js';

export default function handler(req, res) {
  if (!method(req, res, ['POST'])) return;
  clearSession(res);
  return json(res, 200, { success: true });
}
