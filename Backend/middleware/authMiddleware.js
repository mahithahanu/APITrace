const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authorization = req.get('Authorization');
  const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { JWT_SECRET } = process.env;
  if (!JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured'));
  }

  try {
    const payload = jwt.verify(match[1], JWT_SECRET);
    if (!payload || typeof payload !== 'object' || !payload.userId) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = { id: payload.userId };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = authMiddleware;
