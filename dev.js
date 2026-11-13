// Servidor local simple (imita a Vercel). Uso: npm run dev
const http = require('http'), fs = require('fs'), path = require('path');

// Safely load and sync .env if present (without overwriting real environment secrets)
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const rawEnv = fs.readFileSync(envPath, 'utf8');
    for (const line of rawEnv.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        if (process.env[key] === undefined || process.env[key] === '') {
          process.env[key] = val;
        }
      }
    }
  }
} catch (e) {
  // Ignore missing or malformed env file
}

const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname.startsWith('/api/')) {
    let f = path.join(__dirname, 'api', u.pathname.slice(5).replace(/[^a-z0-9]/gi, '') + '.js');
    if (!fs.existsSync(f)) {
      // try to match nested paths
      const parts = u.pathname.slice(5).split('/').filter(Boolean);
      if (parts.length > 0) {
        const nested = path.join(__dirname, 'api', ...parts) + '.js';
        if (fs.existsSync(nested)) f = nested;
        else {
          // try index
          const nestedIdx = path.join(__dirname, 'api', ...parts, 'index.js');
          if (fs.existsSync(nestedIdx)) f = nestedIdx;
        }
      }
    }
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('{}'); }
    let raw = ''; for await (const c of req) raw += c;
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    try { return await require(f)(req, res); }
    catch (e) { console.error(e); res.statusCode = 500; return res.end('{"error":"Error"}'); }
  }
  const cleanPath = u.pathname.length > 1 && u.pathname.endsWith('/') ? u.pathname.slice(0, -1) : u.pathname;
  const ROUTES = {
    '/': '/index.html',
    '/ruleta': '/ruleta.html',
    '/io': '/io.html',
    '/compras': '/compras.html',
    '/registro': '/compras.html',
    '/tarjeta': '/compras.html'
  };
  if (cleanPath === '/favicon.svg') {
    try {
      const { getConfig } = require('./lib/db');
      const { buildFaviconSvg } = require('./lib/favicon');
      const cfg = await getConfig();
      const svg = buildFaviconSvg(cfg);
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'no-cache');
      return res.end(svg);
    } catch (e) {
      // Fallback to static file if error occurs
    }
  }
  const file = path.join(PUB, path.normalize(ROUTES[cleanPath] || u.pathname));
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end('No encontrado'); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => console.log(`Gaby Club en http://${HOST}:${PORT}`));
