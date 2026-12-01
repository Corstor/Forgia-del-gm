'use strict';
/**
 * Persistence of the cards (adversaries, environments, NPCs, encounters).
 * Each kind lives in its own JSON file (see CARD_FILES in config.js); every file is an array of cards.
 * Callers must pass an already validated `kind` and `id` (see validation.js).
 */
const { CARD_FILES } = require('../config');
const { listItems, upsertItem, removeItem, ensureCollectionFile } = require('../storage/jsonCollection');

/**
 * Returns every card of every kind as a single flat array.
 * @returns {Promise<object[]>}
 */
async function listAll() {
  const lists = await Promise.all(Object.values(CARD_FILES).map(listItems));
  return lists.flat();
}

/**
 * Creates a card, or replaces it if a card with the same id already exists in that kind's file.
 *
 * @param {string} kind Card kind (key of CARD_FILES).
 * @param {string} id Card id.
 * @param {object} data Card content. `kind` and `id` are forced to the given values.
 * @returns {Promise<object>} The card as stored.
 */
async function save(kind, id, data) {
  const card = { ...data, kind, id };
  await upsertItem(CARD_FILES[kind], card);
  return card;
}

/**
 * Deletes a card. Deleting a card that does not exist is not an error.
 * @param {string} kind Card kind (key of CARD_FILES).
 * @param {string} id Card id.
 */
async function remove(kind, id) {
  await removeItem(CARD_FILES[kind], id);
}

/** Creates the empty JSON files that are still missing. */
async function ensureFiles() {
  for (const file of Object.values(CARD_FILES)) await ensureCollectionFile(file);
}

module.exports = { listAll, save, remove, ensureFiles };
