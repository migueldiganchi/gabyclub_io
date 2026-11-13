const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { json, body } = require('../lib/http');
const { deviceId, isAdmin } = require('../lib/auth');
const { col, getConfig } = require('../lib/db');

function getTier(cfg, points) {
  const tiers = [...(cfg.accumulation?.tiers || [])].sort((a,b) => b.minPoints - a.minPoints);
  for (let i = 0; i < tiers.length; i++) {
    if (points >= tiers[i].minPoints) return tiers[i];
  }
  return tiers[tiers.length - 1] || { name: 'Bronce', multiplier: 1.0 };
}

function generateCode() {
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => CHARS[crypto.randomInt(CHARS.length)]).join('');
}

module.exports = async (req, res) => {
  try {
    const cfg = await getConfig();
    if (!cfg.accumulation?.enabled && req.method === 'GET' && req.url?.includes('public')) {
      // allow public check
    }
    
    // Public endpoints
    if (req.method === 'GET') {
      const url = req.url || '';
      // Get customer profile by device or phone
      if (url.includes('/api/accumulation/customer')) {
        const dev = deviceId(req, res);
        const q = require('url').parse(req.url, true).query || {};
        const customers = await col('customers');
        let customer = null;
        if (q.whatsapp) {
          customer = await customers.findOne({ whatsapp: String(q.whatsapp).replace(/\D/g, '') });
        }
        if (!customer) {
          customer = await customers.findOne({ $or: [{ device: dev }, { whatsapp: String(q.whatsapp||'').replace(/\D/g, '') }] }) || 
                     await customers.findOne({ device: dev });
        }
        if (!customer) {
          return json(res, 200, { enabled: cfg.accumulation?.enabled, customer: null });
        }
        const tier = getTier(cfg, customer.points || 0);
        const nextTier = [...(cfg.accumulation.tiers||[])].sort((a,b)=>a.minPoints-b.minPoints).find(t => t.minPoints > (customer.points||0));
        return json(res, 200, { 
          enabled: cfg.accumulation?.enabled, 
          customer: { ...customer, tier, nextTier, pointsToNext: nextTier ? nextTier.minPoints - (customer.points||0) : 0 },
          config: { type: cfg.accumulation.type, redemption: cfg.accumulation.redemption, rewards: cfg.accumulation.rewards?.filter(r=>r.active) }
        });
      }
      // Get rewards list
      if (url.includes('/api/accumulation/rewards')) {
        return json(res, 200, { enabled: cfg.accumulation?.enabled, rewards: cfg.accumulation.rewards?.filter(r=>r.active) || [] });
      }
      // Get history
      if (url.includes('/api/accumulation/history')) {
        const dev = deviceId(req, res);
        const q = require('url').parse(req.url, true).query || {};
        const customers = await col('customers');
        const customer = await customers.findOne({ $or: [{ device: dev }, { whatsapp: String(q.whatsapp||'').replace(/\D/g, '') }] }) || await customers.findOne({ device: dev });
        if (!customer) return json(res, 200, { purchases: [], redemptions: [] });
        const purchases = await col('purchases');
        const redemptions = await col('redemptions');
        const pur = await purchases.find({ customerId: customer._id }).sort({ createdAt: -1 }).limit(50).toArray();
        const red = await redemptions.find({ customerId: customer._id }).sort({ createdAt: -1 }).limit(50).toArray();
        return json(res, 200, { purchases: pur, redemptions: red });
      }
    }
    
    // Admin endpoints
    if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
    
    if (req.method === 'GET') {
      const url = req.url || '';
      if (url.includes('/api/accumulation/customers')) {
        const customers = await col('customers');
        const items = await customers.find({}).sort({ createdAt: -1 }).limit(500).toArray();
        // attach tier
        const withTier = items.map(c => ({ ...c, tier: getTier(cfg, c.points || 0) }));
        return json(res, 200, { items: withTier });
      }
      if (url.includes('/api/accumulation/purchases')) {
        const purchases = await col('purchases');
        const items = await purchases.find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return json(res, 200, { items });
      }
      if (url.includes('/api/accumulation/redemptions')) {
        const redemptions = await col('redemptions');
        const items = await redemptions.find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return json(res, 200, { items });
      }
    }
    
    if (req.method === 'POST') {
      const url = req.url || '';
      const b = body(req);
      
      // Admin: register purchase
      if (url.includes('/api/accumulation/purchase')) {
        if (!cfg.accumulation?.enabled) return json(res, 400, { error: 'Sistema de acumulación desactivado' });
        const { amount, whatsapp, name, device, points: customPoints } = b;
        const amt = parseFloat(amount) || 0;
        if (amt < 0) return json(res, 400, { error: 'Monto inválido' });
        const customers = await col('customers');
        const dev = deviceId(req, res);
        const wp = whatsapp ? String(whatsapp).replace(/\D/g, '') : '';
        // find or create customer
        let customer = await customers.findOne({ $or: [{ device: dev }, { whatsapp: wp }] });
        if (!customer && wp) customer = await customers.findOne({ whatsapp: wp });
        if (!customer && device) customer = await customers.findOne({ device });
        if (!customer) {
          const resUp = await customers.findOneAndUpdate(
            { device: device || dev },
            { $setOnInsert: { createdAt: new Date(), name: name || '', whatsapp: wp, device: device || dev, points: 0, totalSpent: 0, purchasesCount: 0, rewardsClaimed: [] } },
            { upsert: true, returnDocument: 'after' }
          );
          customer = resUp;
        }
        // calculate points
        let pointsEarned = 0;
        const tier = getTier(cfg, customer.points || 0);
        const mult = tier.multiplier || 1.0;
        if (cfg.accumulation.type === 'amount') {
          pointsEarned = Math.floor(amt * (cfg.accumulation.pointsPerAmount || 1) * mult);
        } else if (cfg.accumulation.type === 'count') {
          pointsEarned = Math.floor((cfg.accumulation.pointsFixed || 1) * mult);
        } else {
          pointsEarned = Math.floor((customPoints || cfg.accumulation.pointsFixed || 0) * mult);
        }
        if (pointsEarned < 0) pointsEarned = 0;
        // update customer
        await customers.updateOne({ _id: customer._id }, { 
          $inc: { points: pointsEarned, totalSpent: amt, purchasesCount: 1 },
          $set: { lastPurchaseAt: new Date(), name: name || customer.name, whatsapp: wp || customer.whatsapp, device: customer.device || device || dev }
        });
        // record purchase
        const purchases = await col('purchases');
        await purchases.insertOne({
          customerId: customer._id,
          amount: amt,
          pointsEarned,
          device: customer.device || device || dev,
          whatsapp: wp || customer.whatsapp,
          name: name || customer.name,
          createdAt: new Date(),
          registeredBy: 'admin'
        });
        const updated = await customers.findOne({ _id: customer._id });
        return json(res, 200, { ok: true, pointsEarned, customer: { ...updated, tier: getTier(cfg, updated.points||0) } });
      }
      
      // Admin: redeem points for reward
      if (url.includes('/api/accumulation/redeem')) {
        if (!cfg.accumulation?.redemption?.enabled) return json(res, 400, { error: 'Canjes desactivados' });
        const { customerId, points, rewardId } = b;
        if (!ObjectId.isValid(String(customerId))) return json(res, 400, { error: 'Cliente inválido' });
        const customers = await col('customers');
        const customer = await customers.findOne({ _id: new ObjectId(String(customerId)) });
        if (!customer) return json(res, 404, { error: 'Cliente no encontrado' });
        const pts = parseInt(points) || 0;
        if (pts <= 0) return json(res, 400, { error: 'Puntos inválidos' });
        if ((customer.points || 0) < pts) return json(res, 400, { error: 'Puntos insuficientes' });
        if (cfg.accumulation.redemption.minPointsToRedeem && pts < cfg.accumulation.redemption.minPointsToRedeem && !rewardId) {
          return json(res, 400, { error: `Mínimo ${cfg.accumulation.redemption.minPointsToRedeem} puntos para canjear` });
        }
        await customers.updateOne({ _id: customer._id }, { $inc: { points: -pts } });
        const redemptions = await col('redemptions');
        const code = generateCode();
        await redemptions.insertOne({
          code,
          customerId: customer._id,
          points,
          rewardId: rewardId || null,
          amount: pts * (cfg.accumulation.redemption.pointsToCurrency || 1),
          status: 'pendiente',
          createdAt: new Date()
        });
        return json(res, 200, { ok: true, code, pointsDeducted: pts });
      }
      
      // Public: self service claim reward
      if (url.includes('/api/accumulation/claim-reward')) {
        const dev = deviceId(req, res);
        const { rewardId } = b;
        if (!rewardId) return json(res, 400, { error: 'Premio inválido' });
        const reward = (cfg.accumulation.rewards||[]).find(r => r.id === rewardId && r.active);
        if (!reward) return json(res, 404, { error: 'Premio no encontrado o inactivo' });
        const customers = await col('customers');
        const customer = await customers.findOne({ device: dev }) || await customers.findOne({ whatsapp: String(b.whatsapp||'').replace(/\D/g,'') });
        if (!customer) return json(res, 404, { error: 'Cliente no encontrado. Registrá tus compras primero.' });
        if ((customer.points||0) < (reward.threshold||0)) return json(res, 400, { error: 'Puntos insuficientes para este premio' });
        if ((customer.rewardsClaimed||[]).includes(rewardId)) return json(res, 400, { error: 'Ya reclamaste este premio' });
        await customers.updateOne({ _id: customer._id }, { $inc: { points: -(reward.threshold||0) }, $push: { rewardsClaimed: rewardId } });
        const redemptions = await col('redemptions');
        const code = generateCode();
        await redemptions.insertOne({
          code,
          customerId: customer._id,
          rewardId,
          reward,
          points: reward.threshold,
          status: 'pendiente',
          createdAt: new Date(),
          type: 'reward'
        });
        return json(res, 200, { ok: true, code, reward });
      }
    }
    
    if (req.method === 'PATCH') {
      const url = req.url || '';
      if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
      const b = body(req);
      if (url.includes('/api/accumulation/redemptions')) {
        const { id, status } = b;
        if (!ObjectId.isValid(String(id))) return json(res, 400, { error: 'ID inválido' });
        if (!['pendiente', 'canjeado', 'rechazado'].includes(status)) return json(res, 400, { error: 'Estado inválido' });
        const redemptions = await col('redemptions');
        await redemptions.updateOne({ _id: new ObjectId(String(id)) }, { $set: { status, updatedAt: new Date() } });
        return json(res, 200, { ok: true });
      }
    }
    
    return json(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'Error en sistema de acumulación' });
  }
};
