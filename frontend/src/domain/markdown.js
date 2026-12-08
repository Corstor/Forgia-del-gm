/**
 * Markdown export of a card, in the layout of the Daggerheart books, to paste into notes (e.g. Obsidian).
 */
import { typeLabel } from './constants.js';
import { autoFeatures, costText } from './features.js';
import { encounterBudget } from './encounter.js';
import { linkedAdversaries, rowName } from './cards.js';

/** Markdown of one feature line: "***Name – Type:*** **cost** · effect". */
const featureLine = (f) => `***${f.n} – ${f.t}:*** ${costText(f) ? '**' + costText(f) + '** · ' : ''}${f.d || ''}`;

/**
 * Markdown table with the given column titles. Only the rows with some text are kept (an empty one
 * is added if none is left); the cells are read from the keys a, b, c of each row.
 * Line breaks become spaces and "|" becomes "/" so the table does not break.
 *
 * @param {string[]} headers
 * @param {object[]} [rows]
 * @returns {string[]} The lines of the table.
 */
function table(headers, rows) {
  const body = (rows || [])
    .filter((x) => Object.values(x).some(Boolean))
    .map((x) => headers.map((_, j) => x[['a', 'b', 'c'][j]] ?? ''));
  if (!body.length) body.push(headers.map(() => ''));
  return [
    '| ' + headers.join(' | ') + ' |',
    '|' + headers.map(() => '---').join('|') + '|',
    ...body.map((r) => '| ' + r.map((v) => String(v).replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ') + ' |'),
  ];
}

/** Markdown of a saved encounter. */
function encounterMarkdown(enc, cards) {
  const calc = encounterBudget(enc);
  const env = cards.find((c) => c.id === enc.env);
  const lines = [`### Incontro: ${enc.nome || 'Senza nome'}`, `**${enc.pg} PG · Tier ${enc.tier} · Punti battaglia ${calc.used}/${calc.budget}**`];
  if (env) lines.push(`**Ambiente:** ${env.nome}`);
  lines.push('');
  (enc.rows || []).forEach((x) => lines.push(`- ${x.n}× ${rowName(x, cards)} (${typeLabel(x.tipo)}, Tier ${x.tier})`));
  return lines;
}

/** Markdown of an adversary. */
function adversaryMarkdown(a) {
  const lines = [
    `### ${a.nome || 'Senza nome'}`,
    `**Tier ${a.tier} · ${typeLabel(a.tipo)}${a.tipo === 'Horde' && a.x ? ` (${a.x}/HP)` : ''}**`,
  ];
  if (a.desc) lines.push(`*${a.desc}*`);
  if (a.motivi) lines.push('', `**Motivazioni e Tattiche:** ${a.motivi}`);
  lines.push(
    '',
    `> **Difficoltà:** ${a.diff} | **Soglie:** ${a.tipo === 'Minion' ? '—' : a.mag + '/' + a.gra} | **PF:** ${a.pf || '—'} | **Stress:** ${a.stress || '—'}`,
    `> **ATK:** ${+a.atk >= 0 ? '+' : ''}${a.atk} | **${a.attNome || 'Attacco'}:** ${a.gitt} | ${a.danno} ${a.dt}`,
  );
  if (a.esp) lines.push(`> **Esperienza:** ${a.esp}`);
  lines.push('', '#### CARATTERISTICHE');
  [...autoFeatures(a), ...(a.feat || []).filter((f) => f.n || f.d)].forEach((f) => lines.push('', featureLine(f)));
  if (a.note) lines.push('', '---', `**Note GM:** ${a.note}`);
  return lines;
}

/** Markdown of an environment. */
function environmentMarkdown(a, cards) {
  const lines = [`### ${a.nome || 'Senza nome'}`, `**Tier ${a.tier} · ${typeLabel(a.tipo)}**`];
  if (a.desc) lines.push(`*${a.desc}*`);
  if (a.impulsi) lines.push('', `**Impulsi:** ${a.impulsi}`);
  lines.push('', `> **Difficoltà:** ${a.diff}`);
  const adversaries = [...linkedAdversaries(a, cards).map((x) => `${x.nome} (${typeLabel(x.tipo)})`), a.avv].filter(Boolean).join(', ');
  if (adversaries) lines.push(`> **Avversari potenziali:** ${adversaries}`);
  lines.push('', '#### CARATTERISTICHE');
  (a.feat || []).filter((f) => f.n || f.d).forEach((f) => {
    lines.push('', featureLine(f));
    if (f.q) lines.push(`*${f.q}*`);
  });
  (a.cd || []).filter((c) => c.n).forEach((c) =>
    lines.push('', `***${c.n} – Conto alla rovescia ${c.v} (${c.tipo}):*** ${c.desc ? c.desc + ' ' : ''}${c.eff ? '**A 0:** ' + c.eff : ''}`));
  if (a.legami || a.segreti) lines.push('', '---');
  if (a.legami) lines.push(`**Legami con la campagna:** ${a.legami}`);
  if (a.segreti) lines.push(`**Segreti / Indizi:** ${a.segreti}`);
  return lines;
}

/** Markdown of an NPC, as the tables of the NPC template. */
function npcMarkdown(a, cards) {
  const fightsAs = (a.combatteRef && (cards.find((c) => c.id === a.combatteRef) || {}).nome) || a.combatte || '—';
  return [
    `## ${a.nome || 'Senza nome'}`, '',
    '### Quick Reference', '',
    ...table(['3 parole', 'Modo di parlare', 'Si ricorda per'], [{ a: a.parole, b: a.parla, c: a.ricordo }]), '',
    `**Ruolo:** ${a.ruolo} · **Dove si trova:** ${a.luogo} · **Fazione:** ${a.fazione}`, '',
    '### Descrizione', '',
    ...table(['Obiettivi', 'Come li raggiunge'], a.ob), '',
    '### Hooks', '',
    ...table(['Aspetto / Oggetto distintivo', 'Dettagli strani'], [{ a: a.aspetto, b: a.strani }]), '',
    '### Problema attuale', '',
    ...table(['Chi/Cosa riguarda', 'Come prova a risolverlo'], [{ a: a.probChi, b: a.probCome }]), '',
    '### Legami', '',
    ...table(['Con chi', 'Tipo di legame'], a.leg), '',
    '### Segreto', '',
    `*${a.segreto || ''}*`, '',
    ...table(['Come può emergere', 'Chi altro lo sa'], [{ a: a.emerge, b: a.chiSa }]), '',
    '### In gioco', '',
    `**Se combatte:** ${fightsAs}${a.esp ? ` — **Esperienza:** ${a.esp}` : ''}`, '',
    '### Registro', '',
    ...table(['Sessione', 'Cosa è cambiato', 'Cosa sanno i PG'], a.reg),
  ];
}

/**
 * Markdown of a card of any kind.
 *
 * @param {object} card Adversary, environment, NPC or saved encounter.
 * @param {object[]} cards Every card of the archive: needed to name linked adversaries and the environment of an encounter.
 * @returns {string} Markdown text ending with a line break.
 */
export function toMarkdown(card, cards) {
  const lines = card.kind === 'enc' ? encounterMarkdown(card, cards)
    : card.kind === 'adv' ? adversaryMarkdown(card)
      : card.kind === 'env' ? environmentMarkdown(card, cards)
        : npcMarkdown(card, cards);
  return lines.join('\n') + '\n';
}
