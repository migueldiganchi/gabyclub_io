const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { json, body } = require('../../lib/http');
const { deviceId, isAdmin } = require('../../lib/auth');
const { col, getConfig } = require('../../lib/db');

function generateCode(prefix = 'QR') {
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = Array.from({ length: 8 }, () => CHARS[crypto.randomInt(CHARS.length)]).join('');
  return `${prefix}${code}`;
}

function getTier(cfg, points) {
  const tiers = [...(cfg.accumulation?.tiers || [])].sort((a,b) => b.minPoints - a.minPoints);
  for (let i = 0; i < tiers.length; i++) {
    if (points >= tiers[i].minPoints) return tiers[i];
  }
  return tiers[tiers.length - 1] || { name: 'Bronce', multiplier: 1.0 };
}

module.exports = async (req, res) => {
  try {
    const cfg = await getConfig();
    const qrCfg = cfg.accumulation?.qrPurchases || {};
    
    if (req.method === 'GET') {
      const url = req.url || '';
      const q = require('url').parse(req.url, true).query || {};
      if (url.includes('/status')) {
        const code = q.code || (body(req).code);
        if (!code) return json(res, 400, { error: 'Código requerido' });
        const qrCol = await col('qrPurchases');
        const qr = await qrCol.findOne({ code: String(code).toUpperCase() });
        if (!qr) return json(res, 404, { error: 'QR no encontrado o inválido' });
        if (qr.expiresAt && new Date(qr.expiresAt).getTime() < Date.now() && qr.status === 'pending') {
          await qrCol.updateOne({ _id: qr._id }, { $set: { status: 'expired' } });
          qr.status = 'expired';
        }
        return json(res, 200, { qr });
      }
      if (url.includes('/list') || url.includes('get-all')) {
        if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
        const qrCol = await col('qrPurchases');
        const items = await qrCol.find({}).sort({ createdAt: -1 }).limit(200).toArray();
        return json(res, 200, { items });
      }
    }
    
    if (req.method === 'POST') {
      const b = body(req);
      const url = req.url || '';
      
      if (url.includes('/generate')) {
        if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
        if (!cfg.accumulation?.enabled) return json(res, 400, { error: 'Sistema de acumulación desactivado' });
        if (!qrCfg.enabled) return json(res, 400, { error: 'Compra por QR desactivado' });
        const amount = parseFloat(b.amount) || qrCfg.defaultAmount || 0;
        if (qrCfg.requireAmount && amount <= 0) return json(res, 400, { error: 'Monto requerido' });
        // Generate a single-use QR for this purchase
        const code = generateCode(qrCfg.codePrefix || 'QR');
        const qrCol = await col('qrPurchases');
        const expiresAt = new Date(Date.now() + (qrCfg.expireMinutes || 10) * 60000);
        const doc = {
          code,
          type: 'owner_generated',
          amount,
          status: 'pending',
          pointsEarned: 0,
          createdAt: new Date(),
          expiresAt,
          createdBy: 'admin',
          customerId: null,
          customer: null,
          singleUse: true
        };
        await qrCol.insertOne(doc);
        const baseUrl = b.baseUrl || (req.headers.origin || req.headers.referer?.replace(/\/[^/]*$/, '') || '');
        const qrUrl = baseUrl ? `${baseUrl}/acumular?qr=${code}` : `/acumular?qr=${code}`;
        return json(res, 200, { ok: true, code, qrUrl, amount, expiresAt, qr: doc });
      }
      
      if (url.includes('/associate') || url.includes('/scan')) {
        const dev = deviceId(req, res);
        const { code, whatsapp, name } = b;
        if (!code) return json(res, 400, { error: 'Código QR requerido' });
        if (!cfg.accumulation?.enabled) return json(res, 400, { error: 'Sistema de acumulación desactivado' });
        const qrCol = await col('qrPurchases');
        const qr = await qrCol.findOne({ code: String(code).toUpperCase() });
        if (!qr) return json(res, 404, { error: 'QR no encontrado' });
        if (qr.status === 'completed') return json(res, 400, { error: 'Este QR ya fue utilizado' });
        if (qr.status === 'cancelled') return json(res, 400, { error: 'QR cancelado' });
        if (qr.status === 'expired' || (qr.expiresAt && new Date(qr.expiresAt).getTime() < Date.now())) {
          await qrCol.updateOne({ _id: qr._id }, { $set: { status: 'expired' } });
          return json(res, 400, { error: 'QR vencido' });
        }
        const customers = await col('customers');
        const wp = whatsapp ? String(whatsapp).replace(/\D/g, '') : '';
        let customer = await customers.findOne({ $or: [{ device: dev }, { whatsapp: wp }] }) || await customers.findOne({ device: dev });
        if (!customer) {
          const up = await customers.findOneAndUpdate({ device: dev }, { $setOnInsert: { createdAt: new Date(), name: name||'', whatsapp: wp, device: dev, points: 0, totalSpent: 0, purchasesCount: 0, rewardsClaimed: [] } }, { upsert: true, returnDocument: 'after' });
          customer = up;
        } else {
          if (wp && !customer.whatsapp) await customers.updateOne({ _id: customer._id }, { $set: { whatsapp: wp } });
          if (name && !customer.name) await customers.updateOne({ _id: customer._id }, { $set: { name } });
        }
        await qrCol.updateOne({ _id: qr._id }, { $set: { status: qrCfg.requireOwnerApproval ? 'awaiting_approval' : 'approved', customerId: customer._id, customer: { name: customer.name, whatsapp: customer.whatsapp, device: customer.device }, associatedAt: new Date() } });
        return json(res, 200, { ok: true, status: qrCfg.requireOwnerApproval ? 'awaiting_approval' : 'approved', message: qrCfg.requireOwnerApproval ? 'Esperando aprobación del local...' : 'QR aprobado' });
      }
      
      if (url.includes('/approve')) {
        if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
        const { code, amount } = b;
        if (!code) return json(res, 400, { error: 'Código requerido' });
        const qrCol = await col('qrPurchases');
        const qr = await qrCol.findOne({ code: String(code).toUpperCase() });
        if (!qr) return json(res, 404, { error: 'QR no encontrado' });
        if (qr.status === 'completed') return json(res, 400, { error: 'Ya fue procesado' });
        if (qr.expiresAt && new Date(qr.expiresAt).getTime() < Date.now()) {
          await qrCol.updateOne({ _id: qr._id }, { $set: { status: 'expired' } });
          return json(res, 400, { error: 'QR vencido' });
        }
        const amt = amount !== undefined ? parseFloat(amount) : (qr.amount || 0);
        let customer = null;
        if (qr.customerId) {
          const customers = await col('customers');
          customer = await customers.findOne({ _id: new ObjectId(String(qr.customerId)) });
        }
        let pointsEarned = 0;
        if (customer && cfg.accumulation.enabled) {
          const tier = getTier(cfg, customer.points || 0);
          const mult = tier.multiplier || 1.0;
          if (cfg.accumulation.type === 'amount' && qrCfg.useAmount) {
            pointsEarned = Math.floor(amt * (cfg.accumulation.pointsPerAmount || 1) * mult);
          } else if (cfg.accumulation.type === 'count') {
            pointsEarned = Math.floor((cfg.accumulation.pointsFixed || 1) * mult);
          } else {
            pointsEarned = Math.floor((cfg.accumulation.pointsFixed || 0) * mult);
          }
          if (pointsEarned < 0) pointsEarned = 0;
          const customers = await col('customers');
          await customers.updateOne({ _id: customer._id }, { $inc: { points: pointsEarned, totalSpent: amt, purchasesCount: 1 }, $set: { lastPurchaseAt: new Date() } });
          const purchases = await col('purchases');
          await purchases.insertOne({ customerId: customer._id, amount: amt, pointsEarned, device: customer.device, whatsapp: customer.whatsapp, name: customer.name, createdAt: new Date(), registeredBy: 'qr', qrCode: qr.code });
        }
        await qrCol.updateOne({ _id: qr._id }, { $set: { status: 'completed', amount: amt, pointsEarned, approvedBy: 'admin', approvedAt: new Date(), completedAt: new Date() } });
        const updated = customer ? await (await col('customers')).findOne({ _id: customer._id }) : null;
        return json(res, 200, { ok: true, pointsEarned, amount: amt, customer: updated ? { ...updated, tier: getTier(cfg, updated.points||0) } : null });
      }
      
      if (url.includes('/cancel')) {
        if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
        const { code } = b;
        const qrCol = await col('qrPurchases');
        const qr = await qrCol.findOne({ code: String(code).toUpperCase() });
        if (!qr) return json(res, 404, { error: 'QR no encontrado' });
        if (qr.status === 'completed') return json(res, 400, { error: 'No se puede cancelar un QR ya procesado' });
        await qrCol.updateOne({ _id: qr._id }, { $set: { status: 'cancelled', cancelledAt: new Date() } });
        return json(res, 200, { ok: true });
      }
    }
    return json(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'Error en compra por QR' });
  }
};
