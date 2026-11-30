'use strict';
/**
 * Wraps an async route handler so that a rejected promise is passed to Express' error handler.
 * Express 4 does not do this on its own: without the wrapper an error would leave the request hanging.
 *
 * @param {(req, res, next) => Promise<void>} handler
 * @returns {(req, res, next) => void}
 */
const asyncHandler = (handler) => (req, res, next) => {
  handler(req, res, next).catch(next);
};

module.exports = { asyncHandler };
