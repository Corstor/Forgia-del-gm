/**
 * Domain constants of the Daggerheart adversary / environment / NPC tools.
 * Pure data: no logic and no framework code, so it can be imported from anywhere.
 */

/** SRD reference values per Tier ("Adversary Stats by Tier"): attack bonus, Difficulty, thresholds [major, severe], damage range [low, high] and a mid-range damage. */
export const BENCH = {
  1: { atk: 1, diff: 11, th: [7, 12], dmg: ["1d6+2", "1d12+4"], mid: "1d8+3" },
  2: { atk: 2, diff: 14, th: [10, 20], dmg: ["2d6+3", "2d12+4"], mid: "2d8+4" },
  3: { atk: 3, diff: 17, th: [20, 32], dmg: ["3d8+3", "3d12+5"], mid: "3d10+4" },
  4: { atk: 4, diff: 20, th: [25, 45], dmg: ["4d8+10", "4d12+15"], mid: "4d10+12" },
};

/** Adversary type -> short Italian description shown next to the type selector. */
export const ADV_T = {
  Bruiser: "Bruto: resistente, colpisce forte",
  Horde: "Orda: un gruppo che agisce come uno solo",
  Leader: "Leader: comanda e fa agire altri avversari",
  Minion: "Gregario: cade al primo danno, conta il numero",
  Ranged: "A distanza: fragile da vicino, pericoloso da lontano",
  Skulk: "Furtivo: si muove, sfrutta le aperture",
  Social: "Sociale: sfida fatta di parole e pressioni",
  Solo: "Solitario: regge una scena da solo",
  Standard: "Standard: il nemico tipico",
  Support: "Supporto: potenzia alleati o ostacola i PG",
};

/** Battle points that one adversary of each type costs in an encounter (Minions are counted per group, see encounterBudget). */
export const COST = {
  Minion: 1,
  Social: 1,
  Support: 1,
  Horde: 2,
  Ranged: 2,
  Skulk: 2,
  Standard: 2,
  Leader: 3,
  Bruiser: 4,
  Solo: 5,
};

/** Attack ranges, from closest to farthest. */
export const RANGES = ["Melee", "Very Close", "Close", "Far", "Very Far"];

/** Environment type -> Italian name. */
export const ENV_T = {
  Exploration: "Esplorazione",
  Social: "Sociale",
  Traversal: "Attraversamento",
  Event: "Evento",
};

/** English type name -> Italian name, used to show e.g. "Skulk (Furtivo)". */
export const IT = {
  Bruiser: "Bruto",
  Horde: "Orda",
  Leader: "Capo",
  Minion: "Gregario",
  Ranged: "A distanza",
  Skulk: "Furtivo",
  Social: "Sociale",
  Solo: "Solitario",
  Support: "Supporto",
  Exploration: "Esplorazione",
  Traversal: "Attraversamento",
  Event: "Evento",
};

/** Card kind -> Italian label. adv = adversary, env = environment, npc = NPC, enc = saved encounter. */
export const KIND = { adv: "Avversario", env: "Ambiente", npc: "NPC", enc: "Incontro" };

/** Feature types of an adversary or environment. */
export const FEATURE_TYPES = ["Passiva", "Azione", "Reazione"];

/** Countdown types of an environment. */
export const COUNTDOWN_TYPES = ["Standard", "Conseguenza", "Progresso", "Ciclico", "Lungo termine"];

/** Countdown type -> how it advances, shown in the Tracker. */
export const COUNTDOWN_HINTS = {
  Standard: "−1 a ogni tiro d'azione",
  Conseguenza: "−2 fallimento con Speranza, −3 fallimento con Paura",
  Progresso: "−1 successo con Paura, −2 con Speranza, −3 critico",
  Ciclico: "riparte dal valore iniziale dopo l'effetto",
  "Lungo termine": "avanza con i riposi",
};

/** Official SRD Minion examples per Tier (the SRD has no Minion table per Tier). `dmg` is a fixed damage. */
export const MINION_EXAMPLES = {
  1: { n: "Giant Rat", diff: 10, atk: -4, dmg: 1, x: 3 },
  2: { n: "Conscript", diff: 12, atk: 0, dmg: 6 },
  3: { n: "Elemental Spark", diff: 15, atk: 0, dmg: 5 },
  4: { n: "Hallowed Soldier", diff: 18, atk: 2, dmg: 10 },
};

/** Italian and English number words, used to read costs like "spendi due Paura" from a feature text. */
export const NUMBER_WORDS = {
  un: 1,
  uno: 1,
  una: 1,
  a: 1,
  an: 1,
  one: 1,
  due: 2,
  two: 2,
  tre: 3,
  three: 3,
  quattro: 4,
  four: 4,
  cinque: 5,
  five: 5,
};

/** Type name with its Italian translation in brackets, e.g. "Skulk (Furtivo)". Unknown names are returned as they are. */
export const typeLabel = (type) => (IT[type] ? `${type} (${IT[type]})` : String(type ?? ''));
