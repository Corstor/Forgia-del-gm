'use strict';
/**
 * Helpers for the file layout used by cards and groups: a JSON file that holds
 * an array of objects, each with a unique `id`.
 * Built on top of jsonFile.js; knows nothing about what the objects contain.
 */
const { withLock, readJson, writeJson } = require('./jsonFile');

/**
 * Returns every object stored in the file (an empty array if the file does not exist).
 * @param {string} file File name inside DATA_DIR.
 * @returns {Promise<object[]>}
 */
function listItems(file) {
  return readJson(file, []);
}

/**
 * Stores an object: replaces the one with the same `id`, or appends it if it is new.
 * Updated objects keep their position in the file.
 * @param {string} file File name inside DATA_DIR.
 * @param {{id: string}} item Object to store.
 */
async function upsertItem(file, item) {
  await withLock(file, async () => {
    const items = await readJson(file, []);
    const index = items.findIndex((x) => x.id === item.id);
    if (index >= 0) items[index] = item;
    else items.push(item);
    await writeJson(file, items);
  });
}

/**
 * Deletes the object with the given id. Deleting an id that does not exist is not an error.
 * @param {string} file File name inside DATA_DIR.
 * @param {string} id Id of the object to delete.
 */
async function removeItem(file, id) {
  await withLock(file, async () => {
    const items = await readJson(file, []);
    await writeJson(file, items.filter((x) => x.id !== id));
  });
}

/**
 * Creates the file with an empty array if it is missing, so it shows up in data/ from the first start.
 * @param {string} file File name inside DATA_DIR.
 */
async function ensureCollectionFile(file) {
  if ((await readJson(file, null)) === null) await writeJson(file, []);
}

module.exports = { listItems, upsertItem, removeItem, ensureCollectionFile };
