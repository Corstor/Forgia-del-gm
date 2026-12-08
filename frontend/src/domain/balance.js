/**
 * Balance checks of an adversary or environment against the SRD tables ("Adversary Stats by Tier").
 * Each check is a short sentence with a level that the interface shows as a coloured dot.
 */
import { BENCH, MINION_EXAMPLES, typeLabel } from './constants.js';
import { parseDice } from './dice.js';
import { featureCost } from './features.js';

/**
 * @typedef {object} Check
 * @property {''|'w'|'b'|'i'} level '' = in line with the SRD, 'w' = a bit off (warning), 'b' = far off (bad), 'i' = information only.
 * @property {string} text
 */

/** Number with an explicit sign: 2 -> "+2", -1 -> "-1". */
const signed = (n) => (+n >= 0 ? '+' : '') + n;

/**
 * Checks of a Minion. The SRD has no table for Minions, so they are compared with an official
 * Minion of the same Tier; most of these checks are information only.
 * @param {object} adv Adversary card of type Minion.
 * @returns {Check[]}
 */
function minionChecks(adv) {
  const example = MINION_EXAMPLES[adv.tier] || MINION_EXAMPLES[1];
  const bench = BENCH[adv.tier] || BENCH[1];
  const out = [];
  const add = (level, text) => out.push({ level, text });
  const damage = String(adv.danno || '').trim();
  if (/d/i.test(damage)) add('b', `Danno «${damage}»: i Minion infliggono danno fisso, senza dadi. Scrivi solo un numero (es. ${example.dmg})`);
  else if (!/^\d+$/.test(damage)) add('b', 'Danno mancante: scrivi un numero fisso');
  else add('i', `Danno fisso ${damage} · esempio SRD Tier ${adv.tier}: ${example.n} ${example.dmg}`);
  add('i', `ATK ${signed(adv.atk)} · i Minion stanno spesso sotto la media del Tier (${signed(bench.atk)}): ${example.n} ha ${signed(example.atk)}`);
  add('i', `Difficoltà ${adv.diff || '—'} · ${example.n} ha ${example.diff} (media del Tier ${bench.diff})`);
  if (!adv.x) add('w', 'Indica la X di Minion (X): ogni X danni di un PG abbatte un altro Minion');
  add('i', 'Niente soglie: un Minion cade al primo danno');
  if (!(adv.feat || []).some((f) => featureCost(f).pc > 0)) add('w', 'Nessuna caratteristica che costa Paura: ad esempio un attacco di gruppo, come quello del Giant Rat');
  return out;
}

/**
 * Checks of an adversary or an environment against the SRD values of its Tier.
 * For an environment the attack check is meaningless: pass the card as it is and ignore
 * the one starting with "ATK" (see `environmentChecks`).
 *
 * @param {object} card Adversary or environment card.
 * @returns {Check[]}
 */
export function balanceChecks(card) {
  if (card.kind === 'adv' && card.tipo === 'Minion') return minionChecks(card);
  const bench = BENCH[card.tier] || BENCH[1];
  const out = [];
  const add = (level, text) => out.push({ level, text });

  const diffGap = +card.diff - bench.diff;
  add(Math.abs(diffGap) <= 1 ? '' : Math.abs(diffGap) <= 3 ? 'w' : 'b',
    `Difficoltà ${card.diff || '—'} · riferimento ${bench.diff}${diffGap > 1 ? ' (più difficile da colpire)' : diffGap < -1 ? ' (più facile da colpire)' : ''}`);
  const atkGap = +card.atk - bench.atk;
  add(atkGap === 0 ? '' : Math.abs(atkGap) === 1 ? 'w' : 'b', `ATK ${+card.atk >= 0 ? '+' : ''}${card.atk} · riferimento +${bench.atk}`);

  if (card.kind === 'adv') {
    if (card.tipo !== 'Minion') {
      const r1 = +card.mag / bench.th[0];
      const r2 = +card.gra / bench.th[1];
      const off = Math.max(Math.abs(1 - r1), Math.abs(1 - r2));
      add(off <= 0.2 ? '' : off <= 0.4 ? 'w' : 'b', `Soglie ${card.mag}/${card.gra} · riferimento ${bench.th[0]}/${bench.th[1]}`);
    }
    const damage = parseDice(card.danno);
    const low = parseDice(bench.dmg[0]).avg;
    const high = parseDice(bench.dmg[1]).avg;
    if (!damage) add('b', `Danno «${card.danno}» non leggibile: scrivi ad es. 2d8+3`);
    else {
      const typicalTier = Object.keys(BENCH).find((k) =>
        damage.avg >= parseDice(BENCH[k].dmg[0]).avg * 0.9 && damage.avg <= parseDice(BENCH[k].dmg[1]).avg * 1.1);
      add(damage.avg >= low * 0.9 && damage.avg <= high * 1.1 ? '' : damage.avg >= low * 0.75 && damage.avg <= high * 1.25 ? 'w' : 'b',
        `Danno ${card.danno}: media ${damage.avg} (${damage.min}–${damage.max}) · riferimento ${bench.dmg[0]} – ${bench.dmg[1]}${typicalTier && +typicalTier !== +card.tier ? ` · tipico del Tier ${typicalTier}` : ''}`);
    }
    if (card.tipo === 'Horde' && (!card.x || !card.hx)) add('w', 'Horde: indica membri per PF e danno ridotto');
    if (['Leader', 'Support'].includes(card.tipo) && !(card.feat || []).some((f) => /allea|altri|avversari|alleat/i.test(f.d))) {
      add('w', `${typeLabel(card.tipo)}: di solito ha una caratteristica che fa agire o potenzia altri avversari`);
    }
    if (card.tipo === 'Solo' && !(card.feat || []).some((f) => f.t === 'Reazione')) add('w', 'Solo: una Reazione lo aiuta a non subire passivamente il turno dei PG');
  }
  if (!(card.feat || []).some((f) => featureCost(f).pc > 0)) add('w', 'Nessuna caratteristica che costa Paura: manca un momento memorabile');
  if (card.kind === 'env' && !(card.feat || []).some((f) => f.q)) add('w', 'Nessuna domanda per il tavolo nelle caratteristiche');
  return out;
}

/**
 * Checks of an environment: the same as `balanceChecks` computed as if the attack were exactly the
 * Tier's reference, without the attack line itself.
 * @param {object} env Environment card.
 * @returns {Check[]}
 */
export function environmentChecks(env) {
  const bench = BENCH[env.tier] || BENCH[1];
  return balanceChecks({ ...env, atk: bench.atk }).filter((c) => !/^ATK/.test(c.text));
}

/**
 * Fills a card with the reference values of its Tier (in place): the "Applica i valori del Tier" button.
 *  - Minion: the values of the official Minion example of that Tier, with 1 HP.
 *  - Other adversaries: Difficulty, attack, thresholds and the Tier's mid-range damage.
 *  - Environments: only the Difficulty.
 *
 * @param {object} card Adversary or environment.
 */
export function applyBenchmark(card) {
  const bench = BENCH[card.tier];
  if (card.kind === 'adv' && card.tipo === 'Minion') {
    const example = MINION_EXAMPLES[card.tier] || MINION_EXAMPLES[1];
    card.diff = example.diff;
    card.atk = example.atk;
    card.danno = String(example.dmg);
    if (!card.x && example.x) card.x = example.x;
    card.pf = 1;
    return;
  }
  card.diff = bench.diff;
  if (card.kind === 'adv') {
    card.atk = bench.atk;
    card.mag = bench.th[0];
    card.gra = bench.th[1];
    card.danno = bench.mid;
  }
}
