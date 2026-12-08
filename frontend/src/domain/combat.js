/**
 * Rules of the Tracker: dice, attacks, damage, and the combatants (adversaries in a fight).
 * Pure functions. Dice use a `random` function (default Math.random) so tests can give fixed numbers.
 */
import { BENCH, MINION_EXAMPLES } from './constants.js';
import { newId } from './cards.js';
import { autoFeatures, featureCost } from './features.js';

/**
 * @typedef {object} Combatant An adversary in the fight, with its current state.
 * @property {string} cid Id of this combatant in the fight.
 * @property {string} ref Id of the card it comes from, or its type for a generic adversary.
 * @property {string} orig Name of the card.
 * @property {string} nome Name in this fight (e.g. "Goblin #2").
 * @property {string} tipo Adversary type.
 * @property {number} diff Difficulty.
 * @property {number} mag Major threshold.
 * @property {number} gra Severe threshold.
 * @property {number} pfMax Hit Points.
 * @property {number} stMax Stress slots.
 * @property {boolean} est True when the values are estimated (generic adversary or card without HP).
 * @property {number} atk Attack bonus.
 * @property {string} danno Damage dice.
 * @property {string} dt Damage type: fis or mag.
 * @property {string} attNome Attack name.
 * @property {string} gitt Attack range.
 * @property {number} x Minion rule: damage that defeats one more Minion.
 * @property {string} hx Reduced damage of a Horde.
 * @property {number} pf Hit Points marked.
 * @property {number} st Stress marked.
 * @property {boolean} out Defeated.
 * @property {string} last Text of the last roll or damage on this combatant.
 * @property {number} [mem] Members of a Minion group.
 * @property {number} [dead] Defeated members of a Minion group.
 */

/** Text of the Hit Points marked for each damage level (see `damageMarks`). */
export const MARK_TEXT = ['nessun PF', '1 PF (Minore)', '2 PF (Maggiore)', '3 PF (Grave)', '4 PF (danno massiccio)'];

/** Rolls one die with `faces` faces. */
export const rollDie = (faces, random = Math.random) => 1 + Math.floor(random() * faces);

/**
 * Rolls a dice expression such as "2d6+3" (at most 40 dice) or a fixed number such as "5".
 * @param {string} expression
 * @param {() => number} [random]
 * @returns {{rolls: number[], b: number, sum: number, max: number} | null} `b` is the bonus, `sum` the dice total and `max` the highest the dice could give; null if unreadable.
 */
export function rollDice(expression, random = Math.random) {
  const text = String(expression || '').replace(/\s/g, '');
  const m = text.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (m) {
    const count = Math.min(+(m[1] || 1), 40);
    const faces = +m[2];
    const bonus = +(m[3] || 0);
    const rolls = Array.from({ length: count }, () => rollDie(faces, random));
    return { rolls, b: bonus, sum: rolls.reduce((a, x) => a + x, 0), max: count * faces };
  }
  return /^-?\d+$/.test(text) ? { rolls: [], b: +text, sum: 0, max: 0 } : null;
}

/** A roll as text: "[3, 5] +4", with " +12 crit" added for a critical hit. */
export const describeRoll = (roll, crit) =>
  `[${roll.rolls.join(', ')}]${crit && roll.max ? ` +${roll.max} crit` : ''}${roll.b ? (roll.b > 0 ? ' +' : ' ') + roll.b : ''}`;

/** Total of a roll (dice plus bonus). */
export const rollTotal = (roll) => roll.sum + roll.b;

/**
 * Hit Points a hit marks, from its damage and the thresholds (SRD): 1 below the Major threshold,
 * 2 from it, 3 from the Severe threshold, 4 for massive damage (twice the Severe threshold) when that rule is on.
 */
export function damageMarks(damage, major, severe, massive = false) {
  if (damage <= 0) return 0;
  if (massive && damage >= 2 * severe) return 4;
  return damage >= severe ? 3 : damage >= major ? 2 : 1;
}

/**
 * An adversary made up from its type and Tier, for when no card is used. Values come from the SRD tables.
 * @returns {object} Something that looks like an adversary card.
 */
