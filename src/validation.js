'use strict';
/**
 * Validation of everything that comes from the client.
 * Each function either returns clean data or throws a 400 error (see errors.js).
 */
const { CARD_FILES, GROUP_FILES, ID_PATTERN, FEAR_MIN, FEAR_MAX } = require('./config');
const { badRequest } = require('./errors');

/** True for plain objects (not null, not arrays). */
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Throws unless `id` has an allowed shape. */
function assertId(id) {
  if (!ID_PATTERN.test(id)) throw badRequest('Identificativo non valido');
}

/**
 * Checks that a body is an object with a text `nome` and returns it.
 * Other fields are kept as they are, because each kind of card or group has its own.
 * @param {*} body Parsed JSON body.
 * @param {string} message Error message for the client.
 */
function assertNamedObject(body, message) {
  if (!isObject(body) || typeof body.nome !== 'string') throw badRequest(message);
  return body;
}

/**
 * Validates the `kind` and `id` of a card taken from the URL.
 * @param {{kind: string, id: string}} params Express route params.
 */
function parseCardRef({ kind, id }) {
  if (!Object.hasOwn(CARD_FILES, kind)) throw badRequest('Tipo di scheda non valido');
  assertId(id);
  return { kind, id };
}

/** Validates the body of a card: an object with a text `nome`. */
function parseCardBody(body) {
  return assertNamedObject(body, 'Scheda non valida');
}

/**
 * Validates the `collection` of a group taken from the URL ('equip' or 'domini').
 * @param {string} collection Express route param.
 * @returns {string}
 */
function parseGroupCollection(collection) {
  if (!Object.hasOwn(GROUP_FILES, collection)) throw badRequest('Collezione non valida');
  return collection;
}

/**
 * Validates the `collection` and `id` of a group taken from the URL.
 * @param {{collection: string, id: string}} params Express route params.
 */
function parseGroupRef({ collection, id }) {
  parseGroupCollection(collection);
  assertId(id);
  return { collection, id };
}

/** Validates the body of a group: an object with a text `nome`. */
function parseGroupBody(body) {
  return assertNamedObject(body, 'Gruppo non valido');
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

module.exports = {
  parseCardRef,
  parseCardBody,
  parseGroupCollection,
  parseGroupRef,
  parseGroupBody,
  parseStatePatch,
};
