// 上傳咖啡照片（已在瀏覽器去背、縮小）到 Supabase Storage 的公開 bucket「coffee-photos」。
// 需要 x-passcode；檔名是隨機的，網址不好猜。
const crypto = require('crypto');

const clean = (v) => String(v || '').trim().replace(/^["']+|["']+$/g, '').trim();
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function passOk(given) {
  const want = clean(process.env.APP_PASSCODE);
  if (!want || !given) return false;
  return crypto.timingSafeEqual(sha(String(given).trim()), sha(want));
}
const BUCKET = 'coffee-photos';
const NAME_RE = /^[A-Za-z0-9_-]{1,64}\.(png|webp|jpg)$/;
const MAX = 1.5 * 1024 * 1024;

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > MAX) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!clean(process.env.APP_PASSCODE)) return res.status(500).json({ error: 'APP_PASSCODE is not set' });
    if (!passOk(req.headers['x-passcode'])) {
      await new Promise((r) => setTimeout(r, 500));
      return res.status(401).json({ error: 'unauthorized' });
    }
    const baseRaw = clean(process.env.SUPABASE_URL), key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
    if (!baseRaw || !key) return res.status(500).json({ error: 'missing Supabase env vars' });
    const base = new URL(/^https?:\/\//.test(baseRaw) ? baseRaw : 'https://' + baseRaw).origin;
    const auth = { apikey: key, Authorization: 'Bearer ' + key };

    if (req.method === 'POST') {
      const type = String(req.headers['content-type'] || '').split(';')[0];
      const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'image/jpeg' ? 'jpg' : '';
      if (!ext) return res.status(400).json({ error: 'png, webp or jpeg only' });
      const buf = await readBody(req);
      if (!buf.length) return res.status(400).json({ error: 'empty' });
      const name = crypto.randomBytes(12).toString('hex') + '.' + ext;
      const r = await fetch(base + '/storage/v1/object/' + BUCKET + '/' + name, {
        method: 'POST', headers: { ...auth, 'content-type': type, 'cache-control': 'max-age=31536000' }, body: buf,
      });
      if (!r.ok) return res.status(502).json({ error: 'storage ' + r.status + ' ' + (await r.text()).slice(0, 200) });
      return res.status(200).json({ url: base + '/storage/v1/object/public/' + BUCKET + '/' + name });
    }

    if (req.method === 'DELETE') {
      const name = String((req.query && req.query.name) || '');
      if (!NAME_RE.test(name)) return res.status(400).json({ error: 'bad name' });
      await fetch(base + '/storage/v1/object/' + BUCKET + '/' + name, { method: 'DELETE', headers: auth });
      return res.status(204).end();
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(e.status || 500).json({ error: String((e && e.message) || e).slice(0, 200) });
  }
};
module.exports.config = { api: { bodyParser: false } };
