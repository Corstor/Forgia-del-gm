/**
 * Battle points of an encounter (SRD "Building Balanced Encounters").
 */
import { COST } from './constants.js';

/**
 * @typedef {object} EncounterRow
 * @property {number} n How many adversaries of this row.
 * @property {string} tipo Adversary type.
 * @property {number|string} tier Adversary Tier.
 */

/**
 * @typedef {object} Encounter
 * @property {EncounterRow[]} rows
 * @property {number|string} pg Number of player characters.
 * @property {number|string} tier Tier of the party.
 * @property {boolean} [easy] Easier or shorter fight.
 * @property {boolean} [hard] Harder or longer fight.
 * @property {boolean} [boost] Increased damage.
 */

/**
 * Computes the battle points available for an encounter and how many its adversaries use.
 * The budget is 3 per PG plus 2, adjusted by the options of the encounter and by what the rows contain.
 *
 * @param {Encounter} enc
 * @returns {{budget: number, used: number, notes: string[], pg: number}} `notes` explains each adjustment.
 */
export function encounterBudget(enc) {
  const rows = enc.rows.filter((x) => x.n > 0);
  const pg = Math.max(1, +enc.pg || 1);
  let adjust = 0;
  const notes = [];
  if (enc.easy) { adjust -= 1; notes.push('−1 più facile o breve'); }
  if (enc.hard) { adjust += 2; notes.push('+2 più difficile o lungo'); }
  if (enc.boost) { adjust -= 2; notes.push('−2 danno potenziato'); }
  if (rows.filter((x) => x.tipo === 'Solo').reduce((sum, x) => sum + x.n, 0) >= 2) { adjust -= 2; notes.push('−2 due o più Solo'); }
  if (rows.some((x) => +x.tier < +enc.tier)) { adjust += 1; notes.push('+1 avversari di Tier inferiore'); }
  if (rows.length && !rows.some((x) => ['Bruiser', 'Horde', 'Leader', 'Solo'].includes(x.tipo))) {
    adjust += 1;
    notes.push('+1 nessun Bruiser, Horde, Leader o Solo');
  }
  const budget = 3 * pg + 2 + adjust;
  // A group of Minions costs 1 point for every `pg` Minions; any other adversary costs its type's price each.
  const used = rows.reduce((sum, x) => sum + (x.tipo === 'Minion' ? Math.ceil(x.n / pg) : x.n * COST[x.tipo]), 0);
  return { budget, used, notes, pg };
}
