/* PrizeStore — persistencia de premios y códigos de canje
   · Esquema versionado en localStorage con migración automática v1 → v2
   · Validación de forma en cada lectura (resiste datos corruptos o editados a mano)
   · Multi-premio: un giro nuevo nunca pisa un premio sin reclamar anterior
   · Sincronización en vivo entre pestañas (storage event + BroadcastChannel)
   · Degradación elegante en modo privado / cuota llena / storage bloqueado */
(function (global) {
  'use strict';

  const KEY = 'rb_prize_state';
  const LEGACY_PENDING = 'rb_pending';
  const LEGACY_CLAIM = 'rb_claim';
  const VERSION = 2;
  const CLAIM_WINDOW_MS = 30 * 60 * 1000;
  const MAX_PENDING = 5;
  const MAX_CLAIMS = 10;

  // Reloj corregido contra el servidor (common.js expone now(); typeof evita ReferenceError)
  const clock = () => {
    try { return typeof now === 'function' ? now() : Date.now(); }
    catch (e) { return Date.now(); }
  };

  /* ---------- storage defensivo (modo privado, cuota, ITP) ---------- */
  let storageOK = probeStorage();

  function probeStorage() {
    try {
      const t = '__rb_probe__' + Math.random();
      global.localStorage.setItem(t, '1');
      global.localStorage.removeItem(t);
      return true;
    } catch (e) { return false; }
  }

  function rawGet(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }

  function rawSet(key, value) {
    if (!storageOK) return false;
    try { global.localStorage.setItem(key, value); return true; }
    catch (e) {
      // Cuota llena: libera la propia clave y reintenta una vez antes de degradar
      try {
        global.localStorage.removeItem(key);
        global.localStorage.setItem(key, value);
        return true;
      } catch (_) {
        storageOK = false;
        return false;
      }
    }
  }

  function rawDel(key) {
    try { global.localStorage.removeItem(key); } catch (e) {}
  }

  function parseJSON(raw) {
    if (!raw) return null;
    try {
      const v = JSON.parse(raw);
      return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
    } catch (e) { return null; }
  }

  /* ---------- validación de forma (anti-corrupción) ---------- */
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isStr = v => typeof v === 'string' && v.length > 0;
  const validPrize = p => isObj(p) && isStr(p.label);
  const validPending = p => isObj(p) && isStr(p.spinId) && validPrize(p.prize) && typeof p.at === 'number';

  function expMs(v) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (isStr(v)) { const t = Date.parse(v); return isFinite(t) ? t : 0; }
    return 0;
  }

  function validClaim(c) {
    return isObj(c) && isStr(c.code) && validPrize(c.prize) && expMs(c.expiresAt) > clock();
  }

  function normClaim(c) {
    return {
      code: String(c.code),
      prize: { label: String(c.prize.label), sub: String(c.prize.sub || ''), icon: String(c.prize.icon || '') },
      expiresAt: expMs(c.expiresAt),
      spinId: c.spinId ? String(c.spinId) : null,
      name: isStr(c.name) ? c.name : '',
      whatsapp: isStr(c.whatsapp) ? c.whatsapp : '',
      claimedAt: typeof c.claimedAt === 'number' ? c.claimedAt : clock()
    };
  }

  /* ---------- estado en memoria (fuente de verdad) ---------- */
  let state = emptyState();
  const listeners = new Set();
  let channel = null;

  function emptyState() {
    return { v: VERSION, pendings: [], claims: [] };
  }

  function prune() {
    state.pendings = state.pendings.filter(p => validPending(p) && clock() - p.at < CLAIM_WINDOW_MS);
    state.claims = state.claims.filter(c => validClaim(c));
  }

  function persist() {
    prune();
    const ok = rawSet(KEY, JSON.stringify(state));
    if (ok) {
      // Recién tras confirmar la escritura del esquema nuevo, limpiamos las claves legacy
      if (rawGet(LEGACY_PENDING) !== null) rawDel(LEGACY_PENDING);
      if (rawGet(LEGACY_CLAIM) !== null) rawDel(LEGACY_CLAIM);
    }
    return ok;
  }

  function snapshot() {
    return { pendings: state.pendings.slice(), claims: state.claims.slice(), storageOK };
  }

  function emit() {
    const snap = snapshot();
    listeners.forEach(fn => { try { fn(snap); } catch (e) {} });
    if (channel) { try { channel.postMessage('sync'); } catch (e) {} }
  }

  function hydrateFrom(raw) {
    const stored = parseJSON(raw);
    if (!stored || stored.v !== VERSION) return false;
    state.pendings = Array.isArray(stored.pendings) ? stored.pendings.filter(validPending) : [];
    state.claims = Array.isArray(stored.claims) ? stored.claims.filter(validClaim).map(normClaim) : [];
    prune();
    return true;
  }

  /* ---------- migración desde v1 (rb_pending / rb_claim sueltos) ---------- */
  function migrateLegacy() {
    const lp = parseJSON(rawGet(LEGACY_PENDING));
    const lc = parseJSON(rawGet(LEGACY_CLAIM));
    let changed = false;
    if (validPending(lp)) { state.pendings.push(lp); changed = true; }
    if (lc && isObj(lc) && isStr(lc.code)) {
      // expiresAt de v1 podía venir como ISO string: se normaliza a epoch
      const c = { ...lc, expiresAt: expMs(lc.expiresAt) };
      if (validClaim(c)) { state.claims.push(normClaim(c)); changed = true; }
    }
    if (changed) persist();
  }

  /* ---------- carga inicial ---------- */
  (function load() {
    if (!hydrateFrom(rawGet(KEY))) {
      state = emptyState();
      migrateLegacy();
      persist();
    }
  })();

  /* ---------- sincronización entre pestañas ---------- */
  function rehydrate() {
    if (hydrateFrom(rawGet(KEY))) emit();
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('storage', e => {
      if (e.key === KEY || e.key === null) rehydrate();
    });
    try {
      if (typeof global.BroadcastChannel === 'function') {
        channel = new BroadcastChannel('rb-prize');
        channel.addEventListener('message', ev => {
          if (ev.data === 'sync') rehydrate();
        });
      }
    } catch (e) {}
  }

  /* ---------- API pública ---------- */
  global.PrizeStore = {
    CLAIM_WINDOW_MS,

    getPending(spinId) {
      prune();
      let list = state.pendings;
      if (spinId) list = list.filter(p => p.spinId === String(spinId));
      if (!list.length) return null;
      return list.slice().sort((a, b) => b.at - a.at)[0];
    },

    getPendingCount() {
      prune();
      return state.pendings.length;
    },

    hasPending(spinId) {
      return !!this.getPending(spinId);
    },

    pendingRemainingMs() {
      const p = this.getPending();
      return p ? Math.max(0, CLAIM_WINDOW_MS - (clock() - p.at)) : 0;
    },

    setPending(entry) {
      if (!validPending(entry)) return false;
      const item = {
        spinId: String(entry.spinId),
        prize: {
          label: String(entry.prize.label),
          sub: String(entry.prize.sub || ''),
          icon: String(entry.prize.icon || '')
        },
        at: typeof entry.at === 'number' ? entry.at : clock()
      };
      state.pendings = state.pendings.filter(p => p.spinId !== item.spinId);
      state.pendings.unshift(item);
      if (state.pendings.length > MAX_PENDING) state.pendings.length = MAX_PENDING;
      const ok = persist();
      emit();
      return ok;
    },

    clearPending(spinId) {
      const before = state.pendings.length;
      state.pendings = spinId
        ? state.pendings.filter(p => p.spinId !== String(spinId))
        : [];
      if (state.pendings.length === before) return false;
      persist();
      emit();
      return true;
    },

    getClaim(spinId) {
      prune();
      let list = state.claims;
      if (spinId) list = list.filter(c => c.spinId === String(spinId));
      if (!list.length) return null;
      return list.slice().sort((a, b) => b.claimedAt - a.claimedAt)[0];
    },

    getClaims() {
      prune();
      return state.claims.slice().sort((a, b) => b.claimedAt - a.claimedAt);
    },

    setClaim(entry) {
      if (!isObj(entry) || !isStr(entry.code) || !validPrize(entry.prize)) return false;
      const item = normClaim(entry);
      if (!validClaim(item)) return false;
      state.claims = state.claims.filter(c => c.code !== item.code && c.spinId !== item.spinId);
      state.claims.unshift(item);
      if (state.claims.length > MAX_CLAIMS) state.claims.length = MAX_CLAIMS;
      const ok = persist();
      emit();
      return ok;
    },

    clearAll() {
      state = emptyState();
      persist();
      emit();
    },

    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    // Reescribe el snapshot vigente (por si otra pestaña pisó la clave)
    flush() {
      return persist();
    },

    isAvailable() {
      return storageOK;
    }
  };
})(window);
