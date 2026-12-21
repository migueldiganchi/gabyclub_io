const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '#';
let __off = 0;
const now = () => Date.now() + __off;

async function getJSON(url, opts = {}){
  const headers = { ...(opts.headers || {}) };
  try {
    const token = localStorage.getItem('club10_admin_token');
    if (token) {
      if (!headers['Authorization'] && !headers['authorization']) headers['Authorization'] = 'Bearer ' + token;
      if (!headers['x-admin-token']) headers['x-admin-token'] = token;
    }
  } catch(e) {}
  const r = await fetch(url, { cache: 'no-store', ...opts, headers });
  let d = {};
  try{ d = await r.json(); }catch(e){}
  if(!r.ok){ const err = new Error(d.error || 'Error'); err.status = r.status; err.data = d; throw err; }
  return d;
}
async function loadConfig(){
  const d = await getJSON('/api/config');
  __off = (d._now || Date.now()) - Date.now();
  delete d._now; delete d._offline;
  return d;
}
function isColorLight(hex){
  if(!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#','');
  if(clean.length < 6) return false;
  const r = parseInt(clean.slice(0,2), 16) || 0;
  const g = parseInt(clean.slice(2,4), 16) || 0;
  const b = parseInt(clean.slice(4,6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 165;
}

function applyTheme(c){
  if(!c || !c.style) return;
  const s = c.style;
  const r = document.documentElement.style;
  const primary = s.primary || '#171513';
  const secondary = s.secondary || '#E13D82';
  const accent = s.accent || '#8849C7';
  const bg = s.bg || '#F3EEE5';
  const bgAlt = s.bgAlt || '#EEE5D9';

  r.setProperty('--pink', primary);
  r.setProperty('--orange', secondary);
  r.setProperty('--blue', accent);
  r.setProperty('--primary', primary);
  r.setProperty('--secondary', secondary);
  r.setProperty('--accent', accent);
  r.setProperty('--btn-aura', primary);
  r.setProperty('--btn-aura-secondary', secondary);
  r.setProperty('--dark', bg);
  r.setProperty('--dark-alt', bgAlt);

  // Auto-detect light/dark mode based on bg or explicit themeMode
  const isLight = s.themeMode === 'light' ? true : (s.themeMode === 'dark' ? false : isColorLight(bg));
  document.documentElement.classList.toggle('theme-light', isLight);
  document.documentElement.classList.toggle('theme-dark', !isLight);
  r.setProperty('--text-main', isLight ? '#171513' : '#FFFFFF');
  r.setProperty('--text-muted', isLight ? 'rgba(23, 21, 19, 0.68)' : 'rgba(255, 255, 255, 0.72)');

  // Select dropdown arrow adapting dynamically to theme
  const arrowColor = isLight ? (primary || '#0F172A') : (accent || primary || '#00D9FF');
  const selectStroke = encodeURIComponent(arrowColor);
  r.setProperty('--select-arrow', `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='${selectStroke}' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`);

  // Gradient computation
  let grad = '';
  if(s.gradientType === 'custom' && s.customGradient && s.customGradient.trim()){
    grad = s.customGradient.trim();
  } else if(s.gradientType === 'linear-90'){
    grad = `linear-gradient(90deg, ${primary} 0%, ${secondary} 100%)`;
  } else if(s.gradientType === 'sunset'){
    grad = `linear-gradient(160deg, ${secondary} 0%, ${primary} 50%, ${accent} 100%)`;
  } else if(s.gradientType === 'radial'){
    grad = `radial-gradient(circle at 50% 50%, ${primary} 0%, ${secondary} 60%, ${accent} 100%)`;
  } else {
    // Default linear-135
    grad = `linear-gradient(135deg, ${primary} 0%, ${secondary} 50%, ${accent} 100%)`;
  }
  r.setProperty('--gradient-hero', grad);

  // Logo adaptation
  const logoShape = s.logoShape || 'rounded';
  const logoRadius = logoShape === 'circle' ? '50%' : (logoShape === 'square' ? '10px' : '1.25rem');
  r.setProperty('--logo-radius', logoRadius);

  if(s.logoBgType === 'dark'){
    r.setProperty('--logo-bg', bgAlt);
    r.setProperty('--logo-border', `2px solid ${primary}`);
  } else if(s.logoBgType === 'solid'){
    r.setProperty('--logo-bg', primary);
    r.setProperty('--logo-border', 'none');
  } else if(s.logoBgType === 'transparent'){
    r.setProperty('--logo-bg', 'transparent');
    r.setProperty('--logo-border', `2px solid ${primary}`);
  } else {
    // Default gradient
    r.setProperty('--logo-bg', grad);
    r.setProperty('--logo-border', 'none');
  }

  // Cache theme to localStorage for zero-latency instant styled page loads & spinners
  try {
    localStorage.setItem('club10_style_cache', JSON.stringify({
      primary, secondary, accent, bg, bgAlt,
      themeMode: s.themeMode,
      gradientType: s.gradientType,
      customGradient: s.customGradient,
      logoShape: s.logoShape,
      logoBgType: s.logoBgType
    }));
  } catch(e){}

  if(typeof updateDynamicFavicon === 'function') updateDynamicFavicon(c);
}

function generateFaviconSvg(c){
  const name = typeof brandName === 'function' ? brandName(c) : 'Gaby Audaz Club';
  const rawText = (c?.business?.faviconText || '').trim().toUpperCase();
  const initials = rawText || (typeof brandInitials === 'function' ? brandInitials(name) : 'GA');
  const p = c?.style?.primary || '#FF006E';
  const sec = c?.style?.secondary || '#FF6B35';
  const a = c?.style?.accent || '#00D9FF';
  const shape = c?.style?.logoShape || 'rounded';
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
</svg>`;
}

function updateDynamicFavicon(c){
  try {
    let brand = c?.business;
    if(!brand){
      try {
        const rawB = localStorage.getItem('club10_brand_cache');
        if(rawB) brand = JSON.parse(rawB);
      } catch(e){}
    }
    const DEFAULT_FAVICON = '/assets/logo-ga.png';
    const customUrl = (brand?.faviconUrl || '').trim();
    let href = '';
    let type = 'image/png';
    if(customUrl && /^(https?:\/\/|\/|data:)/i.test(customUrl)){
      href = customUrl;
      type = customUrl.includes('.svg') || customUrl.startsWith('data:image/svg') ? 'image/svg+xml' : (customUrl.includes('.ico') ? 'image/x-icon' : 'image/png');
    } else {
      // La identidad por defecto usa el isologo de Ga.Audaz
      href = DEFAULT_FAVICON;
    }

    let link = document.querySelector('link[rel="icon"]');
    if(!link){
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = type;
    link.href = href;

    let appleLink = document.querySelector('link[rel="apple-touch-icon"]');
    if(!appleLink){
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    appleLink.href = href;
  } catch(e){}
}

// Immediate cache rehydration so loader spinner, waiting page & favicon match custom theme from first frame
(function initCachedTheme(){
  try {
    const raw = localStorage.getItem('club10_style_cache');
    const rawBrand = localStorage.getItem('club10_brand_cache');
    const cachedStyle = raw ? JSON.parse(raw) : null;
    const cachedBrand = rawBrand ? JSON.parse(rawBrand) : null;
    if(cachedStyle) applyTheme({ style: cachedStyle, business: cachedBrand });
    if(cachedBrand || cachedStyle) updateDynamicFavicon({ style: cachedStyle, business: cachedBrand });
  } catch(e){}
})();

function getMapEmbedSrc(contact){
  if(!contact) return '';
  let url = (contact.mapUrl || '').trim();
  if(url){
    const match = url.match(/src=["'](.*?)["']/i);
    if(match && match[1]) url = match[1];
    if(url.includes('/maps/embed') || url.includes('output=embed')) return url;
    if(url.includes('google.com/maps') && url.includes('q=')){
      return url + (url.includes('?') ? '&' : '?') + 'output=embed';
    }
    if(url.startsWith('https://') || url.startsWith('http://')){
      return `https://www.google.com/maps?q=${encodeURIComponent(url)}&output=embed`;
    }
    return `https://www.google.com/maps?q=${encodeURIComponent(url)}&output=embed`;
  }
  const q = (contact.query || '').trim();
  return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed` : '';
}
const BRAND_FALLBACK = 'Gaby Audaz Club';
function brandName(c){
  const n = c && c.business ? c.business.name : '';
  return (typeof n === 'string' && n.trim()) ? n.trim() : BRAND_FALLBACK;
}
function brandInitials(name){
  const raw = String(name || BRAND_FALLBACK).trim();
  const words = raw.split(/\s+/).filter(Boolean);
  if(words.length > 1){
    const rest = words.slice(1).join('');
    if(/^\d+$/.test(rest)){
      const letter = words[0].match(/[A-Za-zÁÉÍÓÚÜÑ]/);
      return ((letter ? letter[0] : words[0][0]) + rest).toUpperCase();
    }
    return words.slice(0, 2).map(w => (w.match(/[A-Za-z0-9ÁÉÍÓÚÜÑ]/) || [''])[0]).join('').toUpperCase();
  }
  const single = words[0] || BRAND_FALLBACK;
  const num = single.match(/^([A-Za-zÁÉÍÓÚÜÑ])\D*(\d+)/);
  if(num) return (num[1] + num[2]).toUpperCase();
  const clean = single.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑ]/g, '');
  return (clean.slice(0, 2) || BRAND_FALLBACK.slice(0, 2)).toUpperCase();
}
function brandLogoSrc(c){
  const l = c && c.business && typeof c.business.logo === 'string' ? c.business.logo.trim() : '';
  return /^(https?:\/\/|\/|data:image\/)/i.test(l) ? l : '';
}
function vcardLogoHTML(c, extraClass = '', id = ''){
  const src = brandLogoSrc(c);
  const name = brandName(c);
  const idAttr = id ? ` id="${esc(id)}"` : '';
  if(src){
    return `<div${idAttr} class="vcard-logo-badge w-8 h-8 sm:w-9 sm:h-9 overflow-hidden shadow-md flex items-center justify-center shrink-0 ${extraClass}" title="${esc(name)}">
      <img src="${esc(src)}" alt="${esc(name)}" class="w-full h-full object-contain p-1"/>
    </div>`;
  }
  return `<span${idAttr} class="inline-block w-2.5 h-2.5 rounded-full animate-pulse shrink-0 ${extraClass}" style="background: var(--primary, #FF006E); box-shadow: 0 0 8px var(--primary, #FF006E);" title="${esc(name)}"></span>`;
}
function brandHTML(name){
  const w = (String(name || '').trim() || BRAND_FALLBACK).split(/\s+/);
  return esc(w[0]) + (w.length > 1 ? ` <span class="brand-word-2" style="color: var(--secondary, var(--orange, #E13D82)); background: transparent; text-shadow: none;">${esc(w.slice(1).join(' '))}</span>` : '');
}
function logoInner(c, textClass){
  const src = brandLogoSrc(c);
  const name = brandName(c);
  return src
    ? `<img src="${esc(src)}" alt="${esc(name)}" class="w-full h-full object-contain"/>`
    : `<span class="font-black text-white ${textClass}" style="text-shadow: 0 2px 8px rgba(0,0,0,0.6);">${esc(brandInitials(name))}</span>`;
}
function brandText(text, c){
  const name = brandName(c);
  return String(text ?? '').replace(/Club\s*10/gi, () => name);
}
function applyBranding(c){
  const name = brandName(c);
  document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = name; });
  document.querySelectorAll('[data-brand-upper]').forEach(el => { el.textContent = name.toUpperCase(); });
  document.querySelectorAll('[data-brand-template]').forEach(el => {
    el.textContent = String(el.getAttribute('data-brand-template') || '').replace(/\{brand\}/g, () => name);
  });
  try {
    localStorage.setItem('club10_brand_cache', JSON.stringify({
      name,
      faviconText: c?.business?.faviconText || '',
      faviconUrl: c?.business?.faviconUrl || ''
    }));
  } catch(e){}
  if(typeof updateDynamicFavicon === 'function') updateDynamicFavicon(c);
  return name;
}
const LOGO_BOX = 'site-logo-box text-white flex-shrink-0';
function normalizeWhatsAppNumber(raw) {
  if (!raw) return '';
  let clean = String(raw).replace(/[^\d+]/g, '');
  if (clean.startsWith('+')) clean = clean.slice(1);
  clean = clean.replace(/\D/g, '');
  if (!clean) return '';
  if (clean.startsWith('00')) clean = clean.slice(2);
  if (clean.startsWith('34') && clean.length === 11) return clean;
  if (clean.length === 9 && /^[6789]/.test(clean)) return '34' + clean;
  if (clean.startsWith('549') && clean.length >= 12) return clean;
  if (clean.startsWith('54') && clean.length === 12) return '549' + clean.slice(2);
  if (clean.startsWith('0')) clean = clean.slice(1);
  if (clean.length === 12 && (clean.indexOf('15') === 2 || clean.indexOf('15') === 3 || clean.indexOf('15') === 4)) {
    const p15 = clean.indexOf('15');
    clean = clean.slice(0, p15) + clean.slice(p15 + 2);
  }
  if (clean.length === 10) return '549' + clean;
  return clean;
}

function formatWhatsAppDisplay(raw) {
  const norm = normalizeWhatsAppNumber(raw);
  if (!norm) return raw || '';
  if (norm.startsWith('34') && norm.length === 11) {
    const rest = norm.slice(2);
    return `+34 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
  }
  if (norm.startsWith('549') && norm.length === 13) {
    const rest = norm.slice(3);
    if (rest.startsWith('11')) {
      return `+54 9 11 ${rest.slice(2, 6)}-${rest.slice(6)}`;
    }
    if (['385', '381', '351', '341', '261', '221'].includes(rest.slice(0, 3))) {
      return `+54 9 ${rest.slice(0, 3)} ${rest.slice(3, 6)}-${rest.slice(6)}`;
    }
    return `+54 9 ${rest.slice(0, 4)} ${rest.slice(4)}`;
  }
  return `+${norm}`;
}

