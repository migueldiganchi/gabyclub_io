// Generador dinámico de Favicon SVG según la marca y estilo configurados
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function brandInitials(name){
  const raw = String(name || 'Gaby Audaz Club').trim();
  const words = raw.split(/\s+/).filter(Boolean);
  if(words.length > 1){
    const rest = words.slice(1).join('');
    if(/^\d+$/.test(rest)){
      const letter = words[0].match(/[A-Za-zÁÉÍÓÚÜÑ]/);
      return ((letter ? letter[0] : words[0][0]) + rest).toUpperCase();
    }
    return words.slice(0, 2).map(w => (w.match(/[A-Za-z0-9ÁÉÍÓÚÜÑ]/) || [''])[0]).join('').toUpperCase();
  }
  const single = words[0] || 'Gaby Audaz Club';
  const num = single.match(/^([A-Za-zÁÉÍÓÚÜÑ])\D*(\d+)/);
  if(num) return (num[1] + num[2]).toUpperCase();
  const clean = single.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑ]/g, '');
  return (clean.slice(0, 2) || 'GA').toUpperCase();
}

function buildFaviconSvg(config){
  const b = config?.business || {};
  const s = config?.style || {};
  const name = (b.name || 'Gaby Audaz Club').trim();
  const rawText = (b.faviconText || '').trim().toUpperCase();
  const initials = rawText || brandInitials(name);
  const p = s.primary || '#FF006E';
  const sec = s.secondary || '#FF6B35';
  const a = s.accent || '#00D9FF';
  const shape = s.logoShape || 'rounded';
  const rx = shape === 'circle' ? '32' : (shape === 'square' ? '4' : '16');

  const len = initials.length;
  const fontSize = len <= 1 ? 34 : (len === 2 ? 25 : (len === 3 ? 18 : 14));
  const letterSpacing = len >= 3 ? '-0.5' : (len === 2 ? '-0.5' : '0');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${esc(p)}"/>
      <stop offset="50%" stop-color="${esc(sec)}"/>
      <stop offset="100%" stop-color="${esc(a)}"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="${rx}" fill="url(#g)"/>
  <text x="32" y="34" text-anchor="middle" dominant-baseline="central"
        font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        font-weight="900" font-size="${fontSize}" fill="#ffffff" letter-spacing="${letterSpacing}">${esc(initials)}</text>
</svg>
`;
}

module.exports = { buildFaviconSvg, brandInitials };
