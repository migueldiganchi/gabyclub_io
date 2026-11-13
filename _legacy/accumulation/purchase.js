module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/purchase';
  return app(req, res);
};
