const { json, body } = require('../lib/http');
const { isAdmin } = require('../lib/auth');
const { getConfig, saveStored, deleteStored } = require('../lib/db');
const { DEFAULTS, sanitize, clone } = require('../lib/config');

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') return json(res, 200, { ...(await getConfig()), _now: Date.now() });
    if (!isAdmin(req)) return json(res, 401, { error: 'No autorizado' });
    if (req.method === 'PUT') {
      const clean = sanitize(body(req));
      await saveStored(clean);
      return json(res, 200, { ...clean, _now: Date.now() });
    }
    if (req.method === 'DELETE') {
      await deleteStored();
      return json(res, 200, { ...clone(DEFAULTS), _now: Date.now() });
    }
    return json(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    if (req.method === 'GET') return json(res, 200, { ...clone(DEFAULTS), _now: Date.now(), _offline: true });
    const known = e.message?.startsWith('La ruleta');
    return json(res, known ? 400 : 500, { error: known ? e.message : 'Error al guardar en la base de datos' });
  }
};
