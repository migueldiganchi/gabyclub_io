const crypto = require('crypto');
const { json } = require('../lib/http');
const { deviceId } = require('../lib/auth');
const { col, getConfig, ID } = require('../lib/db');

// GET: estado de la ruleta para esta persona. POST: gira (el premio lo decide el servidor).
module.exports = async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
    const cfg = await getConfig();
    const dev = deviceId(req, res);
    const now = Date.now();
    const p = cfg.promo;
    const isSingleMode = p.mode === 'single';
    const open = p.mode === 'always' || (isSingleMode ? !!p.active : !!(p.active && p.activeUntil > now));
    const span = p.periodHours * 3600000;
    const since = new Date(now - span);
    const spins = await col('spins');
    const mine = await spins.find({ device: dev, at: { $gte: since } }).sort({ at: 1 }).toArray();
    const nextAtOf = list => (list.length >= p.spins ? new Date(new Date(list[0].at).getTime() + span) : null);
    const status = { open, remaining: Math.max(0, p.spins - mine.length), limit: p.spins, periodHours: p.periodHours, nextAt: nextAtOf(mine), singleMode: isSingleMode };

    if (req.method === 'GET') return json(res, 200, status);
    if (!open) return json(res, 403, { error: 'La ruleta no está activa ahora', ...status });
    if (status.remaining <= 0) return json(res, 429, { error: 'Ya usaste tus tiros', ...status });

    // Single-shot mode: atomically switch the roulette off first so only one request can win.
    if (isSingleMode) {
      const configCol = await col('config');
      const took = await configCol.findOneAndUpdate({ _id: ID, 'promo.active': true }, { $set: { 'promo.active': false, 'promo.activeUntil': null } });
      if (!took) return json(res, 403, { error: 'La ruleta no está activa ahora', ...status, open: false });
    }

    const index = crypto.randomInt(cfg.segments.length);
    const seg = cfg.segments[index];
    const doc = { device: dev, at: new Date(now), index, prize: { label: seg.label, sub: seg.sub, icon: seg.icon, desc: seg.desc || '' }, claimed: false };
    const { insertedId } = await spins.insertOne(doc);
    const count = await spins.countDocuments({ device: dev, at: { $gte: since } });
    if (count > p.spins) {
      await spins.deleteOne({ _id: insertedId });
      return json(res, 429, { error: 'Ya usaste tus tiros', ...status, remaining: 0 });
    }

    const after = [...mine, doc];
    return json(res, 200, { spinId: String(insertedId), index, prize: doc.prize, remaining: p.spins - after.length, nextAt: nextAtOf(after) });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'No se pudo procesar el giro' });
  }
};
