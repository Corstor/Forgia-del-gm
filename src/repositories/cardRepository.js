'use strict';
/**
 * Persistence of the cards (adversaries, environments, NPCs, encounters).
 * Each kind lives in its own JSON file (see CARD_FILES in config.js); every file is an array of cards.
 * Callers must pass an already validated `kind` and `id` (see validation.js).
 */
const { CARD_FILES } = require('../config');
const { withLock, readJson, writeJson } = require('../storage/jsonFile');

/**
 * Returns every card of every kind as a single flat array.
 * @returns {Promise<object[]>}
 */
async function listAll() {
  const lists = await Promise.all(Object.values(CARD_FILES).map((file) => readJson(file, [])));
  return lists.flat();
}

/**
 * Creates a card, or replaces it if a card with the same id already exists in that kind's file.
 * New cards are appended at the end; updated cards keep their position.
 *
 * @param {string} kind Card kind (key of CARD_FILES).
 * @param {string} id Card id.
 * @param {object} data Card content. `kind` and `id` are forced to the given values.
 * @returns {Promise<object>} The card as stored.
 */
async function save(kind, id, data) {
  const file = CARD_FILES[kind];
  const card = { ...data, kind, id };

  await withLock(file, async () => {
    const cards = await readJson(file, []);
    const index = cards.findIndex((c) => c.id === id);
    if (index >= 0) cards[index] = card;
    else cards.push(card);
    await writeJson(file, cards);
  });

  return card;
}

/**
 * Deletes a card. Deleting a card that does not exist is not an error.
 *
 * @param {string} kind Card kind (key of CARD_FILES).
 * @param {string} id Card id.
 */
async function remove(kind, id) {
  const file = CARD_FILES[kind];

  await withLock(file, async () => {
    const cards = await readJson(file, []);
    await writeJson(file, cards.filter((c) => c.id !== id));
  });
}

/** Creates the empty JSON files that are still missing, so they are visible in data/ from the first start. */
async function ensureFiles() {
  for (const file of Object.values(CARD_FILES)) {
    if ((await readJson(file, null)) === null) await writeJson(file, []);
  }
}

module.exports = { listAll, save, remove, ensureFiles };
