/**
 * Golden tests of the pure functions of the Compendio section against the original implementation.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { equipmentLine, equipmentText, itemMatches } from './equipment.js';
import { domainOf, byLevel, groupByDomain, splitDomainFields, colorOf } from './domains.js';
import { tierOfLevel, classOf, signedTrait, characterSummary } from './characters.js';
import { addAverageCosts, AVERAGE_COSTS } from './reference.js';

const L = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../legacy/app.js'), 'utf8').split('\n');
const lines = (a, b) => L.slice(a - 1, b).join('\n');
const legacy = new Function('LS', `${lines(558, 564)}\n${lines(502, 509)}\n${lines(730, 731)}\n${lines(761, 761)}
  return {eqLine, eqText, domOf, dmSort, DCOL, DOMS, pgTier, pgClass, sgn};`)({ get: (key, fallback) => fallback });

function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, list) => list[Math.floor(r() * list.length)];

describe('equipment', () => {
  it('equipmentLine / equipmentText match the original', () => {
    const r = rng(5);
    for (let i = 0; i < 400; i++) {
      const item = { cat: pick(r, ['arma', 'armatura', 'provvista', 'tesoro', 'magico', 'boh']) };
      for (const k of ['tier', 'slot', 'tratto', 'gitt', 'danno', 'dt', 'imp', 'mag', 'gra', 'punti', 'rar', 'qta', 'valore', 'luogo', 'prezzo', 'feat', 'effetto']) if (r() < 0.5) item[k] = pick(r, ['', '1', '2', 'x', '3d8+1']);
      expect(equipmentLine(item)).toBe(legacy.eqLine(item));
      expect(equipmentText(item)).toBe(legacy.eqText(item));
    }
  });
  it('itemMatches', () => {
    expect(itemMatches({ nome: 'Spada Lunga' }, 'lunga')).toBe(true);
    expect(itemMatches({ nome: 'Spada' }, 'ascia')).toBe(false);
    expect(itemMatches({ nome: 'Spada' }, '')).toBe(true);
  });
});

describe('domain cards', () => {
  it('domainOf / byLevel / colours match the original', () => {
    const r = rng(6);
    const cards = Array.from({ length: 200 }, (_, i) => ({ id: i, nome: pick(r, ['', 'Alfa', 'Beta', 'Gamma']), liv: pick(r, ['', '1', '3', '10', 2]), dom: pick(r, ['', 'Arcana', 'Dread', 'Blade', 'Altro', undefined]), domc: pick(r, ['', ' Tempesta ', undefined, '  ']) }));
    for (const c of cards) expect(domainOf(c)).toBe(legacy.domOf(c));
    expect(cards.slice().sort(byLevel).map((c) => c.id)).toEqual(cards.slice().sort(legacy.dmSort).map((c) => c.id));
    for (const c of cards.slice(0, 30)) expect(colorOf(c)).toBe(legacy.DCOL[legacy.domOf(c)] || '#8a6d3b');
  });
  it('groupByDomain: known domains in book order, custom ones after, cards by level', () => {
    const cards = [{ nome: 'b', dom: 'Valor', liv: '2' }, { nome: 'a', dom: 'Arcana', liv: '5' }, { nome: 'z', domc: 'Zeta', liv: '1' }, { nome: 'c', dom: 'Arcana', liv: '1' }, { nome: 'd', domc: 'Alfa', liv: '1' }];
    const sections = groupByDomain(cards);
    expect(sections.map((s) => s.domain)).toEqual(['Arcana', 'Valor', 'Alfa', 'Zeta']);
    expect(sections[0].cards.map((c) => c.nome)).toEqual(['c', 'a']);
    expect(sections[2].color).toBe('#8a6d3b');
  });
  it('splitDomainFields: list domain, custom domain, or a name not in the list', () => {
    expect(splitDomainFields('Arcana')).toEqual({ dom: 'Arcana', domc: '' });
    expect(splitDomainFields('Tempesta')).toEqual({ dom: '', domc: 'Tempesta' });
    expect(splitDomainFields('Arcana', 'Mia')).toEqual({ dom: 'Arcana', domc: 'Mia' });
    expect(splitDomainFields('')).toEqual({ dom: '', domc: '' });
  });
  it('lists the same domains as the original', () => {
    const { DOMAINS } = { DOMAINS: legacy.DOMS };
    expect(DOMAINS.map(([name]) => name)).toEqual(['Arcana', 'Blade', 'Bone', 'Codex', 'Grace', 'Midnight', 'Sage', 'Splendor', 'Valor', 'Dread']);
  });
});

describe('characters', () => {
  it('tierOfLevel / classOf / signedTrait match the original', () => {
    for (const l of ['', undefined, '1', '2', '4', '5', '7', '8', '10', 3]) expect(tierOfLevel(l)).toBe(legacy.pgTier(l));
    for (const c of [{}, { classe: 'Bard' }, { classec: ' Mago ', classe: 'Bard' }, { classec: '  ', classe: 'Rogue' }]) expect(classOf(c)).toBe(legacy.pgClass(c));
    for (const v of ['', null, undefined, '0', '2', '-1', 3, 'x']) expect(signedTrait(v)).toBe(legacy.sgn(v));
  });
  it('characterSummary', () => {
    expect(characterSummary({ classe: 'Bard', sotto: 'Troubadour', liv: '5' })).toBe('Bard · Troubadour · Livello 5 (Tier 3)');
    expect(characterSummary({})).toBe('');
  });
});

describe('reference', () => {
  it('has the 12 average prices of the rulebook', () => {
    expect(AVERAGE_COSTS).toHaveLength(12);
    expect(AVERAGE_COSTS[0]).toEqual({ v: 'Cena di un gruppo di avventurieri, per una notte', p: '1 manciata' });
  });
  it('addAverageCosts adds only the missing ones and drops empty rows', () => {
    const { listino, added } = addAverageCosts([{ v: '', p: '' }, { v: ' passaggio in carrozza ', p: '3' }, { v: 'Mio', p: '1' }]);
    expect(added).toBe(11);
    expect(listino[0]).toEqual({ v: ' passaggio in carrozza ', p: '3' });
    expect(listino).toHaveLength(13);
    expect(addAverageCosts(listino).added).toBe(0);
  });
});