function getBusinessWhatsApp(c) {
  if (!c) return '';
  const b = c.business && c.business.phone ? String(c.business.phone).trim() : '';
  const s = c.sections && c.sections.contact && c.sections.contact.number ? String(c.sections.contact.number).trim() : '';
  const num = b || s;
  return normalizeWhatsAppNumber(num);
}

function waLink(num, text){ return `https://wa.me/${normalizeWhatsAppNumber(num)}?text=${encodeURIComponent(text || '')}`; }
function fmtDate(v){ return v ? new Date(v).toLocaleString('es-AR', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : ''; }

function hideLoader(){
  const l = document.getElementById('loader');
  if(!l) return;
  setTimeout(() => { l.classList.add('hide'); setTimeout(() => l.remove(), 700); }, Math.max(0, 700 - performance.now()));
}

/* ---------- Scroll shadows: Header fixed top + Manager fixed footer bottom ---------- */
function initScrollShadows(){
  let ticking = false;
  function onScroll(){
    if(!ticking){
      requestAnimationFrame(() => {
        const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
        const winH = window.innerHeight || document.documentElement.clientHeight;
        const docH = Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.offsetHeight
        );

        // Header: at top (scrollY <= 8) -> no shadow. Scrolled down -> subtle fixed shadow
        const isScrolled = scrollY > 8;
        document.querySelectorAll('.site-header').forEach(h => h.classList.toggle('is-scrolled', isScrolled));

        // Manager fixed footer (#edit-bar): at bottom -> no shadow (rests flush). Away from bottom -> upward elevation
        const atBottom = (winH + scrollY) >= (docH - 24);
        const eb = document.getElementById('edit-bar');
        if(eb) eb.classList.toggle('at-bottom', atBottom);

        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
}

/* ---------- Interactive 3D Card Parallax & Glare ---------- */
function initCard3DTilt(){
  document.querySelectorAll('.virtual-card').forEach(card => {
    if (card._tiltInitialized) return;
    card._tiltInitialized = true;
    
    const wrap = card.closest('.card-3d-wrap') || card;

    function handleMove(e){
      card.classList.remove('is-resetting');
      const rect = card.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      
      const px = Math.max(0, Math.min(1, x / rect.width));
      const py = Math.max(0, Math.min(1, y / rect.height));
      
      // Subtle natural 3D tilt
      const rx = ((py - 0.5) * -18).toFixed(2);
      const ry = ((px - 0.5) * 18).toFixed(2);
      
      card.style.setProperty('--card-rx', `${rx}deg`);
      card.style.setProperty('--card-ry', `${ry}deg`);
      card.style.setProperty('--card-gx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--card-gy', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--card-bx', `${((1 - px) * 100).toFixed(1)}%`);
      card.style.setProperty('--card-by', `${((1 - py) * 100).toFixed(1)}%`);
      card.style.setProperty('--card-glare-opacity', '0.65');
    }

    function handleReset(){
      card.classList.add('is-resetting');
      card.style.setProperty('--card-rx', '0deg');
      card.style.setProperty('--card-ry', '0deg');
      card.style.setProperty('--card-gx', '50%');
      card.style.setProperty('--card-gy', '40%');
      card.style.setProperty('--card-glare-opacity', '0.35');
      setTimeout(() => card.classList.remove('is-resetting'), 400);
    }

    wrap.addEventListener('mousemove', handleMove);
    wrap.addEventListener('mouseleave', handleReset);
    wrap.addEventListener('touchmove', handleMove, { passive: true });
    wrap.addEventListener('touchend', handleReset);
    wrap.addEventListener('touchcancel', handleReset);
  });
}

function initAll(){
  initScrollShadows();
  initCard3DTilt();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAll);
} else {
  initAll();
}
