'use strict';
/**
 * Low-level access to the JSON files in DATA_DIR.
 * Knows nothing about cards or state: it only reads, writes and serialises access to files.
 */
const fs = require('fs/promises');
const path = require('path');
const { DATA_DIR } = require('../config');

/** For each file name, the last queued task. Used by withLock to run tasks one at a time. */
const queues = new Map();

/**
 * Runs `task` only after every task previously queued for the same file has finished.
 * A read-modify-write cycle must run inside this function, otherwise two quick saves
 * could read the same old content and one of them would overwrite the other.
 *
 * @template T
 * @param {string} file File name inside DATA_DIR.
 * @param {() => Promise<T>} task Work to perform while holding the lock.
 * @returns {Promise<T>} The result (or error) of `task`.
 */
function withLock(file, task) {
  const next = (queues.get(file) || Promise.resolve()).then(task);
  // A failed task must not block the ones queued after it.
  queues.set(file, next.catch(() => {}));
  return next;
}

/**
 * Reads and parses a JSON file.
 * A missing file returns `fallback`. A corrupted file throws instead, so that the next
 * save does not silently overwrite data the user may still want to recover.
 *
 * @param {string} file File name inside DATA_DIR.
 * @param {*} fallback Value returned when the file does not exist.
 */
async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, file), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw new Error(`Impossibile leggere ${file}: ${err.message}`);
  }
}

/**
 * Writes a JSON file atomically: the content goes to a temporary file that then replaces
 * the real one, so a crash in the middle of a write cannot leave a half-written file.
 *
 * @param {string} file File name inside DATA_DIR.
 * @param {*} data Any JSON-serialisable value.
 */
async function writeJson(file, data) {
  const target = path.join(DATA_DIR, file);
  const tmp = `${target}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, target);
}

/** Creates DATA_DIR if it does not exist yet. */
async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

module.exports = { withLock, readJson, writeJson, ensureDataDir };
