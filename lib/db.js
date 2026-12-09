const { MongoClient, ObjectId } = require('mongodb');
const { DEFAULTS, merge } = require('./config');
const ID = 'club10-001';
const LEGACY_ID = 'drugstore-baltazar-001';

// In-memory mock database store (used when MONGODB_URI is not set or DB is unavailable)
const memStore = {
  config: new Map([[ID, { _id: ID, ...DEFAULTS }]]),
  spins: [],
  claims: [],
  customers: [],      // Clientes con puntos acumulados
  purchases: [],      // Historial de compras
  redemptions: [],     // Historial de canjes de puntos
  qrPurchases: [],     // Compras por QR pendientes/activas
  notifications: []    // Notificaciones internas (premios por compras, etc.)
};

class MockCollection {
  constructor(name) {
    this.name = name;
  }

  async findOne(query) {
    if (this.name === 'config') {
      const doc = memStore.config.get(query._id);
      return doc ? JSON.parse(JSON.stringify(doc)) : null;
    }
    if (this.name === 'claims') {
      const doc = memStore.claims.find(c => {
        if (query.code && c.code !== query.code) return false;
        if (query._id && String(c._id) !== String(query._id)) return false;
        return true;
      });
      return doc ? JSON.parse(JSON.stringify(doc)) : null;
    }
    if (this.name === 'spins') {
      const doc = memStore.spins.find(s => {
        if (query.device && s.device !== query.device) return false;
        if (query._id && String(s._id) !== String(query._id)) return false;
        return true;
      });
      return doc ? JSON.parse(JSON.stringify(doc)) : null;
    }
    if (this.name === 'customers') {
      const doc = memStore.customers.find(c => {
        if (query._id && String(c._id) !== String(query._id)) return false;
        if (query.whatsapp && c.whatsapp !== String(query.whatsapp).replace(/\D/g, '')) return false;
        if (query.activationCode && c.activationCode !== query.activationCode) return false;
        if (query.referralAlias !== undefined && c.referralAlias !== query.referralAlias) return false;
        if (query.cardId !== undefined && c.cardId !== query.cardId) return false;
        if (query.referredBy !== undefined && c.referredBy !== query.referredBy) return false;
        if (query.device && c.device !== query.device) return false;
        if (query.status && c.status !== query.status) return false;
        if (query.$or && Array.isArray(query.$or)) {
          return query.$or.some(orq => {
            if (orq.device && c.device === orq.device) return true;
            if (orq.whatsapp && c.whatsapp === String(orq.whatsapp).replace(/\D/g, '')) return true;
            if (orq.activationCode && c.activationCode === orq.activationCode) return true;
            if (orq.referralAlias !== undefined && c.referralAlias === orq.referralAlias) return true;
            if (orq.cardId !== undefined && c.cardId === orq.cardId) return true;
            return false;
          });
        }
        return true;
      });
      return doc ? JSON.parse(JSON.stringify(doc)) : null;
    }
    if (this.name === 'purchases') {
      const doc = memStore.purchases.find(p => {
        if (query._id && String(p._id) !== String(query._id)) return false;
        if (query.code && p.code !== query.code) return false;
        if (query.customerId && String(p.customerId) !== String(query.customerId)) return false;
        if (query.whatsapp && p.whatsapp !== String(query.whatsapp).replace(/\D/g, '')) return false;
        return true;
      });
      return doc ? JSON.parse(JSON.stringify(doc)) : null;
    }
    return null;
  }

  async replaceOne(query, doc, opts) {
    if (this.name === 'config') {
      memStore.config.set(query._id, JSON.parse(JSON.stringify(doc)));
      return { acknowledged: true };
    }
    return { acknowledged: true };
  }

