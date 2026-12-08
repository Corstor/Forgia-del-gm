/**
 * Golden tests of the domain layer: every function is compared with the original vanilla-JS
 * implementation (legacy/app.js) on a few hundred pseudo-random cards, so the port cannot change an output.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDice } from './dice.js';
import { featureCost, costText, autoFeatures, migrateFeature } from './features.js';
import { encounterBudget } from './encounter.js';
import { balanceChecks, environmentChecks } from './balance.js';
import { toMarkdown } from './markdown.js';
import { typeLabel, BENCH, ADV_T, ENV_T, FEATURE_TYPES, COUNTDOWN_TYPES, RANGES } from './constants.js';
import { BLANK, BLANK_ROW, stable, sameContent, rowName, linkedAdversaries, combatAdversary } from './cards.js';
import { CHANGELOG, VERSION, formatDate, releaseLevel } from './changelog.js';
import { parseBackup, buildBackup, backupFileName, cleanReference } from './backup.js';

/* ---------- the original implementation, loaded from the legacy file ---------- */
const legacyPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../legacy/app.js');
const L = fs.readFileSync(legacyPath, 'utf8').split('\n');
const lines = (a, b) => L.slice(a - 1, b).join('\n');
const find = (start, endIncludes) => {
  const i = L.findIndex((l) => l.startsWith(start));
  const j = L.findIndex((l, k) => k >= i && l.includes(endIncludes));
  return lines(i + 1, j + 1);
};
const oracleSource = [
  lines(8, 19), lines(34, 36), lines(83, 90), lines(92, 93),
  find('function encCalc', 'return{budget,used,notes,pg}}'),
  find('const rowName', 'x.nome}'), find('const linked', 'filter(Boolean)'),
  lines(119, 147), lines(160, 176),
  'return {dice,BENCH,fcost,costTxt,autoFeat,encCalc,checks,md,TL};',
].join('\n');
const legacy = (items) => new Function('items', oracleSource)(items);
const blankSource = (() => {
  const i = L.findIndex((l) => l.startsWith('const blank={'));
  const j = L.findIndex((l, k) => k > i && l.startsWith('};'));
  return lines(i + 1, j + 1);
})();
const rowSource = L.find((l) => l.startsWith('const ROW='));
const legacyBlanks = new Function(`${blankSource}\n${rowSource}\nreturn {blank, ROW};`)();

/* ---------- deterministic pseudo-random generator ---------- */
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOf = (r, arr) => arr[Math.floor(r() * arr.length)];
const TEXTS = ['', 'Spendi una Paura per attaccare.', 'Segna 2 Stress', 'spendi due paura e segna uno stress', 'mark three stress', 'Alleati e altri avversari', 'Solo testo normale', 'riga|con pipe\nsu due righe'];
const DAMAGE = ['1d8+3', '2d6+3', '5', '', 'abc', '4d10+12', 'd6', '3d8+3', '10', '1d12+4', ' 2d8 + 3 '];
const NUMS = [0, 1, 2, 3, '0', '1', '2', '', 'x', undefined];

