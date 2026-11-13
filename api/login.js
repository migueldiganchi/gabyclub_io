const { json, body, ip } = require('../lib/http');
const { verifyPassword, sign, sessionCookie, MAX_AGE } = require('../lib/auth');

const tries = global._loginTries || (global._loginTries = new Map());
const MAX_TRIES = 8, LOCK_MS = 10 * 60 * 1000;
const wait = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  const who = ip(req);
  const t = tries.get(who) || { n: 0, until: 0 };
  if (t.until > Date.now()) return json(res, 429, { error: 'Demasiados intentos erróneos. Probá en unos minutos.' });

  const pw = String(body(req).password || '').trim().slice(0, 200);
  const plain = (process.env.ADMIN_PASSWORD || '').trim();
  const ok = (process.env.ADMIN_PASSWORD_HASH && verifyPassword(pw, process.env.ADMIN_PASSWORD_HASH.trim())) ||
             (plain && pw === plain);

  if (ok) {
    tries.delete(who);
    const token = sign({ role: 'admin', exp: Date.now() + MAX_AGE * 1000 });
    res.setHeader('Set-Cookie', sessionCookie(token));
    return json(res, 200, { ok: true, token });
  }
  t.n += 1;
  if (t.n >= MAX_TRIES) { t.n = 0; t.until = Date.now() + LOCK_MS; }
  tries.set(who, t);
  await wait(300);
  return json(res, 401, { error: 'Contraseña incorrecta.' });
};
