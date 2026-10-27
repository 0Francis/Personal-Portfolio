import { getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';
import defaults from './content-default.json' with { type: 'json' };

const isAdmin = async () => {
  const user = await getUser();
  const allowed = (Netlify.env.get('PORTFOLIO_ADMIN_EMAIL') || '').trim().toLowerCase();
  return Boolean(user?.email && allowed && user.email.toLowerCase() === allowed);
};

export default async request => {
  const store = getStore('portfolio-content');
  if (request.method === 'GET') {
    const adminView = new URL(request.url).searchParams.get('admin') === '1';
    const authorized = adminView && await isAdmin();
    if (adminView && !authorized) return Response.json({ error: 'Admin access required' }, { status: 403 });
    const data = await store.get('content', { type: 'json' }) || structuredClone(defaults);
    if (!authorized) data.posts = data.posts.filter(post => post.published);
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'PUT') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  if (!await isAdmin()) return Response.json({ error: 'Admin access required' }, { status: 403 });
  let data;
  try { data = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (!data || !Array.isArray(data.projects) || !Array.isArray(data.experience) || !Array.isArray(data.posts)) return Response.json({ error: 'Invalid content structure' }, { status: 400 });
  if (JSON.stringify(data).length > 750000) return Response.json({ error: 'Content exceeds the size limit' }, { status: 413 });
  await store.setJSON('content', data);
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
};
