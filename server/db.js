const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
export async function db(path, options = {}) {
  if (!base || !key) { const e = new Error('Backend is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'); e.status = 503; throw e; }
  const response = await fetch(`${base}/rest/v1/${path}`, { method: options.method || 'GET', body: options.body, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: options.prefer || 'return=representation', ...options.headers } });
  const body = await response.text(); let data = null; try { data = body ? JSON.parse(body) : null; } catch { data = body; }
  if (!response.ok) { const e = new Error(data?.message || data?.details || 'Database request failed'); e.status = response.status; throw e; }
  return data;
}
