const crypto = require('crypto');
const Project = require('../models/Project');

async function apiKeyMiddleware(req, res, next) {
  const apiKey = req.get('x-api-key');

  if (!apiKey || !apiKey.startsWith('tl_live_')) {
    return res.status(401).json({ error: 'A valid project API key is required' });
  }

  const apiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
  const project = await Project.findOne({ apiKeyHash });

  if (!project) {
    return res.status(401).json({ error: 'A valid project API key is required' });
  }

  req.project = project;
  return next();
}

module.exports = apiKeyMiddleware;
