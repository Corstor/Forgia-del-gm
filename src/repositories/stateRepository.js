'use strict';
/**
 * Persistence of the shared state, stored in a single JSON file (STATE_FILE):
 *   - riferimento: { listino: [{v, p}], note } | null   (Reference tab)
 *   - paura: number                                      (GM's Fear counter)
 *   - cartelle: [{ id, nome, pin }]                      (folders of the archive)
 *   - gruppiPg: [{ id, nome, desc }]                     (groups of the player characters)
 * `cartelle` and `gruppiPg` are absent until the first time they are saved, so the client can tell
 * "never saved" from "saved empty".
 */
const { STATE_FILE } = require('../config');
const { withLock, readJson, writeJson } = require('../storage/jsonFile');

/** State returned when nothing has been saved yet. */
const DEFAULT_STATE = { riferimento: null, paura: 0 };

/**
 * Returns the current state, with defaults for `riferimento` and `paura` if they were never saved.
 * @returns {Promise<object>}
 */
async function get() {
  return { ...DEFAULT_STATE, ...(await readJson(STATE_FILE, {})) };
}

/**
 * Updates only the fields present in `changes` and leaves the others untouched.
 * The changes must already be validated (see parseStatePatch in validation.js).
 *
 * @param {object} changes Cleaned fields, as returned by parseStatePatch.
 * @returns {Promise<object>} The whole state after the update.
 */
async function patch(changes) {
  return withLock(STATE_FILE, async () => {
    const state = { ...DEFAULT_STATE, ...(await readJson(STATE_FILE, {})), ...changes };
    await writeJson(STATE_FILE, state);
    return state;
  });
}

module.exports = { get, patch };
