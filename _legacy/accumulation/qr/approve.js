module.exports = async (req, res) => {
  const app = require('../../accumulation/qr');
  req.url = '/api/accumulation/qr/approve';
  return app(req, res);
};