export function genericAdversary(type, tier) {
  const bench = BENCH[tier] || BENCH[1];
  if (type === 'Minion') {
    const example = MINION_EXAMPLES[tier] || MINION_EXAMPLES[1];
    return { tipo: type, nome: 'Minion generico', diff: example.diff, atk: example.atk, danno: String(example.dmg), dt: 'fis', x: example.x || 0, pf: 1, stress: 1 };
  }
  return { tipo: type, nome: type + ' generico', diff: bench.diff, mag: bench.th[0], gra: bench.th[1], atk: bench.atk, danno: bench.mid, dt: 'fis' };
}

/**
 * Makes a combatant from an adversary.
 * @param {object} adversary Adversary card (or a generic one).
 * @param {boolean} generic True if the adversary is a generic one: its values are shown as estimated.
 * @param {Combatant[]} existing The combatants already in the fight, to number copies ("Goblin #2").
 * @returns {Combatant}
 */
export function createCombatant(adversary, generic, existing) {
  const copies = existing.filter((c) => c.ref === (adversary.id || adversary.tipo)).length;
  return {
    cid: newId(),
    ref: adversary.id || adversary.tipo,
    orig: adversary.nome || adversary.tipo,
    nome: (adversary.nome || adversary.tipo) + (copies ? ` #${copies + 1}` : ''),
    tipo: adversary.tipo,
    diff: +adversary.diff || 11,
    mag: +adversary.mag || 0,
    gra: +adversary.gra || 0,
    pfMax: +adversary.pf || (adversary.tipo === 'Minion' ? 1 : 5),
    stMax: +adversary.stress || 3,
    est: !adversary.pf || generic,
    atk: +adversary.atk || 0,
    danno: adversary.danno || '1d6',
    dt: adversary.dt || 'fis',
    attNome: adversary.attNome || 'Attacco',
    gitt: adversary.gitt || 'Melee',
    x: +adversary.x || 0,
    hx: adversary.hx || '',
    pf: 0,
    st: 0,
    out: false,
    last: '',
  };
}

/** Makes one group of Minions with `size` members, named "Goblin · gruppo 2". */
function createMinionGroup(adversary, generic, size, existing) {
  const group = createCombatant(adversary, generic, existing);
  const base = adversary.nome || adversary.tipo;
  const groupNumber = existing.filter((c) => c.ref === group.ref && c.mem != null).length + 1;
  group.mem = Math.max(1, size);
  group.dead = 0;
  group.nome = `${base} · gruppo ${groupNumber}`;
  return group;
}

/**
 * Splits `count` Minions in groups as big as the party and returns the new combatants.
 * @param {object} adversary
 * @param {boolean} generic
 * @param {number} count How many Minions in total.
 * @param {number} partySize Number of PCs: the size of a full group.
 * @param {Combatant[]} existing Combatants already in the fight.
 * @returns {Combatant[]}
 */
export function createMinionGroups(adversary, generic, count, partySize, existing) {
  const size = Math.max(1, +partySize || 4);
  const all = existing.slice();
  const created = [];
  for (let left = count; left > 0; left -= size) {
    const group = createMinionGroup(adversary, generic, Math.min(size, left), all);
    all.push(group);
    created.push(group);
  }
  return created;
}

/** Gives a Minion combatant saved by an earlier version its group fields (in place). */
export function ensureGroup(combatant) {
  if (combatant.tipo === 'Minion' && combatant.mem == null) {
    combatant.mem = 1;
    combatant.dead = combatant.out ? 1 : 0;
  }
  return combatant;
}

/** The features of a combatant: the Minion/Horde rule and the features of its card (empty for a generic adversary). */
export function combatantFeatures(combatant, card) {
  return card
    ? [...autoFeatures(card), ...(card.feat || []).filter((f) => f.n || f.d)]
    : autoFeatures({ tipo: combatant.tipo, x: combatant.x, hx: combatant.hx });
}

/** True when a Horde has marked half of its HP or more and so uses its reduced damage. */
export const hordeReduced = (c) => c.tipo === 'Horde' && !!c.hx && c.pf >= Math.ceil(c.pfMax / 2);