function feature(r, kind) {
  const f = { n: pickOf(r, ['', 'Colpo', 'Agguato']), t: pickOf(r, FEATURE_TYPES), d: pickOf(r, TEXTS) };
  if (kind === 'adv') { f.ct = pickOf(r, ['Nessuno', 'Paura', 'Stress', undefined, 'Dal testo']); f.cv = pickOf(r, NUMS); }
  if (r() < 0.6) f.pc = pickOf(r, NUMS);
  if (r() < 0.4) f.sc = pickOf(r, NUMS);
  if (r() < 0.2) f.p = true;
  if (kind === 'env' && r() < 0.5) f.q = pickOf(r, TEXTS);
  return f;
}
function randomCard(r, kind) {
  const c = BLANK[kind]();
  c.nome = pickOf(r, ['', 'Predone', 'Il Guado']);
  if (kind === 'npc') {
    for (const k of ['parole', 'parla', 'ricordo', 'ruolo', 'luogo', 'fazione', 'aspetto', 'strani', 'probChi', 'probCome', 'segreto', 'emerge', 'chiSa', 'combatte', 'esp']) if (r() < 0.6) c[k] = pickOf(r, TEXTS);
    c.ob = Array.from({ length: Math.floor(r() * 3) }, () => ({ a: pickOf(r, TEXTS), b: pickOf(r, TEXTS) }));
    c.leg = Array.from({ length: Math.floor(r() * 3) }, () => ({ a: pickOf(r, TEXTS), b: pickOf(r, TEXTS) }));
    c.reg = Array.from({ length: Math.floor(r() * 3) }, () => ({ a: pickOf(r, ['', '5']), b: pickOf(r, TEXTS), c: pickOf(r, TEXTS) }));
    if (r() < 0.5) c.combatteRef = pickOf(r, ['a1', 'a2', 'missing']);
    return c;
  }
  c.tier = pickOf(r, [1, 2, 3, 4, '2']);
  c.diff = pickOf(r, [8, 11, 14, 17, 20, 25, '', 'x']);
  c.desc = pickOf(r, TEXTS);
  c.feat = Array.from({ length: Math.floor(r() * 4) }, () => feature(r, kind));
  if (kind === 'adv') {
    c.tipo = pickOf(r, Object.keys(ADV_T));
    c.mag = pickOf(r, [5, 7, 10, 20, 40, '']); c.gra = pickOf(r, [9, 12, 20, 32, 60, '']);
    c.atk = pickOf(r, [-4, 0, 1, 2, 3, 4, 7, '']); c.danno = pickOf(r, DAMAGE);
    c.x = pickOf(r, ['', '3', 4]); c.hx = pickOf(r, ['', '1d4+1']); c.pf = pickOf(r, ['', 5, '8']); c.stress = pickOf(r, ['', 3]);
    c.gitt = pickOf(r, RANGES); c.dt = pickOf(r, ['fis', 'mag']); c.attNome = pickOf(r, ['', 'Lama']); c.esp = pickOf(r, TEXTS); c.motivi = pickOf(r, TEXTS); c.note = pickOf(r, TEXTS);
  } else {
    c.tipo = pickOf(r, Object.keys(ENV_T)); c.impulsi = pickOf(r, TEXTS); c.avv = pickOf(r, ['', 'sciame']);
    c.avvRefs = Array.from({ length: Math.floor(r() * 3) }, () => pickOf(r, ['a1', 'a2', 'gone']));
    c.cd = Array.from({ length: Math.floor(r() * 3) }, () => ({ n: pickOf(r, ['', 'Piena']), v: pickOf(r, ['4', 6]), tipo: pickOf(r, COUNTDOWN_TYPES), desc: pickOf(r, TEXTS), eff: pickOf(r, TEXTS) }));
    c.legami = pickOf(r, TEXTS); c.segreti = pickOf(r, TEXTS);
  }
  return c;
}
function randomEncounter(r) {
  const rows = Array.from({ length: Math.floor(r() * 4) }, () => ({
    n: pickOf(r, [0, 1, 2, 3, 5]), tipo: pickOf(r, Object.keys(ADV_T)), tier: pickOf(r, [1, 2, 3]), nome: pickOf(r, ['Goblin', 'Orco']), ref: pickOf(r, ['', 'a1', 'gone']),
  }));
  return { kind: 'enc', nome: pickOf(r, ['', 'Imboscata']), pg: pickOf(r, [1, 3, 4, 5, '', 'x']), tier: pickOf(r, [1, 2, 3]), rows, easy: r() < 0.3, hard: r() < 0.3, boost: r() < 0.3, env: pickOf(r, ['', 'e1', 'gone']) };
}

