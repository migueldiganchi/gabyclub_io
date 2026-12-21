const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { json, body } = require('../lib/http');
const { isAdmin } = require('../lib/auth');
const { col, getConfig } = require('../lib/db');

function getPageParams(u, b) {
  const rawPage = Number(u.searchParams.get('page') ?? b.page ?? 1);
  const rawSize = Number(u.searchParams.get('pageSize') ?? b.pageSize ?? 30);
  const page = Math.max(1, Math.floor(rawPage) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.floor(rawSize) || 30));
  return { page, pageSize };
}

function paginate(list, page, pageSize) {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * pageSize;
  return { items: list.slice(offset, offset + pageSize), total, page: safePage, pageSize, totalPages };
}

function cleanPhone(p) {
  return String(p || '').replace(/\D/g, '');
}

function generateActivationCode() {
  const num = crypto.randomInt(1000, 10000);
  return `ACT-${num}`;
}

function generatePurchaseCode() {
  const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[crypto.randomInt(chars.length)];
  }
  return `CP-${rand}`;
}

function rewardsFor(cfg, count) {
  const acc = cfg.accumulation || {};
  const rules = (acc.simple || []).filter(r => r.reward).sort((a, b) => a.count - b.count);
  if (!acc.enabled || !rules.length) return { enabled: false, rules: [], count, earned: [], next: null };
  return {
    enabled: true, rules, count,
    earned: rules.filter(r => count >= r.count),
    next: rules.find(r => count < r.count) || null
  };
}

function newlyEarnedRewards(cfg, oldCount, newCount) {
  const acc = cfg.accumulation || {};
  if (!acc.enabled) return [];
  return (acc.simple || [])
    .filter(r => r.reward && r.count > oldCount && r.count <= newCount)
    .sort((a, b) => a.count - b.count);
}

function generateCardId(cfg) {
  const prefix = (cfg?.business?.cardPrefix || 'FAN').toString().trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'FAN';
  const num = crypto.randomInt(10000, 100000);
  return `${prefix}-${num}`;
}

