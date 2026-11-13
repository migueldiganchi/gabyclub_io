const ID = 'club10-001';

const DEFAULTS = {
  tenantId: ID,
  business: {
    name: 'Gaby Club',
    slogan: 'Valentía para crear, pasión para inspirar',
    phone: '385-6892331',
    address: 'Ga.Audaz · Santiago del Estero',
    addressNote: 'Atención online y presencial con cita previa',
    logo: '/assets/logo-ga.png',
    cardPrefix: 'GABY',
    faviconText: '',
    faviconUrl: '/assets/logo-ga.png'
  },
  promo: {
    mode: 'manual',        // 'manual' (la activa el dueño por tiempo) | 'always' (siempre activa)
    active: false,
    durationMinutes: 5,
    activeUntil: null,
    spins: 1,              // tiros por persona
    periodHours: 24,       // en este período
    redeemDays: 14         // días para canjear el premio
  },
  // Sistema de premios por acumulación de compras
  accumulation: {
    enabled: true,
    // Premios por cantidad de compras (los que edita el panel y ve el cliente)
    simple: [
      { count: 3, reward: 'Guía express: contenido que vende', desc: 'Ideas, guiones y estructura para que tus videos conecten y conviertan desde el primer segundo.' },
      { count: 5, reward: 'Mini sesión de video para tu marca', desc: 'Grabamos una pieza corta pensada para redes, con dirección de arte y edición incluida.' },
      { count: 10, reward: 'Sesión de contenido + edición profesional', desc: 'Media jornada de producción para tu emprendimiento, con guion, rodaje y entrega final lista para publicar.' }
    ],
    // Tipo de acumulación: 'amount' (por monto) | 'points' (puntos fijos) | 'count' (por compra)
    type: 'count',
    // Cómo se calculan los puntos: porcentaje del monto o fijo
    pointsPerAmount: 1,    // 1 punto por $1 (cuando type=amount)
    pointsFixed: 1,        // puntos fijos por compra (cuando type=count o points)
    currency: 'ARS',
    // Nivel de activación
    requirePurchase: true,
    // Compra por QR - configurable
    qrPurchases: {
      enabled: true,
      // Modo: 'owner_generates' (dueño genera QR para sumar puntos) | 'customer_shows' | 'both'
      mode: 'owner_generates',
      // Requiere aprobación del dueño para sumar puntos
      requireOwnerApproval: true,
      // Expiración del QR en minutos
      expireMinutes: 10,
      // Permitir autogeneración por cliente (si está habilitado)
      allowCustomerRequest: false,
      // Usar monto para calcular puntos
      useAmount: true,
      // Monto por defecto si no se especifica
      defaultAmount: 0,
      // Solo sumar si hay monto > 0
      requireAmount: false,
      // Mostrar monto al cliente al confirmar
      showAmountToCustomer: true,
      // Prefijo para códigos QR
      codePrefix: 'QR'
    },
    // Reglas de canje
    redemption: {
      enabled: true,
      // Canje por puntos acumulados
      minPointsToRedeem: 100,
      pointsToCurrency: 1,  // 1 punto = $1 de descuento/prize
      allowPartialRedemption: true
    },
    // Niveles/tier por acumulación
    tiers: [
      { name: 'Creador', minPoints: 0, icon: '🌱', multiplier: 1.0, benefits: ['Acceso al club', 'Descuentos exclusivos'] },
      { name: 'Emprendedor', minPoints: 500, icon: '🚀', multiplier: 1.2, benefits: ['+20% beneficios', 'Plantillas y recursos', 'Contenido para redes'] },
      { name: 'Audaz', minPoints: 1000, icon: '✨', multiplier: 1.5, benefits: ['+50% beneficios', 'Mentoría grupal', 'Prioridad en sesiones'] }
    ],
    // Premios por meta de acumulación
    rewards: [
      // { id, type: 'discount'|'product'|'spin'|'coupon', threshold: 1000, name, description, value, active: true }
    ],
    // Configuración de tracking
    tracking: {
      useDeviceId: true,   // asociar por dispositivo
      usePhone: true,      // permitir asociar por WhatsApp/telefono
      requireValidation: false
    },
    // Sistema de referidos simple y minimalista
    referrals: {
      enabled: true,
      rewardType: 'purchase_bonus', // 'purchase_bonus' (+1 compra extra) | 'spin' (+1 tiro) | 'discount'
      rewardText: '+1 beneficio bonificado por cada amigo activado',
      friendBenefit: 'Tiro bonificado en la ruleta de bienvenida'
    }
  },
  segments: [
    { label: 'VIDEO PRO', sub: 'Sesión de contenido', color: '#CB8A6B', icon: '🎬', desc: 'Grabamos una pieza profesional para tu marca: guion, dirección y edición listos para publicar en redes.' },
    { label: '2x1', sub: 'Mentoría exprés', color: '#94BCE2', icon: '🚀', desc: 'Dos encuentros de 45 minutos para ordenar tu estrategia de contenido y destrabar tu próximo lanzamiento.' },
    { label: '15% OFF', sub: 'Cursos y talleres', color: '#A66C52', icon: '🎓', desc: 'Descuento exclusivo en nuestros talleres de video, storytelling y comunicación para emprendedores.' },
    { label: 'BONO', sub: 'Edición de video', color: '#D9B5A6', icon: '✂️', desc: 'Un bono para editar hasta 3 videos cortos con subtítulos, música y ritmo pensado para retener.' },
    { label: 'GUÍA', sub: 'Kit emprendedor', color: '#463D31', icon: '📘', desc: 'Plantillas, checklist y prompts para producir contenido con constancia sin depender de la inspiración.' },
    { label: '20% OFF', sub: 'Herramientas digitales', color: '#BFD3E8', icon: '💻', desc: 'Acceso con descuento a las herramientas que usamos para crear, organizar y publicar contenido.' },
    { label: 'SORPRESA', sub: 'Kit creador', color: '#CB8A6B', icon: '🎁', desc: 'Una caja sorpresa con recursos, plantillas y detalles curados por Ga.Audaz para tu estudio en casa.' },
    { label: 'DESCUENTO', sub: 'Servicios Ga.Audaz', color: '#171513', icon: '✨', desc: 'Porcentaje exclusivo para miembros del club en cualquier servicio de producción audiovisual.' }
  ],
  style: {
    primary: '#171513',
    secondary: '#CB8A6B',
    accent: '#A66C52',
    bg: '#F3EEE5',
    bgAlt: '#EEE5D9',
    themeMode: 'light',
    gradientType: 'custom',
    customGradient: 'linear-gradient(135deg, #94BCE2 0%, #8E7CC3 20%, #B07AC8 40%, #D9B5A6 60%, #CB8A6B 80%, #D8B36A 100%)',
    logoShape: 'rounded',
    logoBgType: 'transparent',
    glow: 35
  },
  soundEnabled: true,
  sections: {
    hero: {
      enabled: true,
      title: 'Contenido que enamora. Negocios que crecen.',
      text: 'Gaby Club es el club de beneficios de Ga.Audaz: videos con alma, soluciones reales para emprendedores y descuentos exclusivos para que tu marca se vea tan audaz como es.'
    },
    slider: { enabled: true, title: 'Beneficios para crear, vender e inspirar' },
    faq: {
      enabled: true,
      title: 'Todo lo que necesitás saber sobre el club',
      items: [
        { q: '¿Qué es Gaby Club?', a: 'Es el club de beneficios de Ga.Audaz. Un espacio para emprendedores y creadores que quieren comunicar mejor: reunís beneficios por tu actividad, accedés a premios pensados para producir contenido y disfrutás descuentos exclusivos en servicios, cursos y herramientas.' },
        { q: '¿Qué premios puedo ganar?', a: 'Sesiones de video, edición profesional, mentorías exprés, cursos y talleres, guías y plantillas para emprendedores, kits de creador y descuentos exclusivos en los servicios de Ga.Audaz. Todos los premios están pensados para que puedas aplicarlos a tu marca.' },
        { q: '¿Cómo funciona la ruleta de premios?', a: 'Cuando la ruleta está activa, girás gratis desde tu celular y el sistema sortea un beneficio real. Al ganar, dejás tu nombre y WhatsApp y recibís un código único de canje con vencimiento. Con ese código coordinamos la entrega o el descuento.' },
        { q: '¿Necesito descargar una aplicación?', a: 'No. Gaby Club funciona 100% desde el navegador de tu celular, sin descargas ni memoria ocupada. Podés agregar la página a la pantalla de inicio para tenerla siempre a mano como una app.' },
        { q: '¿Cómo obtengo mi Tarjeta Gaby Club?', a: 'Entrás a la sección Mi Tarjeta desde cualquier dispositivo, ingresás tu WhatsApp y solicitás el registro. El sistema te muestra un código de activación temporal que el equipo valida para darte de alta al instante.' },
        { q: '¿Cómo sumo beneficios?', a: 'Cada compra o servicio registrado suma a tu historial. A medida que acumulás, desbloqueás premios por cantidad, subís de nivel y accedés a beneficios más grandes. Tu panel muestra siempre cuánto te falta para el próximo premio.' },
        { q: '¿Cómo canjeo un premio ganado?', a: 'Cuando ganás un premio, se genera un código de canje con fecha límite. Nos escribís por WhatsApp con ese código, verificamos la vigencia y coordinamos la entrega del video, la sesión, el descuento o el recurso correspondiente.' },
        { q: '¿Los premios tienen vencimiento?', a: 'Sí. Cada código de canje tiene una fecha límite que se muestra en pantalla y en tu panel. Te recomendamos canjearlo con tiempo para reservar tu lugar en la agenda de producción.' },
        { q: '¿Puedo compartir o regalar un beneficio?', a: 'Los premios son personales, pero podés regalar una sesión o un descuento a otra marca avisándonos por WhatsApp antes del canje. También podés invitar a colegas con tu enlace y sumar beneficios extra.' },
        { q: '¿Cómo contacto a Ga.Audaz?', a: 'Escribinos directo por WhatsApp al 385-6892331 o dejanos tu consulta desde la sección de contacto. Te respondemos con disponibilidad, propuestas y todo lo que necesitás para tu próximo proyecto.' }
      ]
    },
    contact: {
      enabled: true,
      title: 'Hablemos de tu próximo proyecto',
      text: 'Contanos qué necesitás crear y te respondemos por WhatsApp con ideas y disponibilidad.',
      number: '5493856892331',
      query: 'Santiago del Estero, Argentina',
      mapUrl: 'https://www.google.com/maps?q=Santiago%20del%20Estero%2C%20Argentina&output=embed'
    },
    social: {
      enabled: false,
      title: 'Seguinos en redes',
      items: [
        { name: 'Instagram', url: 'https://instagram.com/' },
        { name: 'Facebook', url: 'https://facebook.com/' }
      ]
    }
  }
};