const ARCHIVE = [
  { id: 'a1', kind: 'adv', nome: 'Goblin', tier: 1, tipo: 'Skulk' },
  { id: 'a2', kind: 'adv', nome: 'Orco', tier: 2, tipo: 'Bruiser' },
  { id: 'e1', kind: 'env', nome: 'Palude', tier: 1, tipo: 'Exploration' },
];
const tuples = (checks) => checks.map((c) => [c.level, c.text]);
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('domain layer matches the original implementation', () => {
  it('parseDice', () => {
    const o = legacy([]);
    for (const t of [...DAMAGE, '1D6', '2d8-1', '0', '12', 'd', undefined, null, 7, 'xd6']) expect(parseDice(t)).toEqual(o.dice(t));
  });
  it('featureCost / costText', () => {
    const r = rng(11); const o = legacy([]);
    for (const kind of ['adv', 'env']) for (let i = 0; i < 400; i++) {
      const f = feature(r, kind);
      expect(featureCost(f)).toEqual(o.fcost({ ...f })); expect(costText(f)).toBe(o.costTxt({ ...f }));
    }
  });
  it('autoFeatures', () => {
    const r = rng(12); const o = legacy([]);
    for (let i = 0; i < 200; i++) { const c = randomCard(r, 'adv'); expect(autoFeatures(c)).toEqual(o.autoFeat(c)); }
  });
  it('encounterBudget', () => {
    const r = rng(13); const o = legacy(ARCHIVE);
    for (let i = 0; i < 300; i++) { const e = randomEncounter(r); expect(encounterBudget(e)).toEqual(o.encCalc(e)); }
  });
  it('balance checks of adversaries and environments', () => {
    const o = legacy(ARCHIVE);
    for (const seed of SEEDS) {
      const r = rng(seed);
      const adv = randomCard(r, 'adv'); expect(tuples(balanceChecks(adv))).toEqual(o.checks(adv));
      const env = randomCard(r, 'env'); const b = BENCH[env.tier] || BENCH[1];
      expect(tuples(environmentChecks(env))).toEqual(o.checks({ ...env, atk: b.atk }).filter((c) => !/^ATK/.test(c[1])));
    }
  });
  it('markdown of every kind of card', () => {
    const o = legacy(ARCHIVE);
    for (const seed of SEEDS) {
      const r = rng(seed * 7);
      for (const card of [randomCard(r, 'adv'), randomCard(r, 'env'), randomCard(r, 'npc'), randomEncounter(r)]) expect(toMarkdown(card, ARCHIVE)).toBe(o.md(card));
    }
  });
  it('typeLabel', () => {
    const o = legacy([]);
    for (const t of [...Object.keys(ADV_T), 'Exploration', 'Event', 'Boh', '', undefined, null]) expect(typeLabel(t)).toBe(o.TL(t));
  });
});

describe('cards helpers', () => {
  it('BLANK and BLANK_ROW are the same as the original blank cards and rows', () => {
    for (const k of ['adv', 'env', 'npc']) expect(BLANK[k]()).toEqual(legacyBlanks.blank[k]());
    expect(BLANK_ROW.feat('adv')).toEqual(legacyBlanks.ROW.feat('adv'));
    expect(BLANK_ROW.feat('env')).toEqual(legacyBlanks.ROW.feat('env'));
    for (const k of ['ob', 'cd', 'leg', 'reg']) expect(BLANK_ROW[k]()).toEqual(legacyBlanks.ROW[k]());
  });
  it('stable() ignores key order and the save time', () => {
    expect(sameContent({ a: 1, b: { y: 2, x: 1 }, upd: 5 }, { upd: 9, b: { x: 1, y: 2 }, a: 1 })).toBe(true);
    expect(stable({ a: [2, 1] })).not.toBe(stable({ a: [1, 2] }));
  });
  it('rowName / linkedAdversaries / combatAdversary', () => {
    expect(rowName({ ref: 'a1', nome: 'x' }, ARCHIVE)).toBe('Goblin');
    expect(rowName({ ref: 'gone', nome: 'x' }, ARCHIVE)).toBe('x');
    expect(linkedAdversaries({ avvRefs: ['a2', 'gone', 'a1'] }, ARCHIVE).map((c) => c.nome)).toEqual(['Orco', 'Goblin']);
    expect(combatAdversary({ combatteRef: 'a2' }, ARCHIVE).nome).toBe('Orco');
    expect(combatAdversary({ combatte: '  goblin ' }, ARCHIVE).id).toBe('a1');
    expect(combatAdversary({ combatte: 'nessuno' }, ARCHIVE)).toBeUndefined();
  });
  it('migrateFeature brings old features up to date', () => {
    expect(migrateFeature({ n: 'x', t: 'Azione', d: 'Spendi due Paura', p: false }, 'adv')).toMatchObject({ ct: 'Paura', cv: '2', pc: '2', sc: '' });
    expect(migrateFeature({ n: 'x', t: 'Azione', d: 'niente', ct: 'Dal testo' }, 'adv')).toMatchObject({ ct: 'Nessuno', pc: '0', sc: '0' });
    expect(migrateFeature({ n: 'x', t: 'Passiva', d: '', p: true }, 'env')).toMatchObject({ pc: 1 });
  });
});

describe('changelog', () => {
  it('has the current version and the original 56 entries', () => {
    expect(VERSION).toBe('1.29.0'); expect(CHANGELOG).toHaveLength(56);
    expect(formatDate('2026-12-03')).toBe('03/12/2026'); expect(releaseLevel('1.0.0')).toBe('maj'); expect(releaseLevel('1.29.0')).toBe('min'); expect(releaseLevel('1.28.1')).toBe('');
  });
});

