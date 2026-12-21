const ID = 'club10-001';

const DEFAULTS = {
  tenantId: ID,
  business: {
    name: 'Gaby Audaz Club',
    slogan: 'Hacé crecer tu negocio todos los meses',
    phone: '+34 614 608 721',
    address: 'Av. General Varela 4, 1º A · 45510 Fuensalida, Toledo',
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
      { count: 2, icon: '🌟', reward: 'Destacado en la comunidad', desc: 'Reconocimiento especial como socio activo de Gaby Audaz Club que hace crecer su negocio mes a mes.' },
      { count: 4, icon: '🗓️', reward: 'Calendario mensual de ideas', desc: 'Guía mensual de temas y publicaciones pensada para mantener tu negocio visible todo el mes.' },
      { count: 6, icon: '🎧', reward: '1 Audiolibro exclusivo', desc: 'Acceso a 1 audiolibro práctico para seguir aprendiendo e inspirándote mientras hacés crecer tu proyecto.' },
      { count: 8, icon: '🎙️', reward: 'Entrevista virtual para YouTube', desc: 'Un espacio para contar tu historia, tus productos y tu propósito en formato entrevista.' },
      { count: 10, icon: '🤝', reward: 'Sesión mano a mano con Gaby', desc: 'Asesoría personalizada 1 a 1 para trazar tu próximo salto de crecimiento mensual.' }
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
      { name: 'Plan Esencial', minPoints: 0, icon: '🌱', multiplier: 1.0, benefits: ['Website personalizado + Calendario mensual', 'Identidad visual + 1 Ebook + 1 asesoría/mes'] },
      { name: 'Plan Impulso', minPoints: 500, icon: '🚀', multiplier: 1.2, benefits: ['6 imágenes + 6 videos verticales al mes', '1 Audiolibro + Entrevista YouTube + 2 asesorías'] },
      { name: 'Plan Audaz VIP', minPoints: 1000, icon: '👑', multiplier: 1.5, benefits: ['12 imágenes + 12 videos + 4 asesorías al mes', 'Asistente Web IA + WhatsApp + Club de Clientes'] }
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
    // Sistema de referidos: invitar a un amigo habilita 1 tiro de ruleta
    referrals: {
      enabled: true,
      rewardType: 'spin', // 'purchase_bonus' | 'spin' | 'discount'
      rewardText: 'Invitá a un amigo y Gaby te habilita 1 tiro de ruleta',
      friendBenefit: 'Bienvenida a Gaby Audaz Club y su primera oportunidad'
    }
  },
  segments: [
    { label: 'VIDEO TIKTOK', sub: 'Tu temática', color: '#E13D82', icon: '🎵', desc: 'Un video para TikTok creado a medida con la temática de tu negocio, listo para publicar y captar nuevos clientes.' },
    { label: 'PÓSTER IG', sub: 'Para Instagram', color: '#CB8A6B', icon: '🖼️', desc: 'Un póster diseñado especialmente para Instagram con tu estilo de marca, listo para destacar en tu feed o historias.' },
    { label: 'MANUAL MARCA', sub: 'Identidad clara', color: '#8E7CC3', icon: '🧭', desc: 'Un manual de marca con tus colores, tipografías y lineamientos visuales para que tu negocio se vea profesional en todos lados.' },
    { label: 'EBOOK GRATIS', sub: '1 eBook incluido', color: '#4A7C9B', icon: '📘', desc: '1 eBook gratis de nuestra colección con ideas prácticas para aplicar hoy mismo y hacer crecer tu negocio.' },
    { label: '30% OFF UI/UX', sub: 'Diseño a medida', color: '#6E8B74', icon: '🎨', desc: '30% de descuento en un diseño UI/UX personalizado para tu web, plataforma o producto digital.' },
    { label: '50% LANDING', sub: 'Web personalizada', color: '#9B5DE5', icon: '💻', desc: 'Descuento del 50% en una landing page personalizada pensada para enamorar visitas y convertirlas en clientes.' },
    { label: '30% TU CLUB', sub: 'Propio negocio', color: '#F06C54', icon: '💳', desc: '30% de descuento para crear tu propio club de clientes y fidelizar a tu comunidad mes a mes.' },
    { label: '30% TU APP', sub: 'App a medida', color: '#463D31', icon: '📱', desc: '30% de descuento en tu propia app personalizada para llevar tu marca directamente al celular de tus clientes.' },
    { label: 'CANAL YOUTUBE', sub: 'Creación total', color: '#C9206D', icon: '▶️', desc: 'Creación y puesta a punto de tu canal de YouTube para compartir tu valor y crecer todos los meses.' },
    { label: 'CREAR EBOOK', sub: 'Tu propio libro', color: '#171513', icon: '✍️', desc: 'Creación de un eBook personalizado con tu marca y temática para posicionarte como referente y atraer clientes.' }
  ],
  style: {
    primary: '#171513',
    secondary: '#E13D82',
    accent: '#8849C7',
    bg: '#F3EEE5',
    bgAlt: '#EEE5D9',
    themeMode: 'light',
    gradientType: 'custom',
    customGradient: 'linear-gradient(135deg, #5B8EE6 0%, #9B5DE5 28%, #E13D82 60%, #F06C54 82%, #F2B544 100%)',
    logoShape: 'rounded',
    logoBgType: 'transparent',
    glow: 35
  },
  soundEnabled: true,
  sections: {
    hero: {
      enabled: true,
      title: 'Tu negocio creciendo todos los meses, sin caminar solo.',
      text: 'Gaby Audaz Club es el lugar donde las ideas dejan de esperar: cada mes sumás diseño, contenido, estrategia, presencia digital y herramientas con IA para que tu marca avance de verdad, mes tras mes.'
    },
    slider: { enabled: true, title: '10 premios individuales para impulsar tu negocio' },
    faq: {
      enabled: true,
      title: 'Todo lo que necesitás saber sobre Gaby Audaz Club',
      items: [
        {
          q: '¿Qué es Gaby Audaz Club?',
          a: 'Es un club creado para **hacer crecer tu negocio todos los meses** con impulso real, constancia y acompañamiento cercano.\n\nNo se trata de una compra aislada: es un espacio donde cada mes sumás **presencia digital**, **contenido**, **diseño**, **asesoría mano a mano** y herramientas para vender mejor.'
        },
        {
          q: '¿Cómo participo en la ruleta de premios?',
          a: 'Participar es muy simple y potencia a toda la comunidad:\n1) **Invitá a un amigo** emprendedor o dueño de negocio a conocer **Gaby Audaz Club**.\n2) Avisale a **Gaby** por WhatsApp o desde tu enlace de invitación.\n3) **Gaby te habilita 1 tiro de ruleta** para que ganes uno de los **10 premios individuales**.'
        },
        {
          q: '¿Qué premios individuales puedo ganar en la ruleta?',
          a: 'Cada casilla tiene un premio único e independiente (sin combos mezclados):\n1) **Contenido listo:** 1 video para TikTok con tu temática o 1 póster para Instagram.\n2) **Marca y libros:** 1 manual de marca, 1 eBook gratis, creación de tu canal de YouTube o creación de tu propio eBook.\n3) **Descuentos fuertes:** 30% OFF en diseño UI/UX personalizado, 50% OFF en una landing page personalizada, 30% OFF en tu propio club y 30% OFF en tu propia app personalizada.'
        },
        {
          q: '¿Cómo se distribuyen los 3 Planes Mensuales?',
          a: 'Para acompañar el crecimiento de tu negocio sin sobrecargarte, ofrecemos 3 planes progresivos:\n1) **Plan Esencial:** website personalizado propio, calendario mensual para redes, identidad visual base, 1 Ebook y 1 asesoría mano a mano al mes.\n2) **Plan Impulso:** todo lo de Esencial + identidad visual mensual completa, 6 imágenes personalizadas, 6 videos verticales, 1 Audiolibro, 1 entrevista virtual para YouTube y 2 asesorías mano a mano al mes.\n3) **Plan Audaz VIP:** ecosistema completo al 100%: 12 imágenes personalizadas, 12 videos verticales, 4 asesorías mano a mano al mes, 1 Asistente Web IA 24/7, 1 Asistente de WhatsApp y 1 Club de Clientes.'
        },
        {
          q: '¿Necesito descargar una aplicación?',
          a: '**No.** Tanto **Gaby Audaz Club** como tu Tarjeta y tu futuro Club de Clientes funcionan **100% desde el navegador**, sin descargas ni memoria ocupada.\n\nSi querés, podés agregar el acceso a tu pantalla de inicio como una app.'
        },
        {
          q: '¿Cómo obtengo mi Tarjeta Gaby Audaz Club?',
          a: 'Activar tu tarjeta digital lleva menos de un minuto:\n1) Entrá a la sección **Mi tarjeta** e ingresá tu número de WhatsApp.\n2) Solicitá el alta para ver tu **código temporal de activación**.\n3) Nuestro equipo lo valida al instante y tu tarjeta queda activa.'
        },
        {
          q: '¿Cómo sumo beneficios mes a mes?',
          a: 'Cada mensualidad, servicio o compra queda registrada en tu cuenta.\n\nA medida que crecés dentro del club:\n• Desbloqueás **premios y reconocimientos** por metas.\n• Sumás oportunidades de **participar en la ruleta** al invitar amigos.'
        },
        {
          q: '¿Cómo canjeo un premio ganado en la ruleta?',
          a: 'Canjear tu premio es rápido y directo:\n1) Copiá el **código de canje** que aparece al ganar.\n2) Escribinos por **WhatsApp al +34 614 608 721** con ese código.\n3) Verificamos la vigencia y coordinamos la entrega o aplicación en tu proyecto.'
        },
        {
          q: '¿Los premios tienen vencimiento?',
          a: '**Sí.** Cada código de canje tiene una fecha límite que ves en pantalla y en tu panel.\n\nTe recomendamos escribirnos dentro de ese plazo para coordinar la entrega.'
        },
        {
          q: '¿Cómo contacto a Gaby Audaz Club o solicito un plan?',
          a: 'Podés comunicarte por el medio que prefieras:\n• **WhatsApp:** escribinos directo al **+34 614 608 721**.\n• **Oficina (con cita previa):** Av. General Varela 4, 1º A · 45510 Fuensalida, Toledo.\n• **Desde los planes:** tocá el botón de tu plan elegido para consultarnos directo por WhatsApp.'
        }
      ]
    },
    contact: {
      enabled: true,
      title: 'Hablemos de tu próximo proyecto',
      text: 'Contanos qué necesitás crear y te respondemos por WhatsApp con ideas y disponibilidad.',
      number: '34614608721',
      query: 'Av. General Varela 4, 45510 Fuensalida, Toledo, España',
      mapUrl: 'https://www.google.com/maps?q=Av.%20General%20Varela%204%2C%2045510%20Fuensalida%2C%20Toledo%2C%20Espa%C3%B1a&output=embed'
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

function merge(saved, defaults) {
  const out = clone(defaults);
  for (const k in saved || {}) {
    const v = saved[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && defaults[k] && typeof defaults[k] === 'object' && !Array.isArray(defaults[k])) {
      out[k] = merge(v, defaults[k]);
    } else if (v !== undefined) out[k] = v;
  }

  if (defaults !== DEFAULTS) return out;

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

  // Migración de premios de ejemplo anteriores (audiovisual genérico) al catálogo actual de Ga.Audaz
  const hasOldSampleSegments =
    Array.isArray(saved?.segments) &&
    saved.segments[0]?.label === 'VIDEO PRO' &&
    saved.segments[3]?.sub === 'Edición de video' &&
    saved.segments[6]?.sub === 'Kit creador';
  if (hasOldSampleSegments) {
    out.segments = clone(defaults.segments);
    if (out.sections?.hero?.title === 'Contenido que enamora. Negocios que crecen.') {
      out.sections.hero = clone(defaults.sections.hero);
    }
    if (out.sections?.slider?.title === 'Beneficios para crear, vender e inspirar') {
      out.sections.slider = clone(defaults.sections.slider);
    }
    if (String(out.sections?.faq?.items?.[1]?.a || '').includes('Sesiones de video')) {
      out.sections.faq = clone(defaults.sections.faq);
    }
    if (Array.isArray(out.accumulation?.simple) && out.accumulation.simple[0]?.reward === 'Guía express: contenido que vende') {
      out.accumulation.simple = clone(defaults.accumulation.simple);
      out.accumulation.tiers = clone(defaults.accumulation.tiers);
    }
  }

  // Migración suave de paleta terracota previa sin personalizar a acentos pink/violeta Ga.Audaz
  if (
    saved?.style &&
    saved.style.themeMode === 'light' &&
    saved.style.secondary === '#CB8A6B' &&
    saved.style.accent === '#A66C52'
  ) {
    out.style.secondary = defaults.style.secondary;
    out.style.accent = defaults.style.accent;
    out.style.customGradient = defaults.style.customGradient;
  }

  // Migración de dirección y WhatsApp anteriores (Santiago del Estero / 385-6892331) a oficinas actuales en Fuensalida, Toledo y +34 614 608 721
  const oldPhoneNorm = normalizeWhatsAppNumber(out.business?.phone);
  if (!out.business?.phone || oldPhoneNorm === '5493856892331' || /385[- ]?6892331/.test(String(out.business?.phone || ''))) {
    out.business.phone = defaults.business.phone;
  }
  if (!out.business?.address || /santiago\s*del\s*estero|posadas\s*esq|av\.\s*lugones/i.test(String(out.business.address))) {
    out.business.address = defaults.business.address;
  }
  if (out.sections?.contact) {
    const cNum = String(out.sections.contact.number || '').trim();
    if (!cNum || cNum === '5493856892331' || cNum === '3856892331') {
      out.sections.contact.number = defaults.sections.contact.number;
    }
    if (!out.sections.contact.query || /santiago\s*del\s*estero|posadas|smata/i.test(String(out.sections.contact.query))) {
      out.sections.contact.query = defaults.sections.contact.query;
    }
    let decodedMap = String(out.sections.contact.mapUrl || '');
    try { decodedMap = decodeURIComponent(decodedMap); } catch (e) {}
    if (!out.sections.contact.mapUrl || /santiago\s*del\s*estero|posadas|smata/i.test(decodedMap)) {
      out.sections.contact.mapUrl = defaults.sections.contact.mapUrl;
    }
  }
  if (Array.isArray(out.sections?.faq?.items)) {
    out.sections.faq.items = out.sections.faq.items.map(item => (
      item && typeof item.a === 'string' && item.a.includes('385-6892331')
        ? { ...item, a: defaults.sections.faq.items[9]?.a || item.a.replace(/385-6892331/g, '+34 614 608 721') }
        : item
    ));
  }

  // Migración a la identidad definitiva "Gaby Audaz Club", 10 premios individuales y regla de invitar a un amigo
  const isOldClubName = /^(club\s*10|gaby\s*club|club\s*gaby)$/i.test(String(out.business?.name || '').trim());
  if (isOldClubName) {
    out.business.name = defaults.business.name;
    out.business.slogan = defaults.business.slogan;
  }
  const hasPrevOffer =
    Array.isArray(saved?.segments) &&
    (saved.segments.length !== 10 || !saved.segments.some(x => x?.label === 'VIDEO TIKTOK'));
  if (hasPrevOffer) {
    out.segments = clone(defaults.segments);
    out.sections.hero = clone(defaults.sections.hero);
    out.sections.slider = clone(defaults.sections.slider);
    out.sections.faq = clone(defaults.sections.faq);
    out.accumulation.simple = clone(defaults.accumulation.simple);
    out.accumulation.tiers = clone(defaults.accumulation.tiers);
    out.accumulation.referrals = clone(defaults.accumulation.referrals);
  }
  const faqItem0 = String(out.sections?.faq?.items?.[0]?.q || '');
  if (faqItem0.includes('Club Gaby')) {
    out.sections.faq = clone(defaults.sections.faq);
  }

  const bPhone = out.business?.phone ? String(out.business.phone).trim() : '';
  const normBPhone = normalizeWhatsAppNumber(bPhone);
  if (normBPhone && out.sections?.contact) {
    if (!out.sections.contact.number || out.sections.contact.number === '5493856892331' || out.sections.contact.number === '34614608721') {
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
  if (!Array.isArray(i.segments) || i.segments.length < 3 || i.segments.length > 12) {
    throw new Error('La ruleta necesita entre 3 y 12 ofertas');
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
          icon: str(r.icon || '🏆', 8),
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
        items: list(sec.faq?.items, 15).map(x => ({ q: str(x.q, 200), a: str(x.a, 1200) }))
      },
      contact: {
        ...head(sec.contact, sd.contact),
        text: str(sec.contact?.text, 300),
        number: (function(){
          const explicit = normalizeWhatsAppNumber(sec.contact?.number);
          const fromBusiness = normalizeWhatsAppNumber(b.phone);
          if (fromBusiness && (!explicit || explicit === '34614608721' || explicit === '5493856892331' || b.phone !== undefined)) {
            return fromBusiness;
          }
          return explicit || fromBusiness || '34614608721';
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