const clone = o => JSON.parse(JSON.stringify(o));

function normalizeWhatsAppNumber(raw) {
  if (!raw) return '';
  let clean = String(raw).replace(/[^\d+]/g, '');
  if (clean.startsWith('+')) clean = clean.slice(1);
  clean = clean.replace(/\D/g, '');
  if (!clean) return '';
  if (clean.startsWith('00')) clean = clean.slice(2);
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

function merge(saved, defaults) {
  const out = clone(defaults);
  for (const k in saved || {}) {
    const v = saved[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && defaults[k] && typeof defaults[k] === 'object' && !Array.isArray(defaults[k])) {
      out[k] = merge(v, defaults[k]);
    } else if (v !== undefined) out[k] = v;
  }

  // Migración de identidad: si la configuración guardada todavía es del viejo
  // Club10, adoptamos la nueva identidad Gaby Club / Ga.Audaz (conservando el
  // teléfono de contacto y la configuración de la ruleta).
  const legacyBrand = /^club\s*10$/i.test(String(out.business?.name || '').trim());
  if (legacyBrand) {
    const keepPhone = out.business?.phone;
    const keepNumber = out.sections?.contact?.number;
    const keepPromo = out.promo;
    out.business = clone(defaults.business);
    if (keepPhone) out.business.phone = keepPhone;
    out.style = clone(defaults.style);
    out.segments = clone(defaults.segments);
    out.sections = clone(defaults.sections);
    out.accumulation = clone(defaults.accumulation);
    if (keepPromo) out.promo = { ...clone(defaults.promo), ...keepPromo };
    if (keepNumber && out.sections.contact) out.sections.contact.number = keepNumber;
  }

  const bPhone = out.business?.phone ? String(out.business.phone).trim() : '';
  const normBPhone = normalizeWhatsAppNumber(bPhone);
  if (normBPhone && out.sections?.contact) {
    if (!out.sections.contact.number || out.sections.contact.number === '5493856892331') {
      out.sections.contact.number = normBPhone;
    }
  }
  return out;
}

const crypto = require('crypto');
const str = (v, max = 200) => String(v ?? '').slice(0, max);
const color = (v, d) => /^#[0-9a-fA-F]{6}$/.test(v) ? v : d;
const url = v => /^https?:\/\//i.test(String(v)) ? str(v, 300) : '';
const logoUrl = v => /^(https?:\/\/|\/)/i.test(String(v || '').trim()) ? str(String(v).trim(), 300) : '';
const list = (v, max) => (Array.isArray(v) ? v : []).slice(0, max);
const int = (v, min, max, def) => Math.min(max, Math.max(min, parseInt(v) || def));
const cryptoRandomId = () => crypto.randomBytes(12).toString('hex');

function sanitize(input) {
  const i = input || {};
  const d = DEFAULTS;
  if (!Array.isArray(i.segments) || i.segments.length < 3 || i.segments.length > 9) {
    throw new Error('La ruleta necesita entre 3 y 9 ofertas');
  }
  const b = i.business || {}, p = i.promo || {}, s = i.style || {}, sec = i.sections || {}, acc = i.accumulation || {};
  const head = (x, def) => ({ enabled: !!x?.enabled, title: str(x?.title ?? def.title, 100) });
  const sd = d.sections;

  // Sanitize accumulation
  const accSan = {
    enabled: !!acc.enabled,
    simple: Array.isArray(acc.simple)
      ? acc.simple.slice(0, 20).map(r => ({
          count: int(r.count, 1, 100000, 1),
          reward: str(r.reward, 80),
          desc: str(r.desc || r.description || '', 500)
        })).filter(r => r.reward.trim())
      : d.accumulation.simple,
    type: ['amount', 'points', 'count'].includes(acc.type) ? acc.type : 'amount',
    pointsPerAmount: int(acc.pointsPerAmount, 0, 1000, d.accumulation.pointsPerAmount),
    pointsFixed: int(acc.pointsFixed, 0, 10000, d.accumulation.pointsFixed),
    currency: str(acc.currency || 'ARS', 10),
    requirePurchase: acc.requirePurchase !== false,
    qrPurchases: {
      enabled: acc.qrPurchases?.enabled !== false,
      mode: ['owner_generates', 'customer_shows', 'both'].includes(acc.qrPurchases?.mode) ? acc.qrPurchases.mode : 'owner_generates',
      requireOwnerApproval: acc.qrPurchases?.requireOwnerApproval !== false,
      expireMinutes: int(acc.qrPurchases?.expireMinutes, 1, 120, 10),
      allowCustomerRequest: !!acc.qrPurchases?.allowCustomerRequest,
      useAmount: acc.qrPurchases?.useAmount !== false,
      defaultAmount: parseFloat(acc.qrPurchases?.defaultAmount) || 0,
      requireAmount: !!acc.qrPurchases?.requireAmount,
      showAmountToCustomer: acc.qrPurchases?.showAmountToCustomer !== false,
      codePrefix: str(acc.qrPurchases?.codePrefix || 'QR', 10)
    },
    redemption: {
      enabled: acc.redemption?.enabled !== false,
      minPointsToRedeem: int(acc.redemption?.minPointsToRedeem, 0, 100000, 100),
      pointsToCurrency: int(acc.redemption?.pointsToCurrency, 1, 1000, 1),
      allowPartialRedemption: acc.redemption?.allowPartialRedemption !== false
    },
    tiers: Array.isArray(acc.tiers) && acc.tiers.length > 0
      ? acc.tiers.map(t => ({
          name: str(t.name, 40),
          minPoints: int(t.minPoints, 0, 1000000, 0),
          icon: str(t.icon || '', 8),
          multiplier: Math.max(0.1, Math.min(10, parseFloat(t.multiplier) || 1.0)),
          benefits: Array.isArray(t.benefits) ? t.benefits.slice(0, 10).map(x => str(x, 80)) : []
        }))
      : d.accumulation.tiers,
    rewards: Array.isArray(acc.rewards)
      ? acc.rewards.slice(0, 50).map(r => ({
          id: str(r.id || cryptoRandomId(), 40),
          type: ['discount', 'product', 'spin', 'coupon', 'points'].includes(r.type) ? r.type : 'discount',
          threshold: int(r.threshold, 0, 1000000, 0),
          name: str(r.name, 80),
          description: str(r.description, 200),
          value: str(r.value, 100),
          active: r.active !== false,
          icon: str(r.icon || '🎁', 8)
        }))
      : [],
    tracking: {
      useDeviceId: acc.tracking?.useDeviceId !== false,
      usePhone: acc.tracking?.usePhone !== false,
      requireValidation: !!acc.tracking?.requireValidation
    },
    referrals: {
      enabled: acc.referrals?.enabled !== false,
      rewardType: ['purchase_bonus', 'spin', 'discount'].includes(acc.referrals?.rewardType) ? acc.referrals.rewardType : 'purchase_bonus',
      rewardText: str(acc.referrals?.rewardText || '+1 Compra bonificada por cada amigo activado', 100),
      friendBenefit: str(acc.referrals?.friendBenefit || 'Tiro bonificado en ruleta de bienvenida', 100)
    }
  };

  return {
    tenantId: ID,
    business: {
      name: str(b.name, 80).trim() || d.business.name,
      slogan: str(b.slogan, 120),
      phone: str(b.phone, 40),
      address: str(b.address, 200),
      addressNote: str(b.addressNote, 200),
      logo: logoUrl(b.logo),
      cardPrefix: str(b.cardPrefix ?? 'GABY', 10).trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GABY',
      faviconText: str(b.faviconText || '', 8).trim().toUpperCase(),
      faviconUrl: logoUrl(b.faviconUrl)
    },
    promo: {
      mode: ['always', 'single'].includes(p.mode) ? p.mode : 'manual',
      active: !!p.active,
      durationMinutes: int(p.durationMinutes, 1, 1440, 5),
      activeUntil: Number.isFinite(p.activeUntil) ? p.activeUntil : null,
      spins: int(p.spins, 1, 50, 1),
      periodHours: int(p.periodHours, 1, 720, 24),
      redeemDays: int(p.redeemDays, 1, 365, 7)
    },
    accumulation: accSan,
    segments: i.segments.map(x => ({
      label: str(x.label, 40),
      sub: str(x.sub, 40),
      color: color(x.color, d.style.primary),
      icon: str(x.icon, 8),
      desc: str(x.desc || x.description || '', 500)
    })),
    style: {
      primary: color(s.primary, d.style.primary),
      secondary: color(s.secondary, d.style.secondary),
      accent: color(s.accent, d.style.accent),
      bg: color(s.bg, d.style.bg),
      bgAlt: color(s.bgAlt, d.style.bgAlt || '#EEE5D9'),
      themeMode: ['light', 'dark'].includes(s.themeMode) ? s.themeMode : d.style.themeMode,
      gradientType: str(s.gradientType || d.style.gradientType, 30),
      customGradient: str(s.customGradient || '', 400),
      logoShape: ['rounded', 'circle', 'square'].includes(s.logoShape) ? s.logoShape : d.style.logoShape,
      logoBgType: ['gradient', 'dark', 'solid', 'transparent'].includes(s.logoBgType) ? s.logoBgType : d.style.logoBgType,
      glow: Math.min(100, Math.max(0, parseInt(s.glow) || 0))
    },
    soundEnabled: !!i.soundEnabled,
    sections: {
      hero: { ...head(sec.hero, sd.hero), text: str(sec.hero?.text, 600) },
      slider: head(sec.slider, sd.slider),
      faq: {
        ...head(sec.faq, sd.faq),
        items: list(sec.faq?.items, 15).map(x => ({ q: str(x.q, 200), a: str(x.a, 600) }))
      },
      contact: {
        ...head(sec.contact, sd.contact),
        text: str(sec.contact?.text, 300),
        number: (function(){
          const explicit = normalizeWhatsAppNumber(sec.contact?.number);
          const fromBusiness = normalizeWhatsAppNumber(b.phone);
          if (fromBusiness && (!explicit || explicit === '5493856892331' || b.phone !== undefined)) {
            return fromBusiness;
          }
          return explicit || fromBusiness || '5493856892331';
        })(),
        query: str(sec.contact?.query, 200),
        mapUrl: str(sec.contact?.mapUrl !== undefined ? sec.contact.mapUrl : sd.contact.mapUrl, 1000).trim()
      },
      social: {
        ...head(sec.social, sd.social),
        items: list(sec.social?.items, 8).map(x => ({ name: str(x.name, 40), url: url(x.url) }))
      }
    }
  };
}

module.exports = { DEFAULTS, merge, sanitize, clone, normalizeWhatsAppNumber };