  async deleteOne(query) {
    if (this.name === 'config') {
      memStore.config.delete(query._id);
      return { deletedCount: 1 };
    }
    if (this.name === 'spins') {
      const idx = memStore.spins.findIndex(s => String(s._id) === String(query._id));
      if (idx !== -1) {
        memStore.spins.splice(idx, 1);
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    }
    if (this.name === 'customers') {
      const idx = memStore.customers.findIndex(c => (query._id && String(c._id) === String(query._id)) || (query.whatsapp && c.whatsapp === String(query.whatsapp).replace(/\D/g, '')));
      if (idx !== -1) {
        memStore.customers.splice(idx, 1);
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    }
    if (this.name === 'purchases') {
      const idx = memStore.purchases.findIndex(p => (query._id && String(p._id) === String(query._id)) || (query.code && p.code === query.code));
      if (idx !== -1) {
        memStore.purchases.splice(idx, 1);
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    }
    return { deletedCount: 0 };
  }

  async insertOne(doc) {
    const item = { ...doc };
    if (!item._id) {
      item._id = new ObjectId();
    }
    if (this.name === 'spins') {
      memStore.spins.push(item);
    } else if (this.name === 'claims') {
      memStore.claims.push(item);
    } else if (this.name === 'customers') {
      memStore.customers.push(item);
    } else if (this.name === 'purchases') {
      memStore.purchases.push(item);
    } else if (this.name === 'redemptions') {
      memStore.redemptions.push(item);
    } else if (this.name === 'notifications') {
      memStore.notifications.push(item);
    }
    return { insertedId: item._id };
  }

  find(query = {}) {
    const name = this.name;
    let list = [];
    if (name === 'spins') {
      list = memStore.spins.filter(s => {
        if (query.device && s.device !== query.device) return false;
        if (query.at && query.at.$gte) {
          const sTime = s.at instanceof Date ? s.at.getTime() : new Date(s.at).getTime();
          const qTime = query.at.$gte instanceof Date ? query.at.$gte.getTime() : new Date(query.at.$gte).getTime();
          if (sTime < qTime) return false;
        }
        return true;
      });
    } else if (name === 'claims') {
      list = [...memStore.claims];
    } else if (name === 'customers') {
      list = memStore.customers.filter(c => {
        if (query.device && c.device !== query.device) return false;
        if (query.status && c.status !== query.status) return false;
        if (query.whatsapp && c.whatsapp !== String(query.whatsapp).replace(/\D/g, '')) return false;
        if (query.referralAlias !== undefined && c.referralAlias !== query.referralAlias) return false;
        if (query.cardId !== undefined && c.cardId !== query.cardId) return false;
        if (query.referredBy !== undefined) {
          if (query.referredBy && typeof query.referredBy === 'object') {
            if (query.referredBy.$exists === true && c.referredBy === undefined) return false;
            if ('$ne' in query.referredBy && c.referredBy === query.referredBy.$ne) return false;
          } else if (c.referredBy !== query.referredBy) {
            return false;
          }
        }
        if (query.$or && Array.isArray(query.$or)) {
          const ok = query.$or.some(orq => {
            if (orq.device && c.device === orq.device) return true;
            if (orq.whatsapp && c.whatsapp === String(orq.whatsapp).replace(/\D/g, '')) return true;
            if (orq.referralAlias !== undefined && c.referralAlias === orq.referralAlias) return true;
            if (orq.cardId !== undefined && c.cardId === orq.cardId) return true;
            return false;
          });
          if (!ok) return false;
        }
        return true;
      });
    } else if (name === 'purchases') {
      list = memStore.purchases.filter(p => {
        if (query.customerId && String(p.customerId) !== String(query.customerId)) return false;
        if (query.whatsapp && p.whatsapp !== String(query.whatsapp).replace(/\D/g, '')) return false;
        if (query.device && p.device !== query.device) return false;
        return true;
      });
    } else if (name === 'redemptions') {
      list = memStore.redemptions.filter(r => {
        if (query.customerId && String(r.customerId) !== String(query.customerId)) return false;
        if (query.status && r.status !== query.status) return false;
        return true;
      });
    } else if (name === 'qrPurchases') {
      list = memStore.qrPurchases.filter(qr => {
        if (query.device && qr.device !== query.device) return false;
        if (query.customerId && String(qr.customerId) !== String(query.customerId)) return false;
        if (query.status && qr.status !== query.status) return false;
        return true;
      });
    } else if (name === 'notifications') {
      list = memStore.notifications.filter(n => {
        if (query._id && String(n._id) !== String(query._id)) return false;
        if (query.type && n.type !== query.type) return false;
        if (query.whatsapp && String(n.whatsapp) !== String(query.whatsapp).replace(/\D/g, '')) return false;
        if (query.adminSeen !== undefined && Boolean(n.adminSeen) !== Boolean(query.adminSeen)) return false;
        if (query.customerSeen !== undefined && Boolean(n.customerSeen) !== Boolean(query.customerSeen)) return false;
        return true;
      });
    }

    return {
      sort(sortObj) {
        if (sortObj && typeof sortObj === 'object') {
          const entries = Object.entries(sortObj);
          list.sort((a, b) => {
            for (const [key, dir] of entries) {
              const av = a[key], bv = b[key];
              const at = (key === 'at' || key === 'createdAt' || key === 'updatedAt' || av instanceof Date)
                ? (av ? new Date(av).getTime() : 0)
                : String(av ?? '');
              const bt = (key === 'at' || key === 'createdAt' || key === 'updatedAt' || bv instanceof Date)
                ? (bv ? new Date(bv).getTime() : 0)
                : String(bv ?? '');
              if (at < bt) return -1 * dir;
              if (at > bt) return 1 * dir;
            }
            return 0;
          });
        }
        return this;
      },
      limit(n) {
        list = list.slice(0, n);
        return this;
      },
      toArray: async () => JSON.parse(JSON.stringify(list))
    };
  }

  async countDocuments(query = {}) {
    let list = [];
    if (this.name === 'spins') {
      list = memStore.spins.filter(s => {
        if (query.device && s.device !== query.device) return false;
        if (query.at && query.at.$gte) {
          const sTime = s.at instanceof Date ? s.at.getTime() : new Date(s.at).getTime();
          const qTime = query.at.$gte instanceof Date ? query.at.$gte.getTime() : new Date(query.at.$gte).getTime();
          if (sTime < qTime) return false;
        }
        return true;
      });
    }
    return list.length;
  }

  async updateOne(filter, update) {
    if (this.name === 'config') return this._cfgUpdate(filter, update, false);
    if (this.name === 'claims') {
      const targetId = filter._id ? String(filter._id) : null;
      const doc = memStore.claims.find(c => targetId && String(c._id) === targetId);
      if (doc && update && update.$set) {
        Object.assign(doc, update.$set);
        return { modifiedCount: 1 };
      }
    }
    if (this.name === 'qrPurchases') {
      const doc = memStore.qrPurchases.find(qr => {
        if (filter._id && String(qr._id) === String(filter._id)) return true;
        if (filter.code && qr.code === filter.code) return true;
        return false;
      });
      if (doc && update) {
        if (update.$set) Object.assign(doc, update.$set);
        if (update.$inc) {
          for (const k in update.$inc) doc[k] = (doc[k] || 0) + update.$inc[k];
        }
        return { modifiedCount: 1 };
      }
      return { modifiedCount: 0 };
    }
    if (this.name === 'customers') {
      const doc = memStore.customers.find(c => {
        if (filter._id && String(c._id) === String(filter._id)) return true;
        if (filter.device && c.device === filter.device) return true;
        if (filter.whatsapp && c.whatsapp === String(filter.whatsapp).replace(/\D/g, '')) return true;
        if (filter.$or && Array.isArray(filter.$or)) {
          return filter.$or.some(orq => {
            if (orq.device && c.device === orq.device) return true;
            if (orq.whatsapp && c.whatsapp === String(orq.whatsapp).replace(/\D/g, '')) return true;
            return false;
          });
        }
        return false;
      });
      if (doc && update) {
        if (update.$set) Object.assign(doc, update.$set);
        if (update.$inc) {
          for (const k in update.$inc) doc[k] = (doc[k] || 0) + update.$inc[k];
        }
        if (update.$push) {
          for (const k in update.$push) {
            if (!Array.isArray(doc[k])) doc[k] = [];
            doc[k].push(update.$push[k]);
          }
        }
        return { modifiedCount: 1 };
      }
      return { modifiedCount: 0 };
    }
    if (this.name === 'purchases') {
      const targetId = filter._id ? String(filter._id) : null;
      const doc = memStore.purchases.find(p => targetId && String(p._id) === targetId);
      if (doc && update && update.$set) {
        Object.assign(doc, update.$set);
        return { modifiedCount: 1 };
      }
    }
    if (this.name === 'redemptions') {
      const targetId = filter._id ? String(filter._id) : null;
      const doc = memStore.redemptions.find(r => targetId && String(r._id) === targetId);
      if (doc && update && update.$set) {
        Object.assign(doc, update.$set);
        return { modifiedCount: 1 };
      }
    }
    if (this.name === 'notifications') {
      const doc = memStore.notifications.find(n => {
        if (filter._id && String(n._id) === String(filter._id)) return true;
        if (filter.whatsapp && String(n.whatsapp) === String(filter.whatsapp).replace(/\D/g, '')) return true;
        return false;
      });
      if (doc && update && update.$set) {
        Object.assign(doc, update.$set);
        return { modifiedCount: 1 };
      }
      return { modifiedCount: 0 };
    }
    return { modifiedCount: 0 };
  }

  _cfgUpdate(filter, update, returnDoc) {
    const doc = memStore.config.get(filter._id);
    if (!doc) return returnDoc ? null : { modifiedCount: 0 };
    const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
    for (const k in filter) if (k !== '_id' && get(doc, k) !== filter[k]) return returnDoc ? null : { modifiedCount: 0 };
    for (const path in (update.$set || {})) {
      const keys = path.split('.'); let o = doc;
      keys.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; });
      o[keys[keys.length - 1]] = update.$set[path];
    }
    return returnDoc ? JSON.parse(JSON.stringify(doc)) : { modifiedCount: 1 };
  }

  async findOneAndUpdate(filter, update, opts = {}) {
    if (this.name === 'config') return this._cfgUpdate(filter, update, true);
    if (this.name === 'qrPurchases') {
      let doc = memStore.qrPurchases.find(qr => {
        if (filter._id && String(qr._id) === String(filter._id)) return true;
        if (filter.code && qr.code === filter.code) return true;
        return false;
      });
      if (!doc && opts.upsert) {
        doc = { _id: new ObjectId(), createdAt: new Date(), status: 'pending', ...filter };
        memStore.qrPurchases.push(doc);
      }
      if (!doc) return null;
      if (update && update.$set) Object.assign(doc, update.$set);
      if (update && update.$inc) {
        for (const k in update.$inc) doc[k] = (doc[k] || 0) + update.$inc[k];
      }
      return JSON.parse(JSON.stringify(doc));
    }
    if (this.name === 'spins') {
      const targetId = filter._id ? String(filter._id) : null;
      const doc = memStore.spins.find(s => {
        if (targetId && String(s._id) !== targetId) return false;
        if (filter.device && s.device !== filter.device) return false;
        if (filter.claimed !== undefined && s.claimed !== filter.claimed) return false;
        if (filter.at && filter.at.$gte) {
          const sTime = s.at instanceof Date ? s.at.getTime() : new Date(s.at).getTime();
          const qTime = filter.at.$gte instanceof Date ? filter.at.$gte.getTime() : new Date(filter.at.$gte).getTime();
          if (sTime < qTime) return false;
        }
        return true;
      });
      if (!doc) return null;
      if (update && update.$set) Object.assign(doc, update.$set);
      if (update && update.$inc) {
        for (const k in update.$inc) doc[k] = (doc[k] || 0) + update.$inc[k];
      }
      return JSON.parse(JSON.stringify(doc));
    }
    if (this.name === 'customers') {
      let doc = memStore.customers.find(c => {
        if (filter._id && String(c._id) === String(filter._id)) return true;
        if (filter.device && c.device === filter.device) return true;
        if (filter.whatsapp && c.whatsapp === String(filter.whatsapp).replace(/\D/g, '')) return true;
        if (filter.$or && Array.isArray(filter.$or)) {
          return filter.$or.some(orq => {
            if (orq.device && c.device === orq.device) return true;
            if (orq.whatsapp && c.whatsapp === String(orq.whatsapp).replace(/\D/g, '')) return true;
            return false;
          });
        }
        return false;
      });
      if (!doc && opts.upsert) {
        doc = { _id: new ObjectId(), createdAt: new Date(), points: 0, totalSpent: 0, purchasesCount: 0, tier: null, rewardsClaimed: [], ...filter };
        if (filter.$or) delete doc.$or;
        if (doc.whatsapp) doc.whatsapp = String(doc.whatsapp).replace(/\D/g, '');
        memStore.customers.push(doc);
      }
      if (!doc) return null;
      if (update && update.$set) Object.assign(doc, update.$set);
      if (update && update.$inc) {
        for (const k in update.$inc) doc[k] = (doc[k] || 0) + update.$inc[k];
      }
      if (update && update.$push) {
        for (const k in update.$push) {
          if (!Array.isArray(doc[k])) doc[k] = [];
          doc[k].push(update.$push[k]);
        }
      }
      return JSON.parse(JSON.stringify(doc));
    }
    return null;
  }
}

const mockDb = {
  collection(name) {
    return new MockCollection(name);
  }
};

function isPlaceholderUri(uri) {
  if (!uri || !uri.trim()) return true;
  const lower = uri.toLowerCase();
  return (
    lower.includes('cluster.mongodb.net') ||
    lower.includes('usuario:clave') ||
    lower.includes('<password>') ||
    lower.includes('<db_password>') ||
    lower.includes('example.com')
  );
}

const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === 'production';
let storage = 'memory';
let mongoClient = global._club10Mongo || null;

// Uses MongoDB when available; otherwise falls back to in-memory store for AI Studio preview / local run.
async function getDb() {
  const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
  if (!uri || isPlaceholderUri(uri)) {
    storage = 'memory';
    return mockDb;
  }
  try {
    if (!mongoClient) {
      const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 6000 });
      await client.connect();
      mongoClient = global._club10Mongo = client;
    }
    storage = 'mongo';
    return mongoClient.db(process.env.MONGODB_DB || 'ruleta');
  } catch (err) {
    mongoClient = global._club10Mongo = null;
    console.warn('MongoDB unavailable, falling back to in-memory store:', err.message);
    storage = 'memory';
    return mockDb;
  }
}

async function loadStored() {
  const db = await getDb();
  let doc = await db.collection('config').findOne({ _id: ID });
  if (!doc) {
    doc = await db.collection('config').findOne({ _id: LEGACY_ID });
    if (doc) {
      const migrated = { ...doc, _id: ID, tenantId: ID };
      await db.collection('config').replaceOne({ _id: ID }, migrated, { upsert: true });
      doc = migrated;
    }
  }
  if (doc) delete doc._id;
  return doc;
}

async function saveStored(cfg) {
  const db = await getDb();
  await db.collection('config').replaceOne({ _id: ID }, { _id: ID, ...cfg }, { upsert: true });
}

async function deleteStored() {
  const db = await getDb();
  await db.collection('config').deleteOne({ _id: ID });
}

const col = async name => (await getDb()).collection(name);
const getConfig = async () => merge(await loadStored(), DEFAULTS);

const storageMode = () => storage;

module.exports = { col, getConfig, loadStored, saveStored, deleteStored, storageMode, ID };