module.exports = async (req, res) => {
  try {
    const cfg = await getConfig();
    const customers = await col('customers');
    const purchases = await col('purchases');
    const u = new URL(req.url, 'http://localhost');
    const b = body(req);
    const action = b.action || u.searchParams.get('action') || '';

    // ==========================================
    // PUBLIC CUSTOMER FLOWS
    // ==========================================

    // 1. Check if WhatsApp is registered
    if (action === 'check') {
      const rawWp = b.whatsapp || u.searchParams.get('whatsapp');
      const wp = cleanPhone(rawWp);
      if (!wp || wp.length < 6) {
        return json(res, 400, { error: 'Por favor ingresá un número de WhatsApp válido' });
      }

      const cust = await customers.findOne({ whatsapp: wp });
      if (!cust) {
        return json(res, 200, { exists: false });
      }

      const nowTime = Date.now();
      const expiresAt = cust.activationExpiresAt ? new Date(cust.activationExpiresAt).getTime() : 0;
      const isExpired = cust.status === 'pending' && expiresAt > 0 && nowTime > expiresAt;

      return json(res, 200, {
        exists: true,
        status: cust.status || 'pending',
        isExpired,
        customer: {
          _id: cust._id,
          name: cust.name,
          whatsapp: cust.whatsapp,
          status: cust.status,
          activationCode: cust.activationCode,
          activationExpiresAt: cust.activationExpiresAt,
          cardId: cust.cardId || null,
          purchasesCount: cust.purchasesCount || 0
        }
      });
    }

    // 2. Request new registration (generates temporary activation code)
    if (action === 'request-registration') {
      const rawWp = b.whatsapp;
      const wp = cleanPhone(rawWp);
      const name = (b.name || '').trim();

      if (!wp || wp.length < 6) {
        return json(res, 400, { error: 'Número de WhatsApp inválido (mínimo 6 dígitos)' });
      }
      if (!name || name.length < 2) {
        return json(res, 400, { error: 'Por favor ingresá tu nombre completo' });
      }

      // Check if already active
      let cust = await customers.findOne({ whatsapp: wp });
      if (cust && cust.status === 'active') {
        return json(res, 200, {
          ok: true,
          status: 'active',
          message: 'Tu cuenta ya está activa',
          customer: cust
        });
      }

      // Generate activation code and 15-minute expiration
      const code = generateActivationCode();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
      const cardId = cust?.cardId || generateCardId(cfg);

      const rawRef = b.referredBy || u.searchParams.get('ref') || '';
      const refClean = cleanPhone(rawRef);
      const refAlias = String(rawRef).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      let referrerWp = cust?.referredBy || null;
      let referrerName = cust?.referrerName || null;
      if (!referrerWp && (refClean || rawRef)) {
        const refMatch = await customers.findOne({
          $or: [
            ...(refClean ? [{ whatsapp: refClean }] : []),
            ...(refAlias ? [{ referralAlias: refAlias }] : []),
            ...(rawRef ? [{ cardId: String(rawRef).trim().toUpperCase() }] : [])
          ]
        });
        if (refMatch && refMatch.whatsapp !== wp) {
          referrerWp = refMatch.whatsapp;
          referrerName = refMatch.name || refMatch.referralAlias || refMatch.whatsapp;
        }
      }

      const docData = {
        name,
        whatsapp: wp,
        status: 'pending',
        activationCode: code,
        activationExpiresAt: expiresAt,
        cardId,
        referredBy: referrerWp,
        referrerName,
        updatedAt: new Date(),
        purchasesCount: cust?.purchasesCount || 0,
        totalSpent: cust?.totalSpent || 0
      };

      if (cust) {
        await customers.updateOne({ _id: cust._id }, { $set: docData });
        cust = { ...cust, ...docData };
      } else {
        docData.createdAt = new Date();
        const insertRes = await customers.insertOne(docData);
        cust = { _id: insertRes.insertedId, ...docData };
      }

      return json(res, 200, {
        ok: true,
        status: 'pending',
        code: cust.activationCode,
        expiresAt: cust.activationExpiresAt,
        customer: {
          _id: cust._id,
          name: cust.name,
          whatsapp: cust.whatsapp,
          status: cust.status,
          activationCode: cust.activationCode,
          activationExpiresAt: cust.activationExpiresAt,
          cardId: cust.cardId
        }
      });
    }

    // 3. Real-time Status polling for customer waiting screen
    if (action === 'status') {
      const rawWp = b.whatsapp || u.searchParams.get('whatsapp');
      const wp = cleanPhone(rawWp);
      if (!wp) return json(res, 400, { error: 'WhatsApp requerido' });

      const cust = await customers.findOne({ whatsapp: wp });
      if (!cust) return json(res, 200, { status: 'not_found' });

      const nowTime = Date.now();
      const expTime = cust.activationExpiresAt ? new Date(cust.activationExpiresAt).getTime() : 0;
      const isExpired = cust.status === 'pending' && expTime > 0 && nowTime > expTime;

      // If active, also fetch purchases
      let purList = [];
      let rewardAlerts = [];
      if (cust.status === 'active') {
        purList = await purchases.find({ whatsapp: wp }).sort({ date: -1, createdAt: -1 }).limit(100).toArray();
        rewardAlerts = await (await col('notifications'))
          .find({ whatsapp: wp, customerSeen: false })
          .sort({ createdAt: -1 })
          .toArray();
      }

      return json(res, 200, {
        status: cust.status,
        isExpired,
        customer: {
          _id: cust._id,
          name: cust.name,
          whatsapp: cust.whatsapp,
          status: cust.status,
          activationCode: cust.activationCode,
          activationExpiresAt: cust.activationExpiresAt,
          cardId: cust.cardId,
          purchasesCount: purList.length,
          totalSpent: cust.totalSpent || 0,
          activatedAt: cust.activatedAt || null
        },
        purchases: purList,
        rewards: rewardsFor(cfg, purList.length),
        rewardNotifications: rewardAlerts
      });
    }

    // 4. Customer Portal (purchases, card, status)
    if (action === 'portal') {
      const rawWp = b.whatsapp || u.searchParams.get('whatsapp');
      const wp = cleanPhone(rawWp);
      if (!wp) return json(res, 400, { error: 'WhatsApp requerido' });

      const cust = await customers.findOne({ whatsapp: wp });
      if (!cust) {
        return json(res, 404, { error: 'Cliente no encontrado' });
      }

      const purList = await purchases.find({ whatsapp: wp }).sort({ date: -1, createdAt: -1 }).limit(100).toArray();
      const rewardAlerts = await (await col('notifications'))
        .find({ whatsapp: wp, customerSeen: false })
        .sort({ createdAt: -1 })
        .toArray();

      const myReferrals = await customers.find({ referredBy: wp }).sort({ createdAt: -1 }).toArray();
      const refCfg = cfg.accumulation?.referrals || {};
      const referralStats = {
        enabled: refCfg.enabled !== false,
        code: cust.cardId || wp,
        phone: wp,
        alias: cust.referralAlias || null,
        rewardText: refCfg.rewardText || '+1 Compra bonificada por cada amigo activado',
        friendBenefit: refCfg.friendBenefit || 'Tiro bonificado en ruleta de bienvenida',
        totalInvited: myReferrals.length,
        activatedCount: myReferrals.filter(r => r.status === 'active').length,
        items: myReferrals.map(r => ({
          name: r.name || 'Amigo invitado',
          status: r.status,
          date: r.createdAt ? new Date(r.createdAt).toLocaleDateString('es-AR') : 'Reciente'
        }))
      };

      return json(res, 200, {
        rewards: rewardsFor(cfg, purList.length),
        customer: {
          _id: cust._id,
          name: cust.name,
          whatsapp: cust.whatsapp,
          status: cust.status,
          cardId: cust.cardId || generateCardId(cfg),
          referralAlias: cust.referralAlias || null,
          totalSpent: cust.totalSpent || 0,
          purchasesCount: purList.length,
          createdAt: cust.createdAt
        },
        purchases: purList,
        rewardNotifications: rewardAlerts,
        referrals: referralStats
      });
    }

    // 4.b Customer marks reward notifications as seen
    if (action === 'customer-see-reward') {
      const wp = cleanPhone(b.whatsapp || u.searchParams.get('whatsapp'));
      if (!wp) return json(res, 400, { error: 'WhatsApp requerido' });
      const ids = Array.isArray(b.ids) ? b.ids : [];
      const notifications = await col('notifications');
      let list = [];
      if (ids.length) {
        list = ids.filter(id => ObjectId.isValid(String(id)));
      } else {
        list = (await notifications.find({ whatsapp: wp, customerSeen: false }).toArray()).map(n => n._id);
      }
      for (const id of list) {
        await notifications.updateOne(
          { _id: ObjectId.isValid(String(id)) ? new ObjectId(String(id)) : id },
          { $set: { customerSeen: true, customerSeenAt: new Date() } }
        );
      }
      return json(res, 200, { ok: true });
    }

    // 4.c Check Referral Alias (Real-time DB validation)
    if (action === 'check-referral-alias') {
      const rawAlias = b.alias || u.searchParams.get('alias') || '';
      const cleanAlias = String(rawAlias).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      const rawWp = b.whatsapp || u.searchParams.get('whatsapp') || '';
      const wp = cleanPhone(rawWp);

      if (!cleanAlias) {
        return json(res, 200, { available: false, reason: 'Ingresá un apodo' });
      }
      if (cleanAlias.length < 3) {
        return json(res, 200, { available: false, reason: 'Mínimo 3 caracteres', formattedAlias: cleanAlias });
      }
      if (cleanAlias.length > 20) {
        return json(res, 200, { available: false, reason: 'Máximo 20 caracteres', formattedAlias: cleanAlias });
      }
      const reserved = ['admin', 'ruleta', 'compras', 'login', 'api', 'club10', 'config', 'io', 'root', 'null', 'undefined'];
      if (reserved.includes(cleanAlias)) {
        return json(res, 200, { available: false, reason: 'Este apodo está reservado', formattedAlias: cleanAlias });
      }

      const existing = await customers.findOne({ referralAlias: cleanAlias });
      if (existing) {
        if (wp && existing.whatsapp === wp) {
          return json(res, 200, { available: true, isCurrent: true, formattedAlias: cleanAlias, message: 'Es tu apodo actual' });
        }
        return json(res, 200, { available: false, reason: 'Ya está en uso por otro cliente', formattedAlias: cleanAlias });
      }

      return json(res, 200, { available: true, formattedAlias: cleanAlias, message: '¡Apodo disponible!' });
    }

    // 4.d Save Referral Alias
    if (action === 'save-referral-alias') {
      const rawWp = b.whatsapp || u.searchParams.get('whatsapp') || '';
      const wp = cleanPhone(rawWp);
      if (!wp) return json(res, 400, { error: 'WhatsApp requerido' });

      const cust = await customers.findOne({ whatsapp: wp });
      if (!cust) return json(res, 404, { error: 'Cliente no encontrado' });

      const rawAlias = b.alias || u.searchParams.get('alias') || '';
      const cleanAlias = String(rawAlias).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');

      if (!cleanAlias || cleanAlias.length < 3 || cleanAlias.length > 20) {
        return json(res, 400, { error: 'El apodo debe tener entre 3 y 20 caracteres alfanuméricos' });
      }
      const reserved = ['admin', 'ruleta', 'compras', 'login', 'api', 'club10', 'config', 'io', 'root', 'null', 'undefined'];
      if (reserved.includes(cleanAlias)) {
        return json(res, 400, { error: 'Este apodo está reservado' });
      }

      const existing = await customers.findOne({ referralAlias: cleanAlias });
      if (existing && existing.whatsapp !== wp) {
        return json(res, 400, { error: 'Ese apodo ya está en uso por otro cliente' });
      }

      await customers.updateOne({ _id: cust._id }, { $set: { referralAlias: cleanAlias, updatedAt: new Date() } });
      return json(res, 200, { ok: true, alias: cleanAlias, message: '¡Apodo personalizado guardado con éxito!' });
    }

    // ==========================================
    // ADMIN ENDPOINTS (Require Admin)
    // ==========================================
    if (!isAdmin(req)) {
      return json(res, 401, { error: 'No autorizado' });
    }

    // 5. Admin Dashboard / Notifications Summary
    if (action === 'admin-summary' || action === 'admin-pending') {
      const allPending = await customers.find({ status: 'pending' }).sort({ updatedAt: -1, createdAt: -1 }).toArray();
      const nowTime = Date.now();

      // Annotate with time remaining & active state
      const annotated = allPending.map(p => {
        const exp = p.activationExpiresAt ? new Date(p.activationExpiresAt).getTime() : 0;
        const remainingMs = Math.max(0, exp - nowTime);
        return {
          ...p,
          remainingSeconds: Math.floor(remainingMs / 1000),
          isExpired: remainingMs <= 0
        };
      });

      const activePending = annotated.filter(p => !p.isExpired);
      const { page, pageSize } = getPageParams(u, b);
      const paged = paginate(activePending, page, pageSize);
      const allActive = await customers.find({ status: 'active' }).toArray();
      const allPurchases = await purchases.find({}).sort({ createdAt: -1 }).limit(20).toArray();
      const rewardAlerts = await (await col('notifications'))
        .find({ adminSeen: false })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray();

      return json(res, 200, {
        pendingCount: activePending.length,
        totalPendingCount: allPending.length,
        pending: paged.items,
        pendingPage: paged.page,
        pendingPageSize: paged.pageSize,
        pendingTotalPages: paged.totalPages,
        activeCustomersCount: allActive.length,
        totalPurchasesCount: allPurchases.length,
        recentPurchases: allPurchases,
        rewardNotifications: rewardAlerts,
        rewardNotificationsCount: rewardAlerts.length
      });
    }

    // 5.b Admin marks reward notifications as seen
    if (action === 'admin-see-rewards') {
      const ids = Array.isArray(b.ids) ? b.ids : [];
      const notifications = await col('notifications');
      let list = [];
      if (ids.length) {
        list = ids.filter(id => ObjectId.isValid(String(id)));
      } else {
        list = (await notifications.find({ adminSeen: false }).toArray()).map(n => n._id);
      }
      for (const id of list) {
        await notifications.updateOne(
          { _id: ObjectId.isValid(String(id)) ? new ObjectId(String(id)) : id },
          { $set: { adminSeen: true, adminSeenAt: new Date() } }
        );
      }
      return json(res, 200, { ok: true });
    }

    // 6. Admin 1-Click Activation ("Dar de alta")
    if (action === 'admin-activate') {
      const targetId = b.customerId ? String(b.customerId) : null;
      const targetOid = targetId && ObjectId.isValid(targetId) ? new ObjectId(targetId) : null;
      const targetWp = b.whatsapp ? cleanPhone(b.whatsapp) : null;
      const targetCode = b.code ? String(b.code).trim().toUpperCase() : null;

      let cust = null;
      if (targetOid) cust = await customers.findOne({ _id: targetOid });
      if (!cust && targetWp) cust = await customers.findOne({ whatsapp: targetWp });
      if (!cust && targetCode) cust = await customers.findOne({ activationCode: targetCode });

      if (!cust) {
        return json(res, 404, { error: 'Cliente no encontrado para dar de alta' });
      }

      const cardId = cust.cardId || generateCardId(cfg);
      const updateData = {
        status: 'active',
        activatedAt: new Date(),
        cardId
      };

      // Check if this new customer was invited by someone and reward the referrer
      let referralMsg = '';
      if (cust.referredBy && !cust.referralProcessed) {
        const referrer = await customers.findOne({ whatsapp: cust.referredBy });
        if (referrer) {
          const refCfg = cfg.accumulation?.referrals || {};
          const rewardType = refCfg.rewardType || 'purchase_bonus';
          if (rewardType === 'purchase_bonus') {
            const bonusPurchase = {
              customerId: String(referrer._id),
              whatsapp: referrer.whatsapp,
              code: generatePurchaseCode(),
              amount: 0,
              detail: `🎁 Premio Referido: Invitó a ${cust.name || cust.whatsapp}`,
              isBonus: true,
              referralBonus: true,
              referredUser: cust.name || cust.whatsapp,
              createdAt: new Date(),
              date: new Date().toLocaleDateString('es-AR')
            };
            await purchases.insertOne(bonusPurchase);
            await customers.updateOne({ _id: referrer._id }, { $inc: { purchasesCount: 1, referralCount: 1 } });
          } else {
            await customers.updateOne({ _id: referrer._id }, { $inc: { referralCount: 1 } });
          }
          updateData.referralProcessed = true;
          referralMsg = ` · ¡Premio de referido acreditado a ${referrer.name || referrer.whatsapp}!`;
        }
      }

      await customers.updateOne({ _id: cust._id }, { $set: updateData });
      cust = { ...cust, ...updateData };

      return json(res, 200, {
        ok: true,
        message: `Cliente ${cust.name || cust.whatsapp} dado de alta exitosamente${referralMsg}`,
        customer: cust
      });
    }

    // 7. Admin Register Purchase ("Registrar compra")
    if (action === 'admin-register-purchase') {
      const rawWp = b.whatsapp;
      const wp = cleanPhone(rawWp);
      const customerId = b.customerId ? String(b.customerId) : null;
      const customerOid = customerId && ObjectId.isValid(customerId) ? new ObjectId(customerId) : null;
      let date = (b.date || '').trim();
      const detail = (b.detail || '').trim();
      const amount = b.amount !== undefined && b.amount !== '' ? Number(b.amount) : null;

      // Date is mandatory
      if (!date) {
        // Default to current date/time in local format if blank
        // Server runs in UTC on Vercel; store the local time of the offices (Fuensalida, Toledo, España)
        date = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 16);
      }

      // Find customer
      let cust = null;
      if (customerOid) cust = await customers.findOne({ _id: customerOid });
      if (!cust && wp) cust = await customers.findOne({ whatsapp: wp });

      if (!cust) {
        if (!wp) {
          return json(res, 400, { error: 'Se requiere indicar el cliente o su número de WhatsApp' });
        }
        // If customer doesn't exist yet, automatically create as active!
        const autoName = (b.name || '').trim() || 'Cliente Mostrador';
        const docData = {
          name: autoName,
          whatsapp: wp,
          status: 'active',
          activatedAt: new Date(),
          cardId: generateCardId(cfg),
          purchasesCount: 0,
          totalSpent: 0,
          createdAt: new Date()
        };
        const ins = await customers.insertOne(docData);
        cust = { _id: ins.insertedId, ...docData };
      }

      // Ensure customer is active if registering purchase
      if (cust.status !== 'active') {
        await customers.updateOne({ _id: cust._id }, { $set: { status: 'active', activatedAt: new Date() } });
        cust.status = 'active';
      }

      // Generate unique purchase code
      const purchaseCode = generatePurchaseCode();
      const priorCount = (await purchases.find({ whatsapp: cust.whatsapp }).toArray()).length;
      const purchaseDoc = {
        code: purchaseCode,
        customerId: cust._id,
        whatsapp: cust.whatsapp,
        name: cust.name,
        date, // Mandatory field
        detail: detail || 'Compra en local', // Optional
        amount: amount !== null && !isNaN(amount) ? amount : null, // Optional
        createdAt: new Date()
      };

      const insPur = await purchases.insertOne(purchaseDoc);
      purchaseDoc._id = insPur.insertedId;

      // Update customer counters
      const incTotal = amount && !isNaN(amount) ? amount : 0;
      await customers.updateOne({ _id: cust._id }, {
        $inc: { purchasesCount: 1, totalSpent: incTotal },
        $set: { lastPurchaseDate: date, lastPurchaseCode: purchaseCode }
      });

      // Create notifications for newly reached purchase-count rewards
      const unlockedRewards = newlyEarnedRewards(cfg, priorCount, priorCount + 1);
      if (unlockedRewards.length) {
        const notifications = await col('notifications');
        for (const rule of unlockedRewards) {
          await notifications.insertOne({
            type: 'purchase-reward',
            customerId: cust._id,
            whatsapp: cust.whatsapp,
            name: cust.name,
            count: rule.count,
            icon: rule.icon || '🎁',
            reward: rule.reward,
            purchaseCode,
            createdAt: new Date(),
            customerSeen: false,
            adminSeen: false
          });
        }
      }

      return json(res, 200, {
        ok: true,
        message: 'Compra registrada con éxito',
        purchase: purchaseDoc,
        unlockedRewards,
        customer: {
          ...cust,
          purchasesCount: (cust.purchasesCount || 0) + 1,
          totalSpent: (cust.totalSpent || 0) + incTotal
        }
      });
    }

    // 8. Admin List All Customers (with search & filter)
    if (action === 'admin-list-customers') {
      const q = (u.searchParams.get('q') || b.q || '').trim().toLowerCase();
      const filterStatus = u.searchParams.get('status') || b.status || 'all';

      let list = await customers.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();

      if (filterStatus === 'pending') {
        list = list.filter(c => c.status === 'pending');
      } else if (filterStatus === 'active') {
        list = list.filter(c => c.status === 'active');
      }

      if (q) {
        list = list.filter(c =>
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.whatsapp || '').includes(q) ||
          String(c.activationCode || '').toLowerCase().includes(q) ||
          String(c.cardId || '').toLowerCase().includes(q)
        );
      }

      const { page, pageSize } = getPageParams(u, b);
      const paged = paginate(list, page, pageSize);

      // Annotate each customer with their real purchases
      const allPur = await purchases.find({}).toArray();
      const purByWp = new Map();
      allPur.forEach(p => {
        const wp = p.whatsapp;
        if (!purByWp.has(wp)) purByWp.set(wp, []);
        purByWp.get(wp).push(p);
      });

      const annotated = paged.items.map(c => {
        const cPurchases = purByWp.get(c.whatsapp) || [];
        const isExp = c.status === 'pending' && c.activationExpiresAt && (Date.now() > new Date(c.activationExpiresAt).getTime());
        return {
          ...c,
          purchasesCount: cPurchases.length,
          purchases: cPurchases,
          isExpired: isExp
        };
      });

      return json(res, 200, { ...paged, items: annotated });
    }

    // 9. Admin List All Purchases
    if (action === 'admin-list-purchases') {
      const q = (u.searchParams.get('q') || b.q || '').trim().toLowerCase();
      const filterStatus = u.searchParams.get('status') || b.status || 'all';
      let list = await purchases.find({}).sort({ date: -1, createdAt: -1 }).toArray();

      if (filterStatus === 'active' || filterStatus === 'pending') {
        const allCust = await customers.find({}).toArray();
        const statusByWp = new Map();
        allCust.forEach(c => {
          const wp = String(c.whatsapp || '').replace(/\D/g, '');
          if (wp) statusByWp.set(wp, c.status);
        });
        list = list.filter(p => statusByWp.get(String(p.whatsapp || '').replace(/\D/g, '')) === filterStatus);
      }

      if (q) {
        list = list.filter(p =>
          String(p.code || '').toLowerCase().includes(q) ||
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.whatsapp || '').includes(q) ||
          String(p.detail || '').toLowerCase().includes(q)
        );
      }

      const { page, pageSize } = getPageParams(u, b);
      return json(res, 200, paginate(list, page, pageSize));
    }

    // 10. Admin Delete Purchase
    if (action === 'admin-delete-purchase') {
      const rawId = b.id || u.searchParams.get('id');
      const id = rawId && ObjectId.isValid(String(rawId)) ? new ObjectId(String(rawId)) : null;
      const code = b.code || u.searchParams.get('code');
      let pur = id ? await purchases.findOne({ _id: id }) : null;
      if (!pur && code) pur = await purchases.findOne({ code });
      if (!pur) return json(res, 404, { error: 'Compra no encontrada' });

      await purchases.deleteOne({ _id: pur._id });

      // Decrement customer count
      if (pur.whatsapp) {
        await customers.updateOne({ whatsapp: pur.whatsapp }, {
          $inc: { purchasesCount: -1, totalSpent: -(pur.amount || 0) }
        });
      }

      return json(res, 200, { ok: true, message: 'Compra eliminada' });
    }

    // 11. Admin List Referrals & Program Overview
    if (action === 'admin-list-referrals') {
      if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
      const refList = await customers.find({ referredBy: { $exists: true, $ne: null } }).sort({ createdAt: -1 }).toArray();
      const items = refList.map(r => ({
        _id: r._id,
        referredName: r.name || 'Cliente invitado',
        referredWhatsapp: r.whatsapp,
        referrerWhatsapp: r.referredBy,
        referrerName: r.referrerName || r.referredBy,
        status: r.status,
        referralProcessed: !!r.referralProcessed,
        cardId: r.cardId,
        createdAt: r.createdAt
      }));

      // Group totals by referrer
      const referrersMap = new Map();
      items.forEach(it => {
        const key = it.referrerWhatsapp;
        if (!referrersMap.has(key)) {
          referrersMap.set(key, { referrerName: it.referrerName, referrerWhatsapp: key, total: 0, active: 0 });
        }
        const refStat = referrersMap.get(key);
        refStat.total++;
        if (it.status === 'active') refStat.active++;
      });

      return json(res, 200, {
        ok: true,
        items,
        topReferrers: Array.from(referrersMap.values()).sort((a, b) => b.total - a.total),
        totalReferrals: items.length,
        activeReferrals: items.filter(x => x.status === 'active').length,
        config: cfg.accumulation?.referrals || {}
      });
    }

    // 12. Admin Manual Referral Reward Credit
    if (action === 'admin-credit-referral') {
      if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
      const rawWp = b.whatsapp;
      const wp = cleanPhone(rawWp);
      const referrer = await customers.findOne({ whatsapp: wp });
      if (!referrer) return json(res, 404, { error: 'Cliente referente no encontrado' });

      const bonusPurchase = {
        customerId: String(referrer._id),
        whatsapp: referrer.whatsapp,
        code: generatePurchaseCode(),
        amount: 0,
        detail: b.detail ? String(b.detail).trim() : `🎁 Premio manual por referidos`,
        isBonus: true,
        referralBonus: true,
        createdAt: new Date(),
        date: new Date().toLocaleDateString('es-AR')
      };
      await purchases.insertOne(bonusPurchase);
      await customers.updateOne({ _id: referrer._id }, { $inc: { purchasesCount: 1 } });

      return json(res, 200, {
        ok: true,
        message: `Premio de referido acreditado a ${referrer.name || referrer.whatsapp}`,
        purchase: bonusPurchase
      });
    }

    return json(res, 400, { error: 'Acción no reconocida' });
  } catch (err) {
    console.error('Error in /api/compras:', err);
    return json(res, 500, { error: 'Error del servidor: ' + (err.message || err) });
  }
};
