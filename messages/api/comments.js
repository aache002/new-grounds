import { put, list } from '@vercel/blob';

const IDS = new Set(['blessing-is-a-force','evening-of-answers','new-grounds','right-side-of-prophecy-1','right-side-of-prophecy-2','programming-for-inheritance','re-digging-the-wells','sing-o-barren']);
const clean = (s, n) => String(s || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const m = String((req.query && req.query.m) || '');
    if (req.method === 'GET') {
      if (!IDS.has(m)) return res.status(400).json({ error: 'Unknown message' });
      const { blobs } = await list({ prefix: `comments/${m}/`, limit: 1000 });
      blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
      const items = await Promise.all(blobs.slice(0, 300).map(async b => {
        try { const r = await fetch(b.url); return await r.json(); } catch { return null; }
      }));
      return res.status(200).json({ count: blobs.length, comments: items.filter(Boolean) });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      if (body.website) return res.status(200).json({ ok: true });
      const id = String(body.m || '');
      if (!IDS.has(id)) return res.status(400).json({ error: 'Unknown message' });
      const name = clean(body.name, 60), text = clean(body.text, 1000);
      if (!name || text.length < 2) return res.status(400).json({ error: 'Please add your name and a comment.' });
      const c = { name, text, at: new Date().toISOString() };
      await put(`comments/${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`, JSON.stringify(c), { access: 'public', contentType: 'application/json', addRandomSuffix: false });
      return res.status(201).json({ ok: true, comment: c });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
