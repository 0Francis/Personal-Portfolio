import { getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';

export const config = {
  path: '/api/traffic',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

const dayKey = date => date.toISOString().slice(0, 10);
const isAdmin = async () => {
  const user = await getUser();
  const allowed = (Netlify.env.get('PORTFOLIO_ADMIN_EMAIL') || '').trim().toLowerCase();
  return Boolean(user?.email && allowed && user.email.toLowerCase() === allowed);
};

export default async request => {
  const store = getStore('portfolio-traffic');
  if (request.method === 'POST') {
    let input;
    try { input = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
    if (!['pageview', 'outbound'].includes(input.type)) return Response.json({ error: 'Invalid event type' }, { status: 400 });
    const target = String(input.target || '').replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 80);
    await store.setJSON(`${dayKey(new Date())}/${crypto.randomUUID()}`, { type: input.type, target });
    return Response.json({ ok: true }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  if (!await isAdmin()) return Response.json({ error: 'Admin access required' }, { status: 403 });
  const since = new Date(); since.setUTCDate(since.getUTCDate() - 29);
  const results = { total: 0, pageviews: 0, outbound: 0, daily: {}, topPages: {} };
  const listing = await store.list({ prefix: '' });
  for (const blob of listing.blobs) {
    const [date] = blob.key.split('/');
    if (date < dayKey(since)) continue;
    const eventData = await store.get(blob.key, { type: 'json' });
    if (!eventData) continue;
    results.total += 1;
    results[eventData.type === 'pageview' ? 'pageviews' : 'outbound'] += 1;
    results.daily[date] = (results.daily[date] || 0) + 1;
    if (eventData.type === 'pageview') results.topPages[eventData.target] = (results.topPages[eventData.target] || 0) + 1;
  }
  return Response.json(results, { headers: { 'Cache-Control': 'no-store' } });
};
