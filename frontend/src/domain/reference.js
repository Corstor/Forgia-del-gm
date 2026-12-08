/**
 * Reference tab: the average prices of the rulebook and how they are copied into the campaign price list.
 */

/** Average prices from the rulebook ("Costi medi"). They are shown in the Economia card and can be copied into the price list. */
export const AVERAGE_COSTS = [
  { v: "Cena di un gruppo di avventurieri, per una notte", p: "1 manciata" },
  { v: "Camera normale in una locanda, per notte", p: "1 manciata" },
  { v: "Camera di lusso in locanda, una notte", p: "1 sacco" },
  { v: "Passaggio in carrozza", p: "2 manciate" },
  { v: "Cavalcatura (cavallo, mulo ecc.)", p: "3 sacchi" },
  { v: "Attrezzatura da specialista", p: "3 manciate" },
  { v: "Abiti di qualità", p: "3 manciate" },
  { v: "Abiti lussuosi", p: "1 sacco" },
  { v: "Equipaggiamento di Tier (Rango) 1 · armi, armature", p: "1–5 manciate" },
  { v: "Equipaggiamento di Tier (Rango) 2 · armi, armature", p: "1–2 sacchi" },
  { v: "Equipaggiamento di Tier (Rango) 3 · armi, armature", p: "5–10 sacchi" },
  { v: "Equipaggiamento di Tier (Rango) 4 · armi, armature", p: "1–2 forzieri" }
];

/**
 * Adds the average prices that are not in the price list yet (compared by item name, ignoring case).
 * Empty rows of the list are dropped.
 *
 * @param {{v: string, p: string}[]} listino The campaign price list.
 * @returns {{listino: {v: string, p: string}[], added: number}} The new list and how many prices were added.
 */
export function addAverageCosts(listino) {
  const have = new Set(listino.map((x) => (x.v || '').trim().toLowerCase()));
  const toAdd = AVERAGE_COSTS.filter((c) => !have.has(c.v.toLowerCase())).map((c) => ({ ...c }));
  return { listino: listino.filter((x) => x.v || x.p).concat(toAdd), added: toAdd.length };
}