describe('backup', () => {
  // The original jsonParse, with the ids it generates replaced by a fixed value so results can be compared.
  const parseStart = L.findIndex((l) => l.startsWith('function jsonParse'));
  const parseEnd = L.findIndex((l, k) => k > parseStart && l.startsWith(' return{ok,eq,dg,cf,pgi,pgg'));
  const catm = Object.fromEntries(['arma', 'armatura', 'provvista', 'tesoro', 'magico'].map((c) => [c, true]));
  const legacyParse = new Function('uid', 'CATM', 'KINDS', `${lines(parseStart + 1, parseEnd + 1)}\nreturn jsonParse;`)(() => 'NEWID', catm, ['adv', 'env', 'npc', 'enc']);
  const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && v.id && String(v.id).length > 20 && /^[0-9a-f-]{20,}$/.test(v.id) ? { ...v, id: 'NEWID' } : v)));

  const sample = {
    schede: [
      { id: 'a1', kind: 'adv', nome: 'Goblin' }, { kind: 'env', nome: 'Palude' }, { id: 'bad id!', kind: 'npc', nome: 'Mira' },
      { id: 'e1', kind: 'xxx', nome: 'Boh' }, { id: 'e2', kind: 'enc' }, null, 5,
    ],
    equipaggiamento: [{ id: 'g1', nome: 'Bazar', items: [{ cat: 'consumabile', nome: 'Pozione' }, { cat: 'arma', nome: 'Spada', id: 'i1' }, { cat: 'boh' }, null] }, { nome: 'Senza id' }, { id: 'x' }],
    carte_dominio: [{ id: 'd1', nome: 'Arcani', cards: [{ nome: 'Fulmine' }, { x: 1 }, null] }],
    cartelle: [{ id: 'f1', nome: 'Miniera', pin: 1 }, { id: 5, nome: 'no' }],
    personaggi: [{ id: 'p1', nome: 'Kaela' }, { nome: 'Senza id' }],
    gruppi_pg: [{ id: 'gp1', nome: 'Party', desc: null }],
    riferimento: { listino: [{ v: 'Pasto', p: '1' }], note: 'x' },
  };

  it('reads a whole backup like the original', () => {
    const mine = parseBackup(JSON.stringify(sample));
    const old = legacyParse(JSON.stringify(sample));
    const fix = (o) => JSON.parse(JSON.stringify(o).replace(/"id":"[0-9a-f-]{8,}[0-9a-f-]*"/g, '"id":"NEWID"'));
    expect(fix(mine)).toEqual(fix({ cards: old.ok, equipment: old.eq, domains: old.dg, folders: old.cf, characters: old.pgi, characterGroups: old.pgg, skipped: old.skip, reference: old.ref }));
    expect(mine.cards.map((c) => c.id)).toContain('a1');
    expect(mine.equipment[0].items.map((o) => o.cat)).toEqual(['provvista', 'arma']);
  });
  it('reads a plain list of cards and rejects what is not a backup', () => {
    expect(parseBackup('[{"kind":"adv","nome":"A","id":"x1"}]').cards).toHaveLength(1);
    expect(parseBackup('non json')).toEqual({ error: 'Il file non è un JSON valido.' });
    expect(parseBackup('{"altro":1}')).toEqual({ error: 'Non trovo un elenco di schede nel file.' });
    expect(parseBackup('{"personaggi":[{"nome":"P"}]}').characters).toHaveLength(1);
  });
  it('builds a backup that reads back unchanged', () => {
    const data = { cards: [{ id: 'a1', kind: 'adv', nome: 'Goblin' }], equipment: [], domains: [], folders: [{ id: 'f1', nome: 'M', pin: true }], characters: [{ id: 'p1', nome: 'K' }], characterGroups: [{ id: 'g', nome: 'P', desc: '' }], reference: { listino: [], note: '' } };
    const file = buildBackup(data);
    expect(file.app).toBe('forgia-del-gm'); expect(file.app_versione).toBe(VERSION);
    const back = parseBackup(JSON.stringify(file));
    expect(back.cards).toEqual(data.cards); expect(back.folders).toEqual(data.folders); expect(back.characters).toEqual(data.characters);
    expect(backupFileName(new Date('2026-12-03T10:00:00Z'))).toBe('forgia-archivio-2026-12-03.json');
    expect(cleanReference({ listino: [{ v: 1, p: null }], note: 5 })).toEqual({ listino: [{ v: '1', p: '' }], note: '5' });
  });
});
