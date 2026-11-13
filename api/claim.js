const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { json, body } = require('../lib/http');
const { deviceId } = require('../lib/auth');
const { col, getConfig } = require('../lib/db');

const CLAIM_WINDOW_MIN = 30; // minutos para reclamar un premio después de girar
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => Array.from({ length: 6 }, () => CHARS[crypto.randomInt(CHARS.length)]).join('');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  try {
    const b = body(req);
    const name = String(b.name || '').trim().slice(0, 60);
    const whatsapp = String(b.whatsapp || '').replace(/\D/g, '');
    if (name.length < 2) return json(res, 400, { error: 'Ingresá tu nombre' });
    if (whatsapp.length < 8 || whatsapp.length > 15) return json(res, 400, { error: 'Ingresá un WhatsApp válido, con código de área' });
    if (!ObjectId.isValid(String(b.spinId))) return json(res, 400, { error: 'Premio inválido' });

    const dev = deviceId(req, res);
    const now = Date.now();
    const spin = await (await col('spins')).findOneAndUpdate(
      { _id: new ObjectId(String(b.spinId)), device: dev, claimed: false, at: { $gte: new Date(now - CLAIM_WINDOW_MIN * 60000) } },
      { $set: { claimed: true } }
    );
    if (!spin) return json(res, 400, { error: 'Este premio ya fue reclamado o venció' });

    const cfg = await getConfig();
    const claims = await col('claims');
    let code = makeCode();
    for (let i = 0; i < 5 && await claims.findOne({ code }); i++) code = makeCode();
    const doc = {
      code, name, whatsapp,
      prize: spin.prize,
      spinId: spin._id,
      createdAt: new Date(now),
      expiresAt: new Date(now + cfg.promo.redeemDays * 86400000),
      status: 'pendiente'
    };
    await claims.insertOne(doc);
    return json(res, 200, { code, prize: doc.prize, expiresAt: doc.expiresAt });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'No se pudo reclamar el premio' });
  }
};
