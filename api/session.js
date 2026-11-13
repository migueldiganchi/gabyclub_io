const { json } = require('../lib/http');
const { isAdmin } = require('../lib/auth');
const { getConfig, storageMode } = require('../lib/db');

module.exports = async (req, res) => {
  const admin = isAdmin(req);
  if (!admin) return json(res, 200, { admin: false });
  try { await getConfig(); } catch (e) { return json(res, 200, { admin: true, storage: 'error' }); }
  return json(res, 200, { admin: true, storage: storageMode() });
};
