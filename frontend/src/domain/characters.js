/**
 * Player characters (Personaggi tab): classes, traits and small helpers. Pure data and functions.
 */

/** Classes of the core book. */
export const CORE_CLASSES = ['Bard', 'Druid', 'Guardian', 'Ranger', 'Rogue', 'Seraph', 'Sorcerer', 'Warrior', 'Wizard'];

/** Classes added by Hope & Fear. */
export const HOPE_AND_FEAR_CLASSES = ['Assassin', 'Brawler', 'Warlock', 'Witch'];

/** The six traits: key in the character, Italian name. */
export const TRAITS_OF_CHARACTER = [
  { key: 'agi', label: 'Agilità' },
  { key: 'str', label: 'Forza' },
  { key: 'fin', label: 'Finezza' },
  { key: 'ist', label: 'Istinto' },
  { key: 'pre', label: 'Presenza' },
  { key: 'con', label: 'Conoscenza' },
];

/** Values a new character starts with. */
export const NEW_CHARACTER_DEFAULTS = { stress: '6', hope: '6', prof: '1' };

/** Texts of the character sheet that are shown only when filled: title and key in the character. */
export const CHARACTER_TEXT_SECTIONS = [
  ['Esperienze', 'esp'], ['Armi', 'armi'], ['Armatura indossata', 'armatura'], ['Inventario', 'inv'], ['Oro', 'oro'],
  ['Carte di dominio', 'carte'], ['Background', 'bg'], ['Legami', 'leg'], ['Note del GM', 'note'],
];

/** The Tier of a level: 1 for level 1, 2 for 2-4, 3 for 5-7, 4 for 8-10. Empty when there is no level. */
export const tierOfLevel = (level) => (!level ? '' : +level <= 1 ? 1 : +level <= 4 ? 2 : +level <= 7 ? 3 : 4);

/** The class of a character: the custom one if written, else the chosen one. */
export const classOf = (character) => (character.classec || '').trim() || character.classe || '';

/** A trait value with its sign ("+2", "-1"); "—" when empty. */
export const signedTrait = (value) => (value === '' || value == null ? '—' : (+value >= 0 ? '+' : '') + +value);

/** A value for display: "—" when empty. */
export const orDash = (value) => (value === '' || value == null ? '—' : value);

/**
 * The line under the name of a character in the archive list: class, subclass and level.
 * @param {object} c Character.
 */
export function characterSummary(c) {
  const cls = classOf(c);
  return [cls && (cls + (c.sotto ? ' · ' + c.sotto : '')), c.liv && `Livello ${c.liv} (Tier ${tierOfLevel(c.liv)})`].filter(Boolean).join(' · ');
}
