/**
 * Equipment groups (Equipaggiamento tab): the catalogue of categories and the data cleaning shared by the store and the view.
 */
import { RANGES } from './constants.js';

/** Attributes (traits) of Daggerheart: [English name, Italian name]. */
export const TRAITS = [
  ["Agility", "Agilità"],
  ["Strength", "Forza"],
  ["Finesse", "Finezza"],
  ["Instinct", "Istinto"],
  ["Presence", "Presenza"],
  ["Knowledge", "Conoscenza"],
];

/** Rarities of magic items. */
export const RARITIES = ["Comune", "Non comune", "Raro", "Leggendario"];

/**
 * The categories of the Equipaggiamento tab and the fields of an item of each category.
 * A field has a `type`: text, area (long text), num, sel (one of `options`) or tier (Tier 1-4).
 *
 * @typedef {{key: string, label: string, type: 'text'|'area'|'num'|'sel'|'tier', placeholder?: string, options?: string[]}} EquipmentField
 * @type {{id: string, plural: string, singular: string, fields: EquipmentField[]}[]}
 */
export const EQUIPMENT_CATEGORIES = [
  {
    id: "arma",
    plural: "Armi",
    singular: "Arma",
    fields: [
      { key: "nome", label: "Nome", type: "text", placeholder: "Spada lunga" },
      { key: "tier", label: "Tier", type: "tier" },
      { key: "slot", label: "Uso", type: "sel", options: ["Primaria", "Secondaria"] },
      {
        key: "tratto",
        label: "Tratto",
        type: "sel",
        options: ["Agility (Agilità)", "Strength (Forza)", "Finesse (Finezza)", "Instinct (Istinto)", "Presence (Presenza)", "Knowledge (Conoscenza)"],
      },
      { key: "gitt", label: "Gittata", type: "sel", options: RANGES },
      { key: "danno", label: "Danno", type: "text", placeholder: "d8+3" },
      { key: "dt", label: "Tipo danno", type: "sel", options: ["fis", "mag"] },
      { key: "imp", label: "Impugnatura", type: "sel", options: ["Una mano", "Due mani"] },
      { key: "feat", label: "Caratteristica", type: "area", placeholder: "Es. Affidabile: +1 ai tiri d'attacco" },
      { key: "prezzo", label: "Prezzo", type: "text", placeholder: "2 manciate" },
      { key: "desc", label: "Descrizione", type: "area" },
    ],
  },
  {
    id: "armatura",
    plural: "Armature",
    singular: "Armatura",
    fields: [
      { key: "nome", label: "Nome", type: "text", placeholder: "Cotta di maglia" },
      { key: "tier", label: "Tier", type: "tier" },
      { key: "mag", label: "Soglia Maggiore base", type: "num", placeholder: "7" },
      { key: "gra", label: "Soglia Grave base", type: "num", placeholder: "15" },
      { key: "punti", label: "Punteggio armatura", type: "num", placeholder: "4" },
      { key: "feat", label: "Caratteristica", type: "area", placeholder: "Es. Pesante: −1 all'Evasione" },
      { key: "prezzo", label: "Prezzo", type: "text", placeholder: "2 manciate" },
      { key: "desc", label: "Descrizione", type: "area" },
    ],
  },
  {
    id: "provvista",
    plural: "Provviste",
    singular: "Provvista",
    fields: [
      { key: "nome", label: "Nome", type: "text", placeholder: "Razioni da viaggio, pozione minore" },
      { key: "qta", label: "Quantità", type: "text", placeholder: "5" },
      { key: "effetto", label: "Effetto (se ne ha uno)", type: "area", placeholder: "Es. Libera 1d4 PF" },
      { key: "prezzo", label: "Prezzo", type: "text", placeholder: "1 manciata" },
      { key: "desc", label: "Descrizione", type: "area" },
    ],
  },
  {
    id: "tesoro",
    plural: "Tesori",
    singular: "Tesoro",
    fields: [
      { key: "nome", label: "Nome", type: "text", placeholder: "Calice d'argento" },
      { key: "valore", label: "Valore", type: "text", placeholder: "1 sacco" },
      { key: "luogo", label: "Dove si trova", type: "text", placeholder: "Cripta sotto il guado" },
      { key: "desc", label: "Descrizione", type: "area" },
    ],
  },
  {
    id: "magico",
    plural: "Oggetti magici",
    singular: "Oggetto magico",
    fields: [
      { key: "nome", label: "Nome", type: "text", placeholder: "Anello del silenzio" },
      { key: "tier", label: "Tier", type: "tier" },
      { key: "rar", label: "Rarità", type: "sel", options: ["Comune", "Non comune", "Raro", "Leggendario"] },
      { key: "effetto", label: "Effetto", type: "area", placeholder: "Es. Una volta per riposo diventi Hidden" },
      { key: "prezzo", label: "Prezzo o valore", type: "text" },
      { key: "desc", label: "Descrizione", type: "area" },
    ],
  },
];

/** Category id -> category. */
export const EQUIPMENT_CATEGORY = Object.fromEntries(EQUIPMENT_CATEGORIES.map((c) => [c.id, c]));

/**
 * Brings a group saved by an earlier version up to date (in place): the old category "consumabile" is now "provvista".
 * @param {{items?: {cat: string}[]}} group
 * @returns {object} The same group.
 */
export function normalizeEquipmentGroup(group) {
  (group.items || []).forEach((item) => {
    if (item.cat === 'consumabile') item.cat = 'provvista';
  });
  return group;
}

/** The details of an item on one line: Tier, slot, trait, range, damage, price... depending on its category. */
export function equipmentLine(item) {
  const parts = [];
  if (item.cat === 'arma') parts.push(item.tier && 'T' + item.tier, item.slot, item.tratto, item.gitt, item.danno && item.danno + ' ' + (item.dt || ''), item.imp);
  else if (item.cat === 'armatura') parts.push(item.tier && 'T' + item.tier, (item.mag || item.gra) && `Soglie ${item.mag || '—'}/${item.gra || '—'}`, item.punti && `Armatura ${item.punti}`);
  else if (item.cat === 'provvista') parts.push(item.rar, item.qta && '×' + item.qta);
  else if (item.cat === 'tesoro') parts.push(item.valore, item.luogo);
  else parts.push(item.tier && 'T' + item.tier, item.rar);
  if (item.prezzo && item.cat !== 'tesoro') parts.push(item.prezzo);
  return parts.filter(Boolean).join(' · ');
}

/** Feature and effect of an item, joined with a dash. */
export const equipmentText = (item) => [item.feat, item.effetto].filter(Boolean).join(' — ');

/** True when the text (already lower case) is found anywhere in the item. */
export const itemMatches = (item, query) => !query || JSON.stringify(item).toLowerCase().includes(query);
