'use strict';
/**
 * Persistence of the collections that are saved whole, one JSON file each: the groups of the Equipaggiamento
 * and Carte di dominio tabs, and the player characters (see COLLECTION_FILES in config.js).
 * Every file is an array of objects with a unique `id`.
 * Callers must pass an already validated `collection` and `id` (see validation.js).
 */
const { COLLECTION_FILES } = require('../config');
const { listItems, upsertItem, removeItem, ensureCollectionFile } = require('../storage/jsonCollection');

/**
 * Returns every object of a collection.
 * @param {string} collection Key of COLLECTION_FILES.
 * @returns {Promise<object[]>}
 */
function list(collection) {
  return listItems(COLLECTION_FILES[collection]);
}

/**
 * Creates an object, or replaces it if one with the same id already exists.
 * The object is stored whole (a group keeps its items or cards).
 *
 * @param {string} collection Key of COLLECTION_FILES.
 * @param {string} id Object id.
 * @param {object} data Content. `id` is forced to the given value.
 * @returns {Promise<object>} The object as stored.
 */
async function save(collection, id, data) {
  const item = { ...data, id };
  await upsertItem(COLLECTION_FILES[collection], item);
  return item;
}

/**
 * Deletes an object. Deleting an id that does not exist is not an error.
 * @param {string} collection Key of COLLECTION_FILES.
 * @param {string} id Object id.
 */
async function remove(collection, id) {
  await removeItem(COLLECTION_FILES[collection], id);
}

/** Creates the empty JSON files that are still missing. */
async function ensureFiles() {
  for (const file of Object.values(COLLECTION_FILES)) await ensureCollectionFile(file);
}

module.exports = { list, save, remove, ensureFiles };
