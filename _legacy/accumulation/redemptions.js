module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/redemptions';
  return app(req, res);
};
