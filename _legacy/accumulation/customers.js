module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/customers';
  return app(req, res);
};
