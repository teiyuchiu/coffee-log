// Vercel serverless function: a tiny passcode-protected key/value API in front of Supabase.
// Env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, APP_PASSCODE
const crypto = require('crypto');

const COLLECTIONS = new Set(['coffeeItems', 'coffeeLogs', 'coffeeSettings']);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BODY = 200 * 1024;

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function passOk(given) {
  const want = process.env.APP_PASSCODE;
  if (!want || !given) return false;
  return crypto.timingSafeEqual(sha(given), sha(want));
}

async function sb(path, init) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error('missing Supabase env vars');
  const r = await fetch(base.replace(/\/$/, '') + '/rest/v1/docs' + path, {
    ...init,
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'content-type': 'application/json', ...(init && init.headers) },
  });
  if (!r.ok) throw new Error('supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!process.env.APP_PASSCODE) return res.status(500).json({ error: 'APP_PASSCODE is not set' });
    if (!passOk(req.headers['x-passcode'])) {
      await new Promise((r) => setTimeout(r, 500));
      return res.status(401).json({ error: 'unauthorized' });
    }
    const collection = String((req.query && req.query.collection) || '');
    if (!COLLECTIONS.has(collection)) return res.status(400).json({ error: 'bad collection' });

    if (req.method === 'GET') {
      const r = await sb('?select=id,data&collection=eq.' + encodeURIComponent(collection) + '&limit=5000');
      return res.status(200).json(await r.json());
    }

    const id = String((req.query && req.query.id) || '');
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' });

    if (req.method === 'PUT') {
      const data = req.body && typeof req.body === 'object' ? req.body : null;
      if (!data || Array.isArray(data) || JSON.stringify(data).length > MAX_BODY) return res.status(400).json({ error: 'bad body' });
      await sb('?on_conflict=collection,id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ collection, id, data, updated_at: new Date().toISOString() }]),
      });
      return res.status(204).end();
    }

    if (req.method === 'DELETE') {
      await sb('?collection=eq.' + encodeURIComponent(collection) + '&id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      return res.status(204).end();
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
};
