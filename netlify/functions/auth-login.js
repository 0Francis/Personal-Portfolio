import { login, verifyRequestOrigin } from '@netlify/identity';

export const config = {
  path: '/api/auth/login',
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

export default async request => {
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    verifyRequestOrigin(request);
    const { email, password } = await request.json();
    if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length < 1 || password.length > 1024) {
      return Response.json({ error: 'Invalid email or password.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }
    await login(email.trim().toLowerCase(), password);
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const status = error.status === 403 || error.statusCode === 403 ? 403 : 401;
    return Response.json({ error: status === 403 ? 'Sign-in request rejected.' : 'Unable to sign in with those credentials.' }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
};
