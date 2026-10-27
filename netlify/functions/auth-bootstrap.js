import { createHash, timingSafeEqual } from 'node:crypto';
import { admin, login, verifyRequestOrigin } from '@netlify/identity';
import { getStore } from '@netlify/blobs';

export const config = {
  path: '/api/auth/bootstrap',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

const isValidSecret = (provided, expected) => {
  if (typeof provided !== 'string' || !expected) return false;
  const providedHash = createHash('sha256').update(provided).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(providedHash, expectedHash);
};

export default async request => {
  const store = getStore('portfolio-auth');
  const email = (Netlify.env.get('PORTFOLIO_ADMIN_EMAIL') || '').trim().toLowerCase();
  const secret = Netlify.env.get('PORTFOLIO_ADMIN_BOOTSTRAP_SECRET') || '';

  if (request.method === 'GET') {
    const complete = await store.get('owner-bootstrap-complete');
    const configured = Boolean(email && secret.length >= 32);
    return Response.json({
      available: configured && !complete,
      reason: complete ? 'complete' : configured ? 'ready' : 'configuration'
    }, { headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });

  try {
    verifyRequestOrigin(request);
    if (!email || secret.length < 32 || await store.get('owner-bootstrap-complete')) {
      return Response.json({ error: 'Owner setup is unavailable.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }

    const input = await request.json();
    if (!isValidSecret(input?.secret, secret)) return Response.json({ error: 'Setup key is incorrect.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
    if (typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 1024) {
      return Response.json({ error: 'Choose a password between 12 and 1024 characters.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }

    let user;
    for (let page = 1; page <= 20; page += 1) {
      const users = await admin.listUsers({ page, perPage: 100 });
      user = users.find(candidate => candidate.email?.toLowerCase() === email);
      if (user || users.length < 100) break;
    }

    if (user) await admin.updateUser(user.id, { password: input.password, confirm: true });
    else await admin.createUser({ email, password: input.password });

    await login(email, input.password);
    await store.set('owner-bootstrap-complete', 'true');
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const status = error.status === 403 || error.statusCode === 403 ? 403 : 400;
    return Response.json({ error: status === 403 ? 'Setup request rejected.' : 'Owner setup failed. Check Identity is enabled and try again.' }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
};
