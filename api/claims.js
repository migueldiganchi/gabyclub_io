const { ObjectId } = require('mongodb');
const { json, body } = require('../lib/http');
const { isAdmin } = require('../lib/auth');
const { col } = require('../lib/db');

// Solo admin: lista de premios reclamados y cambio de estado (pendiente / canjeado)
module.exports = async (req, res) => {
  if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
  try {
    const claims = await col('claims');
    if (req.method === 'GET') {
      const u = new URL(req.url, 'http://localhost');
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      const rawPage = Number(u.searchParams.get('page') || 1);
      const rawSize = Number(u.searchParams.get('pageSize') || 30);
      const pageSize = Math.min(100, Math.max(1, Math.floor(rawSize) || 30));
      let list = await claims.find({}).sort({ createdAt: -1 }).toArray();
      if (q) {
        list = list.filter(c =>
          String(c.code || '').toLowerCase().includes(q) ||
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.whatsapp || '').includes(q)
        );
      }
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(Math.max(1, Math.floor(rawPage) || 1), totalPages);
      const offset = (page - 1) * pageSize;
      const items = list.slice(offset, offset + pageSize);
      const pendingCount = list.filter(c => c.status === 'pendiente').length;
      const redeemedCount = list.filter(c => c.status === 'canjeado').length;
      return json(res, 200, { items, total, page, pageSize, totalPages, pendingCount, redeemedCount });
    }
    if (req.method === 'PATCH') {
      const b = body(req);
      if (!ObjectId.isValid(String(b.id)) || !['pendiente', 'canjeado'].includes(b.status)) return json(res, 400, { error: 'Datos inválidos' });
      await claims.updateOne({ _id: new ObjectId(String(b.id)) }, { $set: { status: b.status, redeemedAt: b.status === 'canjeado' ? new Date() : null } });
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'Error de base de datos' });
  }
};
