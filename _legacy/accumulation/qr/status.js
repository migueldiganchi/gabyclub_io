module.exports = async (req, res) => {
  const app = require('../../accumulation/qr');
  req.url = '/api/accumulation/qr/status';
  return app(req, res);
};
