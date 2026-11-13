module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/claim-reward';
  return app(req, res);
};
