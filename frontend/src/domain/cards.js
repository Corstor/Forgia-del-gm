/**
 * The cards of the archive (adversaries, environments, NPCs, encounters): how a new one looks,
 * how two cards are compared and how cards refer to each other. Pure functions: whenever a function
 * needs the other cards of the archive it receives them as an argument.
 */

import { typeLabel } from './constants.js';

/**
 * @typedef {object} Card
 * @property {string} [id] Present once the card has been saved.
 * @property {'adv'|'env'|'npc'|'enc'} kind
 * @property {string} nome
 * @property {number} [upd] Time of the last save (ms since epoch).
 */

/** A new random id. */
export const newId = () =>
  crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

/** Factories for an empty card of each editable kind. */
export const BLANK = {
  adv: () => ({
    kind: 'adv', nome: '', tier: 1, tipo: 'Standard', desc: '', motivi: '', diff: 11, mag: 7, gra: 12, pf: '', stress: '',
    atk: 1, attNome: '', gitt: 'Melee', danno: '1d8+3', dt: 'fis', x: '', hx: '', esp: '',
    feat: [{ n: '', t: 'Azione', ct: 'Nessuno', pc: '0', sc: '0', p: false, d: '' }],
    note: '',
  }),
  env: () => ({
    kind: 'env', nome: '', tier: 1, tipo: 'Exploration', desc: '', impulsi: '', diff: 11, avv: '',
    feat: [{ n: '', t: 'Passiva', p: false, d: '', q: '' }],
    avvRefs: [], cd: [], legami: '', segreti: '',
  }),
  npc: () => ({
    kind: 'npc', nome: '', parole: '', parla: '', ricordo: '', ruolo: '', luogo: '', fazione: '',
    ob: [{ a: '', b: '' }], aspetto: '', strani: '', probChi: '', probCome: '',
    leg: [{ a: '', b: '' }], segreto: '', emerge: '', chiSa: '', combatte: '', esp: '',
    reg: [{ a: '', b: '', c: '' }],
  }),
};

/** Factories for an empty row of each list of a card (features, goals, countdowns, bonds, log). */
export const BLANK_ROW = {
  feat: (kind) => (kind === 'env'
    ? { n: '', t: 'Passiva', p: false, d: '', q: '' }
    : { n: '', t: 'Azione', ct: 'Nessuno', pc: '0', sc: '0', p: false, d: '' }),
  ob: () => ({ a: '', b: '' }),
  cd: () => ({ n: '', v: '4', tipo: 'Standard', desc: '', eff: '' }),
  leg: () => ({ a: '', b: '' }),
  reg: () => ({ a: '', b: '', c: '' }),
};

/**
 * JSON of a card with the keys sorted and without the save time, so that two cards with the same
 * content give the same text whatever the order of their keys.
 * @param {object} card
 */
export const stable = (card) =>
  JSON.stringify(card, (k, v) => (k === 'upd'
    ? undefined
    : v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]]))
      : v));

/** True when two cards have the same content (the save time is ignored). */
export const sameContent = (a, b) => stable(a) === stable(b);

/** Case-insensitive comparison of cards by name, for `Array.prototype.sort`. */
export const byName = (a, b) => (a.nome || '').localeCompare(b.nome || '');

/**
 * The adversaries linked to an environment (`avvRefs`) that still exist in the archive.
 * @param {object} env Environment card.
 * @param {Card[]} cards Every card of the archive.
 * @returns {Card[]}
 */
export const linkedAdversaries = (env, cards) =>
  (env.avvRefs || []).map((id) => cards.find((c) => c.id === id)).filter(Boolean);

/**
 * Name of a row of an encounter: the name of the linked adversary if it still exists, otherwise the name typed in the row.
 * @param {{ref?: string, nome: string}} row
 * @param {Card[]} cards Every card of the archive.
 */
export const rowName = (row, cards) => {
  const adv = row.ref && cards.find((c) => c.id === row.ref);
  return adv ? adv.nome : row.nome;
};

/**
 * The adversary an NPC fights as: the one linked by id, otherwise the one whose name matches
 * the text typed in "Se combatte" (ignoring case and spaces at the ends).
 *
 * @param {object} npc NPC card.
 * @param {Card[]} cards Every card of the archive.
 * @returns {Card|undefined}
 */
export function combatAdversary(npc, cards) {
  const byRef = npc.combatteRef && cards.find((c) => c.id === npc.combatteRef);
  if (byRef) return byRef;
  const wanted = String(npc.combatte || '').trim().toLowerCase();
  return cards.find((c) => c.kind === 'adv' && (c.nome || '').trim().toLowerCase() === wanted);
}

/* ---------- tags ---------- */

/** The labels ("etichette") of a card. Old cards have none. */
export const tagsOf = (card) => (Array.isArray(card.tags) ? card.tags : []);

/**
 * Adds a label to a card (in place). Commas are replaced by spaces, the text is trimmed and cut to 40 characters,
 * and a label that is already there (ignoring case) is not added twice.
 *
 * @param {object} card
 * @param {string} text
 * @returns {boolean} True if a label was added.
 */
export function addTag(card, text) {
  const tag = String(text || '').replace(/,/g, ' ').trim().slice(0, 40);
  if (!tag) return false;
  card.tags = tagsOf(card).slice();
  if (card.tags.some((x) => x.toLowerCase() === tag.toLowerCase())) return false;
  card.tags.push(tag);
  return true;
}

/* ---------- summaries ---------- */

/** How many adversaries an encounter has, counting every copy. */
export const encounterCount = (enc) => (enc.rows || []).reduce((sum, x) => sum + (+x.n || 0), 0);

/**
 * One line that describes a card in the lists of the archive.
 * @param {object} card
 * @param {object[]} cards Every card of the archive (to name the environment of an encounter).
 */
export function cardSubtitle(card, cards) {
  if (card.kind === 'enc') {
    const n = encounterCount(card);
    const env = cards.find((c) => c.id === card.env);
    return [`${n} ${n === 1 ? 'avversario' : 'avversari'} · ${card.pg} PG · Tier ${card.tier}`, env && env.nome].filter(Boolean).join(' · ');
  }
  if (card.kind === 'adv') return `Tier ${card.tier} · ${typeLabel(card.tipo)} · Diff ${card.diff} · ${card.danno} ${card.dt}`;
  if (card.kind === 'env') return `Tier ${card.tier} · ${typeLabel(card.tipo)} · Diff ${card.diff}`;
  return [card.parole, card.ricordo].filter(Boolean).join(' — ') || card.ruolo || '';
}
