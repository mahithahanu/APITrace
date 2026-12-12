const crypto = require('crypto');

function generateApiKey() {
  const randomKey = crypto.randomBytes(32).toString('hex');
  const apiKey = `tl_live_${randomKey}`;
  const apiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

  return { apiKey, apiKeyHash };
}

module.exports = generateApiKey;
