module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/purchases';
  return app(req, res);
};
