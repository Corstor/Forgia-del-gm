/**
 * Small wrapper around localStorage for what stays on this device only
 * (drafts, filters, the last section visited, ...). Never throws.
 */

/**
 * @param {string} key
 * @param {*} fallback Returned when the key is missing or its content cannot be read.
 */
export function readLocal(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

/** Saves a JSON-serialisable value. Failures (private mode, full storage) are ignored. */
export function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* nothing to do: the data just is not kept on this device */
  }
}
