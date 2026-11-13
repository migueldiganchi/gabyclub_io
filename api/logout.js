const { json } = require('../lib/http');
const { sessionCookie } = require('../lib/auth');

module.exports = (req, res) => {
  res.setHeader('Set-Cookie', sessionCookie('', 0));
  json(res, 200, { ok: true, loggedOut: true });
};
