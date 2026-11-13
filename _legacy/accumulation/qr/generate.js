module.exports = async (req, res) => {
  const app = require('../../accumulation/qr');
  req.url = '/api/accumulation/qr/generate';
  return app(req, res);
};
