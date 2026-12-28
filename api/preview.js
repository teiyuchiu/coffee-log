// Vercel serverless function: best-effort link preview for Google Maps links (title / image / description).
// Needs the same passcode as the rest of the app. Only Google Maps hosts are fetched (no open proxy).
const crypto = require('crypto');
const clean = (v) => String(v || '').trim().replace(/^["']+|["']+$/g, '').trim();
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function passOk(given) {
  const want = clean(process.env.APP_PASSCODE);
  if (!want || !given) return false;
  return crypto.timingSafeEqual(sha(String(given).trim()), sha(want));
}
const HOST_OK = /^(www\.|maps\.)?google\.[a-z.]{2,6}$|^(maps\.app\.)?goo\.gl$|^g\.co$/i;
function allowed(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && HOST_OK.test(x.hostname); } catch (e) { return false; }
}
const dec = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
function meta(html, prop) {
  const re1 = new RegExp('<meta[^>]+(?:property|name)=["\']' + prop + '["\'][^>]*content=["\']([^"\']*)["\']', 'i');
  const re2 = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + prop + '["\']', 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? dec(m[1]) : '';
}
async function grab(url) {
  let cur = url;
  for (let i = 0; i < 6; i++) {
    if (!allowed(cur)) return null;
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 6000);
    let r;
    try {
      r = await fetch(cur, { redirect: 'manual', signal: ac.signal, headers: { 'user-agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'accept-language': 'zh-TW,zh;q=0.9,en;q=0.8', accept: 'text/html' } });
    } finally { clearTimeout(t); }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location'), cur).href; continue; }
    if (!r.ok) return null;
    return { html: (await r.text()).slice(0, 400000), url: cur };
  }
  return null;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!clean(process.env.APP_PASSCODE)) return res.status(500).json({ error: 'APP_PASSCODE is not set' });
    if (!passOk(req.headers['x-passcode'])) { await new Promise((r) => setTimeout(r, 500)); return res.status(401).json({ error: 'unauthorized' }); }
    const url = String((req.query && req.query.url) || '').slice(0, 1000);
    if (!allowed(url)) return res.status(400).json({ error: 'only Google Maps links are supported' });
    const got = await grab(url);
    if (!got) return res.status(200).json({ title: '', image: '', description: '' });
    let image = meta(got.html, 'og:image');
    if (!/^https:\/\//i.test(image)) image = '';
    return res.status(200).json({ title: meta(got.html, 'og:title'), image, description: meta(got.html, 'og:description') });
  } catch (e) {
    return res.status(200).json({ title: '', image: '', description: '', note: 'preview unavailable' });
  }
};
