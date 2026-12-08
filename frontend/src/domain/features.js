/**
 * Features of adversaries and environments: what they cost (Fear or Stress) and the features
 * that are added automatically to a card because of its type.
 */
import { NUMBER_WORDS } from './constants.js';

/**
 * @typedef {object} Feature
 * @property {string} n Name.
 * @property {string} t Type: Passiva, Azione or Reazione.
 * @property {string} [ct] Cost type of an adversary feature: Nessuno, Paura or Stress.
 * @property {string} [cv] Cost amount typed by the user.
 * @property {string|number} [pc] Fear cost.
 * @property {string|number} [sc] Stress cost.
 * @property {boolean} [p] Old flag "costs 1 Fear" kept for data saved by earlier versions.
 * @property {string} d Effect text.
 * @property {string} [q] Question for the table (environments only).
 */

/** Number written as digits or as a word ("due", "three") -> number. Unknown words give 0. */
const wordToNumber = (x) => {
  const word = String(x).toLowerCase();
  return /^\d+$/.test(word) ? +word : NUMBER_WORDS[word] || 0;
};

/**
 * Cost of a feature in Fear and Stress. The numbers typed in the cost fields win; when they are
 * missing the cost is read from the effect text ("spendi due Paura", "segna uno Stress").
 * A feature never costs both: if both are found, only Fear is kept.
 *
 * @param {Feature} f
 * @returns {{pc: number, sc: number}}
 */
export function featureCost(f) {
  if (f.ct === 'Nessuno') return { pc: 0, sc: 0 };
  const text = String(f.d || '');
  let pc = f.pc !== undefined && f.pc !== '' ? +f.pc : NaN;
  let sc = f.sc !== undefined && f.sc !== '' ? +f.sc : NaN;
  if (isNaN(pc)) {
    const m = text.match(/\b(?:spend[ie]?|spendere|paga|spend)\s+(\d+|una|un|uno|due|tre|quattro|cinque|a|an|one|two|three|four|five)\s+(?:paur|fear)/i);
    pc = m ? wordToNumber(m[1]) : f.p ? 1 : 0;
  }
  if (isNaN(sc)) {
    const m = text.match(/\b(?:segn[aio]|segnare|mark)\s+(\d+|una|un|uno|due|tre|quattro|cinque|a|an|one|two|three|four|five)\s+stress/i);
    sc = m ? wordToNumber(m[1]) : 0;
  }
  pc = Math.max(0, pc | 0);
  sc = Math.max(0, sc | 0);
  if (pc && sc) sc = 0;
  return { pc, sc };
}

/**
 * The cost as a sentence, e.g. "Spendi una Paura" or "Segna 2 Stress". Empty if the feature is free.
 * @param {Feature} f
 */
export function costText(f) {
  const { pc, sc } = featureCost(f);
  return [pc && `Spendi ${pc === 1 ? 'una' : pc} Paura`, sc && `Segna ${sc === 1 ? 'uno' : sc} Stress`].filter(Boolean).join(', ');
}

/**
 * Brings a feature saved by an earlier version up to date (in place):
 *  - the old "costs Fear" flag becomes a Fear cost of 1;
 *  - adversary features without a cost type (or with the old "Dal testo") get the cost type
 *    and amount that was read from their text.
 *
 * @param {Feature} f Feature to update.
 * @param {string} kind Card kind: only adversaries ('adv') have a cost type.
 * @returns {Feature} The same feature.
 */
export function migrateFeature(f, kind) {
  if (f.pc === undefined && f.p) f.pc = 1;
  if (kind === 'adv' && (f.ct === undefined || f.ct === 'Dal testo')) {
    const k = featureCost(f);
    if (k.pc) {
      f.ct = 'Paura';
      f.cv = String(k.pc);
      f.pc = String(k.pc);
      f.sc = '';
    } else if (k.sc) {
      f.ct = 'Stress';
      f.cv = String(k.sc);
      f.sc = String(k.sc);
      f.pc = '';
    } else {
      f.ct = 'Nessuno';
      f.cv = '';
      f.pc = '0';
      f.sc = '0';
    }
  }
  return f;
}

/**
 * Features that the card shows on its own because of the adversary type:
 * the Minion rule when X is set, the Horde rule when the reduced damage is set.
 *
 * @param {object} adv Adversary card.
 * @returns {Feature[]}
 */
export function autoFeatures(adv) {
  if (adv.tipo === 'Minion' && adv.x) {
    return [{
      n: `Minion (${adv.x})`,
      t: 'Passiva',
      d: `Sconfitto da qualsiasi danno. Ogni ${adv.x} danni che un PG infligge, sconfiggi un altro Minion a portata dell'attacco.`,
    }];
  }
  if (adv.tipo === 'Horde' && adv.hx) {
    return [{ n: `Horde (${adv.hx})`, t: 'Passiva', d: `Quando ha segnato metà o più dei PF, l'attacco standard infligge ${adv.hx} danni.` }];
  }
  return [];
}

/**
 * Keeps the cost fields of a feature consistent after the user edited one of them (in place):
 *  - typing a Fear cost ("pc") sets the old flag `p`;
 *  - for adversaries, choosing the cost type ("ct") or the amount ("cv") fills Fear and Stress accordingly
 *    (an amount below 1 counts as 1; "Nessuno" clears both).
 *
 * @param {Feature} row The feature that was edited.
 * @param {string} column Key of the field that changed.
 */
export function syncFeatureCost(row, column) {
  if (column === 'pc') row.p = +row.pc > 0;
  if (column === 'ct' || column === 'cv') {
    const amount = Math.max(1, +row.cv || 1);
    if (row.ct === 'Paura') {
      row.pc = String(amount);
      row.sc = '';
    } else if (row.ct === 'Stress') {
      row.sc = String(amount);
      row.pc = '';
    } else {
      row.pc = '0';
      row.sc = '0';
      row.cv = '';
    }
    row.p = +row.pc > 0;
  }
}
