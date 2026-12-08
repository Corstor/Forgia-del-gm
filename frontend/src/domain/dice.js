/**
 * Dice notation helpers. Pure functions, no framework code.
 */

/**
 * @typedef {{min: number, max: number, avg: number}} DiceStats
 */

/**
 * Reads a dice expression such as "2d8+3", "d6" or a fixed number such as "5" and returns
 * its lowest, highest and average result.
 *
 * @param {string|number} text Expression typed by the user.
 * @returns {DiceStats|null} `null` when the text is not a dice expression nor a number.
 */
export function parseDice(text) {
  const m = String(text || '').replace(/\s/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (m) {
    const count = +(m[1] || 1);
    const faces = +m[2];
    const bonus = +(m[3] || 0);
    return { min: count + bonus, max: count * faces + bonus, avg: (count * (faces + 1)) / 2 + bonus };
  }
  const fixed = String(text || '').match(/^\s*(\d+)\s*$/);
  return fixed ? { min: +fixed[1], max: +fixed[1], avg: +fixed[1] } : null;
}
