module.exports = async (req, res) => {
  const app = require('../accumulation');
  req.url = '/api/accumulation/history';
  return app(req, res);
};
