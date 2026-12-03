'use strict';
/**
 * Validation of everything that comes from the client.
 * Each function either returns clean data or throws a 400 error (see errors.js).
 */
const { CARD_FILES, COLLECTION_FILES, ID_PATTERN, FEAR_MIN, FEAR_MAX } = require('./config');
const { badRequest } = require('./errors');

/** True for plain objects (not null, not arrays). */
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Throws unless `id` has an allowed shape. */
function assertId(id) {
  if (!ID_PATTERN.test(id)) throw badRequest('Identificativo non valido');
}

/**
 * Checks that a body is an object with a text `nome` and returns it.
 * Other fields are kept as they are, because each kind of card or collection object has its own.
 * @param {*} body Parsed JSON body.
 * @param {string} message Error message for the client.
 */
function assertNamedObject(body, message) {
  if (!isObject(body) || typeof body.nome !== 'string') throw badRequest(message);
  return body;
}

/* ---------- cards ---------- */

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

/* ---------- collections (equip, domini, personaggi) ---------- */

/**
 * Validates the name of a collection taken from the URL.
 * @param {string} collection Express route param.
 * @returns {string}
 */
function parseCollectionName(collection) {
  if (!Object.hasOwn(COLLECTION_FILES, collection)) throw badRequest('Collezione non valida');
  return collection;
}

/**
 * Validates the `collection` and `id` of an object taken from the URL.
 * @param {{collection: string, id: string}} params Express route params.
 */
function parseCollectionRef({ collection, id }) {
  parseCollectionName(collection);
  assertId(id);
  return { collection, id };
}

/** Validates the body of a collection object (group or character): an object with a text `nome`. */
function parseCollectionBody(body) {
  return assertNamedObject(body, 'Elemento non valido');
}

/* ---------- state ---------- */

/**
 * Keeps only the entries of `list` that are objects with a text `id` and `nome`, and rebuilds
 * each one with `pick`, so unknown fields are dropped. Same cleaning the frontend does when it reads them.
 *
 * @param {*} list Value received from the client.
 * @param {string} message Error message if `list` is not an array.
 * @param {(entry: object) => object} pick Builds the clean entry.
 */
function cleanList(list, message, pick) {
  if (!Array.isArray(list)) throw badRequest(message);
  return list
    .filter((e) => isObject(e) && typeof e.id === 'string' && typeof e.nome === 'string')
    .map(pick);
}

/**
 * Validates and cleans a partial update of the state. Every field is optional:
 *   paura       number, rounded and clamped to FEAR_MIN..FEAR_MAX
 *   riferimento { listino: [{v, p}], note }
 *   cartelle    [{ id, nome, pin }]     folders of the archive
 *   gruppiPg    [{ id, nome, desc }]    groups of the player characters
 * Any other field is ignored.
 *
 * @param {*} body Parsed JSON body.
 * @returns {object} Only the fields that were sent, cleaned.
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

  if ('cartelle' in body) {
    patch.cartelle = cleanList(body.cartelle, 'Cartelle non valide', (f) => ({ id: f.id, nome: f.nome, pin: !!f.pin }));
  }

  if ('gruppiPg' in body) {
    patch.gruppiPg = cleanList(body.gruppiPg, 'Gruppi non validi', (g) => ({ id: g.id, nome: g.nome, desc: String(g.desc ?? '') }));
  }

  return patch;
}

module.exports = {
  parseCardRef,
  parseCardBody,
  parseCollectionName,
  parseCollectionRef,
  parseCollectionBody,
  parseStatePatch,
};
