/**
 * Client for the local Express server (see src/routes in the backend).
 * Every function of the stores talks to the server through `api`.
 */

/** Error thrown when the server answers with a status other than 2xx. */
export class ApiError extends Error {
  /** @param {number} status HTTP status code. */
  constructor(status) {
    super(`HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    /** 'quota_exceeded' when the request body was too big (HTTP 413). */
    this.code = status === 413 ? 'quota_exceeded' : undefined;
  }
}

/**
 * Sends a request to the server and returns its JSON answer.
 *
 * @param {string} url Path starting with /api.
 * @param {'GET'|'PUT'|'DELETE'} [method]
 * @param {object} [body] Sent as JSON.
 * @returns {Promise<any>}
 * @throws {ApiError} When the answer is not 2xx. A network failure rejects with the original error.
 */
export async function api(url, method = 'GET', body) {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

/** Deep copy of plain data. Also strips Vue's reactive proxies, which cannot be sent or compared as they are. */
export const plain = (value) => JSON.parse(JSON.stringify(value));
