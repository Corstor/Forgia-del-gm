/**
 * Golden tests of the Tracker rules: the new functions give the same results as the original vanilla-JS
 * code (legacy/app.js) when both get the same random numbers.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  rollDice, describeRoll, rollTotal, damageMarks, genericAdversary, createCombatant, createMinionGroups,
  attackWith, damageCombatant, splitDice, combatantFeatures, ensureGroup,
} from './combat.js';
import { featureCost, autoFeatures } from './features.js';
import { ADV_T } from './constants.js';

const legacyPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../legacy/app.js');
const L = fs.readFileSync(legacyPath, 'utf8').split('\n');
const lines = (a, b) => L.slice(a - 1, b).join('\n');
// The ranges below are line numbers of the legacy file; check they still contain what we expect.
const EXPECT = { 309: 'function gm(', 310: 'function mkG(', 311: 'function addMinions(', 317: 'const R=', 318: 'function roll(', 322: 'function marks(', 325: 'function addLog(', 326: 'function mkC(', 329: 'function genAdv(', 369: 'function attack(', 375: 'function applyDmg(' };
for (const [n, start] of Object.entries(EXPECT)) if (!L[n - 1].startsWith(start)) throw new Error(`legacy line ${n} is not "${start}"`);

const source = [lines(8, 19), lines(34, 36), lines(83, 90), lines(92, 93), lines(119, 119), lines(309, 311), lines(317, 323), lines(325, 329), lines(369, 380)]
  .join('\n').replace(/Math\.random\(\)/g, 'rnd()');
const makeLegacy = (random, trk, items = []) =>
  new Function('rnd', 'trk', 'items', 'uid', `${source}\nreturn {roll, fmt, marks, mkC, genAdv, addMinions, attack, applyDmg, gm};`)(random, trk, items, () => 'CID');

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const noId = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k === 'cid' ? undefined : v)));

function randomAdversary(r) {
  return {
    id: pick(r, ['a1', 'a2', undefined]), nome: pick(r, ['Goblin', 'Orco', '']), tipo: pick(r, Object.keys(ADV_T)), diff: pick(r, [8, 11, '14', '', 'x']),
    mag: pick(r, [5, 7, '', 0]), gra: pick(r, [9, 12, '', 0]), pf: pick(r, [0, 3, 6, '', '8']), stress: pick(r, [0, 2, 4, '']), atk: pick(r, [-1, 0, 2, '3', '']),
    danno: pick(r, ['1d8+3', '2d6', '5', '', 'abc', '3d4+2']), dt: pick(r, ['fis', 'mag', undefined]), attNome: pick(r, ['', 'Lama']), gitt: pick(r, ['Melee', '', 'Far']),
    x: pick(r, ['', 3, '4', 0]), hx: pick(r, ['', '1d4+1']),
  };
}
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

describe('dice', () => {
  it('rollDice / describeRoll / damageMarks', () => {
    const expressions = ['2d6+3', 'd20', '3D8-1', '5', '-2', '0', '50d6', 'abc', '', undefined, ' 1d4 + 1 '];
    for (const seed of SEEDS.slice(0, 40)) for (const e of expressions) {
      const legacy = makeLegacy(rng(seed), { log: [] });
      const mine = rollDice(e, rng(seed));
      const old = legacy.roll(e);
      expect(mine).toEqual(old);
      if (old) { expect(describeRoll(mine, true)).toBe(legacy.fmt(old, true)); expect(describeRoll(mine, false)).toBe(legacy.fmt(old, false)); expect(rollTotal(mine)).toBe(old.sum + old.b); }
    }
    const legacy = makeLegacy(rng(1), { log: [] });
    for (const d of [-1, 0, 1, 6, 7, 11, 12, 13, 23, 24, 30]) for (const massive of [true, false]) expect(damageMarks(d, 7, 12, massive)).toBe(legacy.marks(d, 7, 12, massive));
  });
});

describe('combatants', () => {
  it('genericAdversary', () => {
    const legacy = makeLegacy(rng(1), { log: [] });
    for (const type of Object.keys(ADV_T)) for (const tier of [1, 2, 3, 4, 9]) expect(genericAdversary(type, tier)).toEqual(legacy.genAdv(type, tier));
  });

  it('createCombatant numbers copies and fills defaults', () => {
    for (const seed of SEEDS) {
      const r = rng(seed);
      const existing = Array.from({ length: Math.floor(r() * 3) }, () => noId({ ...createCombatant(randomAdversary(r), false, []), cid: 'X' }));
      const adv = randomAdversary(r);
      const generic = r() < 0.3;
      const trk = { cs: noId(existing).map((c) => ({ ...c })), log: [] };
      const old = makeLegacy(rng(1), trk).mkC(adv, generic);
      expect(noId(createCombatant(adv, generic, existing))).toEqual(noId(old));
    }
  });

  it('createMinionGroups splits Minions in groups as big as the party', () => {
    for (const seed of SEEDS) {
      const r = rng(seed);
      const adv = { ...randomAdversary(r), tipo: 'Minion' };
      const generic = r() < 0.3;
      const count = 1 + Math.floor(r() * 12);
      const party = pick(r, [1, 3, 4, 5, '', 'x', 0]);
      const trk = { cs: [], log: [] };
      makeLegacy(rng(1), trk).addMinions(adv, generic, count, party);
      expect(noId(createMinionGroups(adv, generic, count, party, []))).toEqual(noId(trk.cs));
    }
  });

  it('attackWith and damageCombatant change a combatant like the original', () => {
    for (const seed of SEEDS) {
      const r = rng(seed);
      const type = pick(r, ['Minion', 'Horde', 'Standard', 'Solo']);
      const base = createCombatant({ ...randomAdversary(r), tipo: type }, false, []);
      if (type === 'Minion') { base.mem = 1 + Math.floor(r() * 5); base.dead = Math.floor(r() * base.mem); }
      base.pf = Math.floor(r() * (base.pfMax + 1));
      const amount = pick(r, [0, -3, 1, 4, 7, 12, 25]);

      const mineAtk = JSON.parse(JSON.stringify(base)); const oldAtk = JSON.parse(JSON.stringify(base));
      const trk = { cs: [], log: [] };
      const legacy = makeLegacy(rng(seed + 1000), trk);
      const result = attackWith(mineAtk, rng(seed + 1000));
      legacy.attack(oldAtk);
      expect(mineAtk).toEqual(oldAtk);
      expect(result).toEqual({ text: trk.log[0].t, level: trk.log[0].c });

      const mineDmg = JSON.parse(JSON.stringify(base)); const oldDmg = JSON.parse(JSON.stringify(base));
      const trk2 = { cs: [], log: [] };
      const log = damageCombatant(mineDmg, amount);
      makeLegacy(rng(1), trk2).applyDmg(oldDmg, amount);
      expect(mineDmg).toEqual(oldDmg);
      if (amount > 0) expect(log).toEqual({ text: trk2.log[0].t, level: trk2.log[0].c }); else expect(log).toBeNull();
    }
  });

  it('ensureGroup gives an old Minion its group fields', () => {
    expect(ensureGroup({ tipo: 'Minion', out: true })).toMatchObject({ mem: 1, dead: 1 });
    expect(ensureGroup({ tipo: 'Minion', out: false })).toMatchObject({ mem: 1, dead: 0 });
    expect(ensureGroup({ tipo: 'Standard' }).mem).toBeUndefined();
  });

  it('combatantFeatures: the card features, or only the Minion/Horde rule for a generic adversary', () => {
    const card = { tipo: 'Minion', x: 3, feat: [{ n: 'A', t: 'Azione', d: 'x' }, { n: '', d: '' }] };
    expect(combatantFeatures({ tipo: 'Minion', x: 3 }, card).map((f) => f.n)).toEqual(['Minion (3)', 'A']);
    expect(combatantFeatures({ tipo: 'Horde', x: 0, hx: '1d4' }, null).map((f) => f.n)).toEqual(['Horde (1d4)']);
    expect(combatantFeatures({ tipo: 'Standard' }, null)).toEqual([]);
    expect(featureCost({ ct: 'Paura', pc: '2' })).toEqual({ pc: 2, sc: 0 }); expect(autoFeatures({ tipo: 'Standard' })).toEqual([]);
  });
});

describe('splitDice', () => {
  it('finds the same dice expressions as the original', () => {
    const DRE = /\b(\d*d\d+(?:\s*[+\-]\s*\d+(?!\d|\s*d\d))?)(?![\w])/gi;
    const dl = (html) => String(html).replace(DRE, (m) => `[[${m.replace(/\s/g, '')}|${m}]]`);
    const texts = ['Infligge 2d8+3 danni fisici', 'Tira d6 e poi 1d4 + 2', '3d6 + 1d4', 'nessun dado qui', 'd20', 'Il 2d10+4d6', 'costo 3 Paura', 'id20 e d8x', ''];
    for (const text of texts) {
      const rebuilt = splitDice(text).map((p) => (p.dice ? `[[${p.dice}|${p.label}]]` : p.text)).join('');
      expect(rebuilt).toBe(dl(text));
    }
  });
});
