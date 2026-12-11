function errorMiddleware(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;
  const message = statusCode >= 500 ? 'Internal Server Error' : error.message;

  res.status(statusCode).json({ error: message });
}

module.exports = errorMiddleware;
