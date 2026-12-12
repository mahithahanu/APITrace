function monitor({ apiKey, ingestionUrl } = {}) {
  if (typeof apiKey !== 'string' || !apiKey.startsWith('tl_live_')) {
    throw new Error('monitor requires a TraceLite API key with the tl_live_ prefix');
  }

  if (typeof ingestionUrl !== 'string' || !ingestionUrl.trim()) {
    throw new Error('monitor requires an ingestionUrl');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(ingestionUrl);
  } catch {
    throw new Error('monitor ingestionUrl must be a valid HTTP or HTTPS URL');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('monitor ingestionUrl must use HTTP or HTTPS');
  }

  if (typeof fetch !== 'function') {
    throw new Error('monitor requires a Node.js version with built-in fetch support');
  }

  const ingestionPath = parsedUrl.pathname.replace(/\/+$/, '') || '/';

  return function expressMonitor(req, res, next) {
    const startedAt = process.hrtime.bigint();

    res.once('finish', () => {
      const routePath = req.route && req.route.path;
      if (typeof routePath !== 'string') {
        return;
      }

      let endpoint = `${req.baseUrl || ''}${routePath}` || '/';
      for (const [parameter, value] of Object.entries(req.params || {})) {
        if (typeof value === 'string' && value) {
          endpoint = endpoint.split(value).join(`:${parameter}`);
        }
      }

      if (endpoint === ingestionPath) {
        return;
      }

      const metric = {
        method: req.method,
        endpoint,
        statusCode: res.statusCode,
        responseTime: Number(process.hrtime.bigint() - startedAt) / 1e6,
        timestamp: new Date().toISOString(),
      };

      Promise.resolve()
        .then(() =>
          fetch(ingestionUrl, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-api-key': apiKey,
            },
            body: JSON.stringify(metric),
          })
        )
        .catch(() => {});
    });

    next();
  };
}

module.exports = { monitor };
