'use strict';
/**
 * Last middleware of the chain: turns any error into a JSON response.
 * Client errors (4xx) show their own message; server errors (5xx) are logged and
 * answered with a generic message, so internal details are not exposed.
 * The four parameters are required: Express recognises error handlers by their arity.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500; // body-parser errors use statusCode
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Errore del server' : err.message });
}

module.exports = { errorHandler };
