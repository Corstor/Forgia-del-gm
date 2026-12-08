/**
 * Domain cards (Carte di dominio tab): the domains of the game, and how the cards of a group are sorted and grouped.
 * "Domain" here is the Daggerheart class domain (Arcana, Blade, ...), not the programming meaning.
 */

/** Domains of the core book and their colour. */
export const CORE_DOMAINS = [
  { name: 'Arcana', color: '#7b4fa8' },
  { name: 'Blade', color: '#b8323b' },
  { name: 'Bone', color: '#8a8f98' },
  { name: 'Codex', color: '#2f6fb3' },
  { name: 'Grace', color: '#c4508f' },
  { name: 'Midnight', color: '#3a3550' },
  { name: 'Sage', color: '#3f8a4f' },
  { name: 'Splendor', color: '#c9a227' },
  { name: 'Valor', color: '#d8742c' },
];

/** Domains added by Hope & Fear. */
export const HOPE_AND_FEAR_DOMAINS = [{ name: 'Dread', color: '#4b2a3f' }];

/** Every known domain, in the order they are shown. */
export const DOMAINS = [...CORE_DOMAINS, ...HOPE_AND_FEAR_DOMAINS];

/** Domain name -> colour. */
export const DOMAIN_COLOR = Object.fromEntries(DOMAINS.map((d) => [d.name, d.color]));

/** Colour of a domain that is not in the books (a custom one). */
export const CUSTOM_DOMAIN_COLOR = '#8a6d3b';

/** Types of domain card. */
export const DOMAIN_CARD_TYPES = ['Ability (Abilità)', 'Spell (Incantesimo)', 'Grimoire (Grimorio)'];

/**
 * @typedef {object} DomainCard
 * @property {string} id
 * @property {string} nome
 * @property {string} [dom] Domain chosen from the list.
 * @property {string} [domc] Custom domain: when written, it wins over `dom`.
 * @property {string} [liv] Level, 1 to 10.
 * @property {string} [tipo]
 * @property {string} [rc] Recall cost (Stress).
 * @property {string} [eff] Effect.
 * @property {string} [desc] Notes.
 */

/** The domain a card belongs to: the custom one if written, else the chosen one, else "Senza dominio". */
export const domainOf = (card) => (card.domc || '').trim() || card.dom || 'Senza dominio';

/** Colour of the domain of a card. */
export const colorOf = (card) => DOMAIN_COLOR[domainOf(card)] || CUSTOM_DOMAIN_COLOR;

/** Sorts cards by level, then by name. */
export const byLevel = (a, b) => (+a.liv || 0) - (+b.liv || 0) || (a.nome || '').localeCompare(b.nome || '');

/**
 * Splits the cards of a group by domain. The known domains come first in the order of the books,
 * then the custom ones alphabetically; the cards of each domain are sorted by level.
 *
 * @param {DomainCard[]} cards
 * @returns {{domain: string, color: string, cards: DomainCard[]}[]}
 */
export function groupByDomain(cards) {
  const byDomain = {};
  cards.forEach((c) => { (byDomain[domainOf(c)] = byDomain[domainOf(c)] || []).push(c); });
  const order = [
    ...DOMAINS.map((d) => d.name).filter((d) => byDomain[d]),
    ...Object.keys(byDomain).filter((d) => !DOMAIN_COLOR[d]).sort(),
  ];
  return order.map((domain) => ({ domain, color: DOMAIN_COLOR[domain] || CUSTOM_DOMAIN_COLOR, cards: byDomain[domain].sort(byLevel) }));
}

/** True when the text (already lower case) is found in the card or in the name of its domain. */
export const domainCardMatches = (card, query) =>
  !query || JSON.stringify(card).toLowerCase().includes(query) || domainOf(card).toLowerCase().includes(query);

/**
 * The two values of the domain fields of the card form: the one from the list and the custom one.
 * A card saved with a name that is not in the list shows it in the custom field.
 *
 * @param {string} domain Domain of an existing card, or the domain of the section where "+ Carta" was pressed.
 * @param {string} [custom] The `domc` of an existing card.
 * @returns {{dom: string, domc: string}}
 */
export function splitDomainFields(domain, custom = '') {
  const known = !!DOMAIN_COLOR[domain];
  return { dom: known ? domain : '', domc: custom || (!known && domain ? domain : '') };
}
