module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/redeem';
  return app(req, res);
};
