export function errorHandler(err, req, res, next) {
  const status = err.status || (err.name === 'AbortError' ? 504 : 500);
  if (status >= 500) console.error(`[${new Date().toISOString()}]`, err.message);
  res.status(status).json({ error: status >= 500 ? 'Unable to retrieve weather data right now.' : err.message, code: err.code || 'REQUEST_ERROR' });
}
