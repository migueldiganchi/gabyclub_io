module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/rewards';
  return app(req, res);
};
