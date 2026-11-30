'use strict';
/**
 * Validation of everything that comes from the client.
 * Each function either returns clean data or throws a 400 error (see errors.js).
 */
const { CARD_FILES, ID_PATTERN, FEAR_MIN, FEAR_MAX } = require('./config');
const { badRequest } = require('./errors');

/** True for plain objects (not null, not arrays). */
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Validates the `kind` and `id` taken from the URL.
 * @param {{kind: string, id: string}} params Express route params.
 * @returns {{kind: string, id: string}}
 */
function parseCardRef({ kind, id }) {
  if (!Object.hasOwn(CARD_FILES, kind)) throw badRequest('Tipo di scheda non valido');
  if (!ID_PATTERN.test(id)) throw badRequest('Identificativo non valido');
  return { kind, id };
}

/**
 * Validates the body of a card: it must be an object with a text `nome`.
 * Other fields are kept as they are, because each kind of card has its own.
 * @param {*} body Parsed JSON body.
 * @returns {object}
 */
function parseCardBody(body) {
  if (!isObject(body) || typeof body.nome !== 'string') throw badRequest('Scheda non valida');
  return body;
}

/**
 * Validates and cleans a partial update of the state.
 * Accepts `paura` (number, rounded and clamped to FEAR_MIN..FEAR_MAX) and/or
 * `riferimento` ({ listino: [{v, p}], note }). Any other field is ignored.
 *
 * @param {*} body Parsed JSON body.
 * @returns {{paura?: number, riferimento?: {listino: {v: string, p: string}[], note: string}}}
 */
function parseStatePatch(body) {
  if (!isObject(body)) throw badRequest('Stato non valido');
  const patch = {};

  if ('paura' in body) {
    if (typeof body.paura !== 'number' || !Number.isFinite(body.paura)) throw badRequest('Paura non valida');
    patch.paura = Math.max(FEAR_MIN, Math.min(FEAR_MAX, Math.round(body.paura)));
  }

  if ('riferimento' in body) {
    const ref = body.riferimento;
    if (!isObject(ref) || !Array.isArray(ref.listino)) throw badRequest('Riferimento non valido');
    patch.riferimento = {
      listino: ref.listino.map((row) => ({ v: String(row?.v ?? ''), p: String(row?.p ?? '') })),
      note: String(ref.note ?? ''),
    };
  }

  return patch;
}

module.exports = { parseCardRef, parseCardBody, parseStatePatch };
