// Vercel serverless function: passcode-protected API in front of Supabase tables.
// The web page sends/receives camelCase JSON; this file maps it to the real columns.
// Env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, APP_PASSCODE
const crypto = require('crypto');

// [jsonKey, column, kind]
const CAFE = [
  ['id', 'id', 'text'], ['name', 'name', 'text'], ['visited', 'visited', 'bool'], ['mapUrl', 'map_url', 'text'], ['mapImg', 'map_img', 'text'], ['mapInfo', 'map_info', 'text'], ['note', 'note', 'text'], ['createdAt', 'created_ms', 'int'], ['city', 'city', 'text'],
];
const COFFEE = [
  ['id', 'id', 'text'], ['name', 'name', 'text'], ['type', 'type', 'text'],
  ['nameEn', 'name_en', 'text'], ['icon', 'icon', 'text'],
  ['buyForm', 'buy_form', 'text'], ['buyDate', 'buy_date', 'date'], ['roastDate', 'roast_date', 'date'],
  ['restDays', 'rest_days', 'num'], ['price', 'price', 'num'], ['weight', 'weight', 'num'],
  ['process', 'process', 'text'], ['roast', 'roast', 'text'], ['maker', 'maker', 'text'], ['estate', 'estate', 'text'],
  ['flavor', 'flavor', 'text'], ['note', 'note', 'text'], ['variety', 'variety', 'text'],
  ['origin', 'origin', 'text'], ['altitude', 'altitude', 'text'], ['drinkWay', 'drink_way', 'text'],
  ['shop', 'shop', 'text'], ['refs', 'refs', 'text'], ['finishedDate', 'finished_date', 'date'], ['createdAt', 'created_ms', 'int'],
  ['cafeId', 'cafe_id', 'text'], ['photo', 'photo', 'text'],
];
const BREW = [
  ['id', 'id', 'text'], ['itemId', 'coffee_id', 'text'], ['date', 'date', 'date'],
  ['slot', 'slot', 'text'], ['serve', 'serve', 'text'], ['useBrew', 'use_brew', 'bool'],
  ['dripper', 'dripper', 'text'], ['kettle', 'kettle', 'text'], ['grinder', 'grinder', 'text'],
  ['coffeeG', 'coffee_g', 'num'], ['waterG', 'water_g', 'num'], ['iceG', 'ice_g', 'num'],
  ['ratio', 'ratio', 'text'], ['grind', 'grind', 'text'], ['temp', 'temp', 'text'],
  ['method', 'method', 'text'], ['sensory', 'sensory', 'text'], ['sensoryFrom', 'sensory_from', 'text'], ['refs', 'refs', 'text'],
  ['drinkWay', 'drink_way', 'text'], ['buyForm', 'buy_form', 'text'], ['rating', 'rating', 'int'], ['sour', 'sour', 'int'], ['sweet', 'sweet', 'int'], ['bitter', 'bitter', 'int'], ['ord', 'ord', 'int'],
];
const TABLES = {
  coffeeItems: { table: 'coffees', map: COFFEE, key: 'id' },
  coffeeLogs: { table: 'brews', map: BREW, key: 'id' },
  coffeeCafes: { table: 'cafes', map: CAFE, key: 'id' },
  coffeeSettings: { table: 'settings', map: null, key: 'key' },
};
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_BODY = 200 * 1024;

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function passOk(given) {
  const want = clean(process.env.APP_PASSCODE);
  if (!want || !given) return false;
  return crypto.timingSafeEqual(sha(String(given).trim()), sha(want));
}

const SCORE_COLS = new Set(['rating', 'sour', 'sweet', 'bitter']);
function toRow(obj, map) {
  const row = {};
  for (const [k, col, kind] of map) {
    let v = obj[k];
    if (v === undefined || v === null || v === '') { row[col] = kind === 'bool' ? true : null; continue; }
    if (kind === 'num') { v = Number(v); row[col] = Number.isFinite(v) ? v : null; }
    else if (kind === 'int') { v = Math.trunc(Number(v)); row[col] = Number.isFinite(v) ? (SCORE_COLS.has(col) ? Math.min(5, Math.max(col === 'rating' ? 1 : 0, v)) : v) : null; }
    else if (kind === 'date') row[col] = DATE_RE.test(String(v)) ? String(v) : null;
    else if (kind === 'bool') row[col] = v === true || v === 'true';
    else row[col] = String(v);
  }
  return row;
}
function fromRow(row, map) {
  const o = {};
  for (const [k, col, kind] of map) {
    const v = row[col];
    o[k] = v === null || v === undefined ? (kind === 'bool' ? true : '') : (kind === 'num' || kind === 'int') ? Number(v) : v;
  }
  return o;
}

// Tolerate pasted values with quotes, spaces, or extra paths such as /rest/v1.
const clean = (v) => String(v || '').trim().replace(/^["']+|["']+$/g, '').trim();

async function sb(table, path, init) {
  const baseRaw = clean(process.env.SUPABASE_URL);
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!baseRaw || !key) throw new Error('missing Supabase env vars');
  const base = new URL(/^https?:\/\//.test(baseRaw) ? baseRaw : 'https://' + baseRaw).origin;
  const r = await fetch(base + '/rest/v1/' + table + path, {
    ...init,
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'content-type': 'application/json', ...(init && init.headers) },
  });
  if (!r.ok) {
    const t = (await r.text()).slice(0, 300);
    const e = new Error('supabase ' + r.status + ' ' + t);
    e.status = r.status;
    throw e;
  }
  return r;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!clean(process.env.APP_PASSCODE)) return res.status(500).json({ error: 'APP_PASSCODE is not set' });
    if (!passOk(req.headers['x-passcode'])) {
      await new Promise((r) => setTimeout(r, 500));
      return res.status(401).json({ error: 'unauthorized' });
    }
    const cfg = TABLES[String((req.query && req.query.collection) || '')];
    if (!cfg) return res.status(400).json({ error: 'bad collection' });

    if (req.method === 'GET') {
      const r = await sb(cfg.table, '?select=*&limit=5000');
      const rows = await r.json();
      return res.status(200).json(rows.map((row) => cfg.map
        ? { id: row[cfg.key], data: fromRow(row, cfg.map) }
        : { id: row.key, data: row.data }));
    }

    const id = String((req.query && req.query.id) || '');
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' });

    if (req.method === 'PUT') {
      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
      if (!body || JSON.stringify(body).length > MAX_BODY) return res.status(400).json({ error: 'bad body' });
      let row;
      if (cfg.map) {
        row = toRow({ ...body, id }, cfg.map);
        if (cfg.table === 'coffees' && !row.name) return res.status(400).json({ error: 'name required' });
        if (cfg.table === 'coffees' && !['bean', 'can', 'drip', 'other'].includes(row.type)) row.type = 'other';
        if (cfg.table === 'brews' && (!row.date || !row.coffee_id)) return res.status(400).json({ error: 'date and coffee required' });
      } else {
        row = { key: id, data: body };
      }
      row.updated_at = new Date().toISOString();
      await sb(cfg.table, '?on_conflict=' + cfg.key, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([row]),
      });
      return res.status(204).end();
    }

    if (req.method === 'DELETE') {
      await sb(cfg.table, '?' + cfg.key + '=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      return res.status(204).end();
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
};
