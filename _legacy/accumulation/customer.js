module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/customer';
  return app(req, res);
};
