module.exports = async (req, res) => {
  const app = require('../../accumulation/qr');
  req.url = '/api/accumulation/qr/cancel';
  return app(req, res);
};