/** The damage dice a combatant rolls now. */
export const currentDamage = (c) => (hordeReduced(c) ? c.hx : c.danno);

/**
 * A combatant attacks: rolls d20 + ATK and the damage. Sets `last` on the combatant.
 * @returns {{text: string, level: 'hit'|'crit'}} The text for the log and its level.
 */
export function attackWith(c, random = Math.random) {
  const d20 = rollDie(20, random);
  const total = d20 + c.atk;
  const crit = d20 === 20;
  let text = `${c.nome} → d20 ${d20} ${c.atk >= 0 ? '+' : ''}${c.atk} = ${total}${crit ? '' : ' (colpisce se ≥ Evasione del PG)'} · `;
  const roll = rollDice(currentDamage(c), random);
  if (!roll) {
    text += `il danno «${c.danno}» non è leggibile`;
    c.last = text;
    return { text, level: 'hit' };
  }
  const damage = roll.sum + roll.b + (crit ? roll.max : 0);
  text += `${crit ? '20 NATURALE, CRITICO! ' : ''}${roll.rolls.length ? `danno ${describeRoll(roll, crit)} = ${damage}` : `danno fisso ${damage}`} ${c.dt}`;
  if (c.tipo === 'Minion') {
    ensureGroup(c);
    const alive = c.mem - c.dead;
    if (alive > 1) text += ` ciascuno · in gruppo (${alive} vivi): ${alive * damage} ${c.dt}`;
  }
  c.last = text;
  return { text, level: crit ? 'crit' : 'hit' };
}

/**
 * A combatant takes damage: a normal adversary marks HP from its thresholds; a Minion group loses members
 * (1, plus one more for every X damage). Sets `last` and `out` on the combatant.
 * @param {Combatant} c
 * @param {number} amount Damage taken; zero or less does nothing.
 * @returns {{text: string, level: 'hit'} | null}
 */
export function damageCombatant(c, amount) {
  if (!(amount > 0)) return null;
  let text;
  if (c.tipo === 'Minion') {
    ensureGroup(c);
    const alive = c.mem - c.dead;
    const kills = 1 + (c.x ? Math.floor(amount / c.x) : 0);
    const defeated = Math.min(kills, alive);
    const overflow = kills - defeated;
    c.dead += defeated;
    c.out = c.dead >= c.mem;
    c.pf = c.out ? c.pfMax : 0;
    text = `${c.nome} subisce ${amount}: abbattuti ${defeated}${c.x ? ` (1 + ${Math.floor(amount / c.x)} extra con Minion (${c.x}))` : ''} · restano ${c.mem - c.dead}/${c.mem}${overflow > 0 ? ` · altri ${overflow} da abbattere in un gruppo vicino a portata` : ''}`;
  } else {
    const marks = damageMarks(amount, c.mag, c.gra, false);
    c.pf = Math.min(c.pfMax, c.pf + marks);
    if (c.pf >= c.pfMax) c.out = true;
    text = `${c.nome} subisce ${amount} danni → segna ${MARK_TEXT[marks]}${c.out ? ' · SCONFITTO' : ` (PF ${c.pf}/${c.pfMax})`}`;
  }
  c.last = text;
  return { text, level: 'hit' };
}

/** Cost in Fear and Stress of using a feature (see featureCost). */
export const useCost = featureCost;

/** Matches a dice expression inside a text, such as "2d6+3" or "d8". */
const DICE_IN_TEXT = /\b(\d*d\d+(?:\s*[+\-]\s*\d+(?!\d|\s*d\d))?)(?![\w])/gi;

/**
 * Splits a text into plain pieces and dice expressions, so the dice can be shown as buttons.
 * @param {string} text
 * @returns {({text: string} | {dice: string, label: string})[]} `dice` is the expression without spaces, `label` as written.
 */
export function splitDice(text) {
  const parts = [];
  let last = 0;
  for (const m of String(text).matchAll(DICE_IN_TEXT)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ dice: m[0].replace(/\s/g, ''), label: m[0] });
    last = m.index + m[0].length;
  }
  if (last < String(text).length) parts.push({ text: String(text).slice(last) });
  return parts;
}
