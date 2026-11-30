'use strict';
/** An error that carries the HTTP status code the client should receive. */
class HttpError extends Error {
  /**
   * @param {number} status HTTP status code (e.g. 400).
   * @param {string} message Message returned to the client in the JSON body.
   */
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/** Shortcut for a 400 Bad Request error. */
const badRequest = (message) => new HttpError(400, message);

module.exports = { HttpError, badRequest };
