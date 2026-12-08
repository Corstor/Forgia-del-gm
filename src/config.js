'use strict';
/**
 * Central configuration: ports, folders and the mapping between card kinds and JSON files.
 * Nothing in this file has side effects, so it can be required from anywhere.
 */
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');

module.exports = {
  /** TCP port. Override with the PORT environment variable. */
  PORT: Number(process.env.PORT) || 8080,

  /** Network interface. Use HOST=0.0.0.0 to reach the server from other devices on the LAN. */
  HOST: process.env.HOST || 'localhost',

  /** Folder holding the JSON files with the saved data. Override with FORGIA_DATA_DIR (the integration tests do). */
  DATA_DIR: process.env.FORGIA_DATA_DIR || path.join(ROOT_DIR, 'data'),

  /** Folder with the built Vue frontend (output of `npm run build`). */
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),

  /** Folder with the previous vanilla-JS frontend, served at /legacy until the Vue port is complete. */
  LEGACY_DIR: path.join(ROOT_DIR, 'legacy'),

  /** Maximum size of a JSON request body. Bigger bodies are rejected with HTTP 413. */
  JSON_BODY_LIMIT: '2mb',

  /**
   * Card kind -> JSON file (inside DATA_DIR) that stores the cards of that kind.
   * Kinds: adv = adversary, env = environment, npc = NPC, enc = encounter.
   */
  CARD_FILES: {
    adv: 'avversari.json',
    env: 'ambienti.json',
    npc: 'npc.json',
    enc: 'incontri.json',
  },

  /**
   * Collection name -> JSON file (inside DATA_DIR). Each file is an array of objects with an `id` and a `nome`:
   *   equip       groups of the Equipaggiamento tab:  { id, nome, desc, items }
   *   domini      groups of the Carte di dominio tab: { id, nome, desc, cards }
   *   personaggi  player character sheets
   */
  COLLECTION_FILES: {
    equip: 'equipaggiamento.json',
    domini: 'carte-di-dominio.json',
    personaggi: 'personaggi.json',
  },

  /** JSON file with the shared state (Reference tab and the GM's Fear counter). */
  STATE_FILE: 'stato.json',

  /** Allowed shape of a card id. Prevents path tricks and absurdly long ids. */
  ID_PATTERN: /^[\w\-.~:@+]{1,120}$/,

  /** Range accepted for the Fear counter. */
  FEAR_MIN: 0,
  FEAR_MAX: 12,
};
