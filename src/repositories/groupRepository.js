'use strict';
/**
 * Persistence of the groups of the Equipaggiamento and Carte di dominio tabs.
 * Each collection lives in its own JSON file (see GROUP_FILES in config.js); every file is an array of groups.
 * Callers must pass an already validated `collection` and `id` (see validation.js).
 */
const { GROUP_FILES } = require('../config');
const { listItems, upsertItem, removeItem, ensureCollectionFile } = require('../storage/jsonCollection');

/**
 * Returns all the groups of a collection.
 * @param {string} collection Key of GROUP_FILES ('equip' or 'domini').
 * @returns {Promise<object[]>}
 */
function list(collection) {
  return listItems(GROUP_FILES[collection]);
}

/**
 * Creates a group, or replaces it if a group with the same id already exists.
 * The group is stored whole, including its items or cards.
 *
 * @param {string} collection Key of GROUP_FILES.
 * @param {string} id Group id.
 * @param {object} data Group content. `id` is forced to the given value.
 * @returns {Promise<object>} The group as stored.
 */
async function save(collection, id, data) {
  const group = { ...data, id };
  await upsertItem(GROUP_FILES[collection], group);
  return group;
}

/**
 * Deletes a group. Deleting a group that does not exist is not an error.
 * @param {string} collection Key of GROUP_FILES.
 * @param {string} id Group id.
 */
async function remove(collection, id) {
  await removeItem(GROUP_FILES[collection], id);
}

/** Creates the empty JSON files that are still missing. */
async function ensureFiles() {
  for (const file of Object.values(GROUP_FILES)) await ensureCollectionFile(file);
}

module.exports = { list, save, remove, ensureFiles };
