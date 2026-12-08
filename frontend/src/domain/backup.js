/**
 * Backup of the whole archive as one JSON file: what the file contains, and how a file is read back.
 * Pure functions: the stores are not touched here (see services/backup.js).
 */
import { CHANGELOG, VERSION } from './changelog.js';
import { EQUIPMENT_CATEGORY } from './equipment.js';
import { newId } from './cards.js';

/** Kinds of card that can be imported. */
const CARD_KINDS = ['adv', 'env', 'npc', 'enc'];
/** Same rule the server applies to ids: anything else gets a new id. */
const VALID_ID = /^[\w\-.~:@+]{1,120}$/;

const copy = (x) => JSON.parse(JSON.stringify(x));
const isObject = (x) => x && typeof x === 'object';
const validId = (id) => (typeof id === 'string' && VALID_ID.test(id) ? id : newId());

/**
 * The content of the backup file.
 *
 * @param {object} data Everything that is saved: `cards`, `equipment`, `domains`, `folders`, `characters`,
 *   `characterGroups` and `reference`.
 * @returns {object} Plain object ready for `JSON.stringify`.
 */
export function buildBackup(data) {
  return {
    app: 'forgia-del-gm',
    versione: 1,
    app_versione: VERSION,
    app_data: CHANGELOG[0].date,
    esportato: new Date().toISOString(),
    schede: copy(data.cards),
    equipaggiamento: copy(data.equipment),
    carte_dominio: copy(data.domains),
    cartelle: copy(data.folders),
    personaggi: copy(data.characters),
    gruppi_pg: copy(data.characterGroups),
    riferimento: copy(data.reference),
  };
}

/** File name of a backup made on `date`: forgia-archivio-2026-12-03.json. */
export const backupFileName = (date = new Date()) => `forgia-archivio-${date.toISOString().slice(0, 10)}.json`;

/**
 * @typedef {object} ParsedBackup
 * @property {object[]} cards Cards (adversaries, environments, NPCs, encounters), each with a valid id.
 * @property {object[]} equipment Equipment groups, with their items.
 * @property {object[]} domains Domain card groups, with their cards.
 * @property {{id: string, nome: string, pin: boolean}[]} folders
 * @property {object[]} characters Player characters.
 * @property {{id: string, nome: string, desc: string}[]} characterGroups
 * @property {number} skipped Cards in the file that were not recognised.
 * @property {object|null} reference Price list and notes of the Reference tab, if the file has them.
 */

/**
 * Reads the text of a backup file. The file can be a whole backup or just a list of cards.
 * Elements that are not recognised are dropped; ids that are missing or invalid are replaced.
 *
 * @param {string} text Content of the file.
 * @returns {{error: string} | ParsedBackup}
 */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'Il file non è un JSON valido.' };
  }

  const whole = !Array.isArray(data);
  const list = (key) => (whole && Array.isArray(data?.[key]) ? data[key] : []);
  const cardList = Array.isArray(data) ? data : Array.isArray(data?.schede) ? data.schede
    : Array.isArray(data?.equipaggiamento) || Array.isArray(data?.carte_dominio) || Array.isArray(data?.personaggi) ? [] : null;
  if (!cardList) return { error: 'Non trovo un elenco di schede nel file.' };

  const named = (x) => isObject(x) && typeof x.nome === 'string';
  const withId = (x) => ({ ...copy(x), id: validId(x.id) });

  const cards = cardList.filter((x) => isObject(x) && CARD_KINDS.includes(x.kind) && typeof x.nome === 'string').map(withId);

  const equipment = list('equipaggiamento').filter(named).map((g) => {
    const group = withId(g);
    group.items = Array.isArray(group.items)
      ? group.items
        .map((o) => (o && o.cat === 'consumabile' ? { ...o, cat: 'provvista' } : o))
        .filter((o) => isObject(o) && EQUIPMENT_CATEGORY[o.cat])
        .map((o) => ({ ...o, id: typeof o.id === 'string' ? o.id : newId() }))
      : [];
    return group;
  });

  const domains = list('carte_dominio').filter(named).map((g) => {
    const group = withId(g);
    group.cards = Array.isArray(group.cards)
      ? group.cards.filter(named).map((o) => ({ ...o, id: typeof o.id === 'string' ? o.id : newId() }))
      : [];
    return group;
  });

  const idAndName = (x) => x && typeof x.id === 'string' && typeof x.nome === 'string';
  const folders = list('cartelle').filter(idAndName).map((f) => ({ id: f.id, nome: f.nome, pin: !!f.pin }));
  const characters = list('personaggi').filter(named).map(withId);
  const characterGroups = list('gruppi_pg').filter(idAndName).map((g) => ({ id: g.id, nome: g.nome, desc: String(g.desc || '') }));
  const reference = whole && data?.riferimento && typeof data.riferimento === 'object' ? data.riferimento : null;

  return { cards, equipment, domains, folders, characters, characterGroups, skipped: cardList.length - cards.length, reference };
}

/**
 * Turns the Reference data of a backup into the shape the app uses (every value a string).
 * @param {object} reference
 * @returns {{listino: {v: string, p: string}[], note: string}}
 */
export function cleanReference(reference) {
  return {
    listino: Array.isArray(reference.listino) ? reference.listino.map((x) => ({ v: String(x?.v ?? ''), p: String(x?.p ?? '') })) : [],
    note: String(reference.note ?? ''),
  };
}
