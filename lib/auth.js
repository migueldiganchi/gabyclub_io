const crypto = require('crypto');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(pw, stored) {
  try {
    const [alg, s, h] = String(stored || '').split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(h, 'hex');
    const got = crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), expected.length);
    return crypto.timingSafeEqual(got, expected);
  } catch { return false; }
}

const EPHEMERAL_SECRET = global._club10SessionSecret || (global._club10SessionSecret = crypto.randomBytes(32).toString('hex'));

function secret() {
  const s = (process.env.SESSION_SECRET || '').trim();
  return s || EPHEMERAL_SECRET;
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  try {
    const [body, sig] = String(token || '').split('.');
    if (!body || !sig) return null;
    const exp = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
    const a = Buffer.from(sig), b = Buffer.from(exp);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

function getCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

const COOKIE = 'club10_session';
const MAX_AGE = 12 * 60 * 60; // 12 horas

function isAdmin(req) {
  // 1. Check Authorization Bearer header (works reliably inside iframes and across domains)
  const authHeader = req.headers?.authorization || '';
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const data = verify(authHeader.slice(7).trim());
    if (data && data.role === 'admin') return true;
  }
  // 2. Check x-admin-token header
  const xToken = req.headers?.['x-admin-token'] || req.headers?.['x-token'];
  if (typeof xToken === 'string' && xToken.trim()) {
    const data = verify(xToken.trim());
    if (data && data.role === 'admin') return true;
  }
  // 3. Check cookies (club10_session, session, token)
  const token = getCookie(req, COOKIE) || getCookie(req, 'session') || getCookie(req, 'token');
  if (token) {
    const data = verify(token);
    if (data && data.role === 'admin') return true;
  }
  // 4. Server-to-server secret token check (timing-safe)
  const rawAdminSecret = req.headers?.['x-admin-secret'];
  const expectedToken = (process.env.ADMIN_TOKEN || '').trim();
  if (typeof rawAdminSecret === 'string' && expectedToken) {
    const a = Buffer.from(rawAdminSecret.trim());
    const b = Buffer.from(expectedToken);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return false;
}

function sessionCookie(token, maxAge = MAX_AGE) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function deviceId(req, res) {
  let d = getCookie(req, 'club10_dev');
  if (!/^[a-f0-9]{32}$/.test(d || '')) {
    d = crypto.randomBytes(16).toString('hex');
    const secure = process.env.VERCEL ? '; Secure' : '';
    res.setHeader('Set-Cookie', `club10_dev=${d}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`);
  }
  return d;
}

module.exports = { deviceId, hashPassword, verifyPassword, sign, isAdmin, sessionCookie, MAX_AGE };
