module.exports = async (req, res) => {
  const app = require('../../accumulation/qr');
  req.url = '/api/accumulation/qr/associate';
  return app(req, res);
};
