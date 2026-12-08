/**
 * The two views used to play: Incontro (preparing the fight) and Tracker (running it).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mountApp, settle } from '../../tests/mountApp.js';

let ctx;
afterEach(() => { ctx?.wrapper.unmount(); ctx?.server.restore(); document.body.innerHTML = ''; vi.restoreAllMocks(); });

const adv = (id, nome, extra = {}) => ({ id, kind: 'adv', nome, tier: 1, tipo: 'Standard', diff: 11, mag: 7, gra: 12, atk: 1, danno: '1d8+3', dt: 'fis', gitt: 'Melee', pf: 6, stress: 3, feat: [], ...extra });
const env = (id, nome, extra = {}) => ({ id, kind: 'env', nome, tier: 1, tipo: 'Exploration', diff: 11, feat: [], cd: [], avvRefs: [], ...extra });
const text = (sel) => ctx.wrapper.find(sel).text();
const button = (label) => ctx.wrapper.findAll('button').find((b) => b.text() === label);
const SEED = () => ({ cards: [adv('a1', 'Goblin'), adv('a2', 'Orco', { tipo: 'Bruiser', tier: 2 }), adv('m1', 'Ratto', { tipo: 'Minion', x: 3, pf: 1, danno: '2' }), env('e1', 'Guado', { avvRefs: ['a1'] })] });

async function open(path, seed = SEED()) { ctx = await mountApp(path, seed); return ctx; }
/** Fixes Math.random so that every die gives the same face: 0 -> 1, 0.99 -> the highest. */
const dice = (value) => vi.spyOn(Math, 'random').mockReturnValue(value);

describe('Incontro', () => {
  it('starts empty with the budget of a party of 4', async () => {
    await open('/incontro');
    expect(text('#encSum .big')).toBe('0 / 14');
    expect(text('#v-incontro fieldset:nth-of-type(3) .hint')).toBe('Punti battaglia: 0 / 14 · restano 14');
    expect(text('#encForm')).toContain('Nessun avversario ancora.');
  });

  it('adds adversaries from the archive and generic ones, counts the points, and changes the amounts', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a1');
    expect(ctx.wrapper.findAll('.etab tbody tr')).toHaveLength(1);
    expect(text('.etab tbody tr')).toContain('Goblin');
    expect(text('#encSum .big')).toBe('2 / 15'); // Standard costs 2; no Bruiser/Horde/Leader/Solo adds 1 to the budget
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a1'); // same adversary again: one more, same row
    expect(ctx.wrapper.findAll('.etab tbody tr')).toHaveLength(1);
    expect(ctx.wrapper.find('.etab .cnt').text()).toBe('2');
    await ctx.wrapper.find('select[data-eadd=gen]').setValue('Bruiser');
    expect(ctx.wrapper.findAll('.etab tbody tr')).toHaveLength(2);
    expect(text('#encSum .big')).toBe('8 / 14');
    await ctx.wrapper.findAll('.etab .step button')[0].trigger('click'); // − on Goblin
    expect(ctx.wrapper.find('.etab .cnt').text()).toBe('1');
    await ctx.wrapper.find('.etab .x').trigger('click');
    expect(ctx.wrapper.findAll('.etab tbody tr')).toHaveLength(1);
  });

  it('a Minion row costs 1 per group as big as the party', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('m1');
    for (let i = 0; i < 4; i++) await ctx.wrapper.findAll('.etab .step button')[1].trigger('click'); // 5 Minions
    expect(ctx.wrapper.find('.etab .cnt').text()).toBe('5');
    expect(ctx.wrapper.find('.etab td.n').text()).toBe('2');
  });

  it('PG, Tier and the three options change the budget and explain it', async () => {
    await open('/incontro');
    await ctx.wrapper.find('input[type=number]').setValue('5'); await ctx.wrapper.find('input[type=number]').trigger('change');
    expect(text('#encSum .big')).toBe('0 / 17');
    await ctx.wrapper.findAll('#encForm .chk input')[1].setValue(true); // harder
    expect(text('#encSum .big')).toBe('0 / 19');
    expect(text('#encSum .ref')).toContain('+2 più difficile o lungo');
  });

  it('shows the environment, its adversaries to add with one tap, and the "avversari potenziali" box', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-env]').setValue('e1');
    expect(text('#encSum')).toContain('Ambiente: Guado');
    expect(ctx.wrapper.find('#v-incontro .abox').text()).toContain('Avversari potenziali · tocca per consultarli');
    await ctx.wrapper.find('#encForm .chiprow .alink[type=button]:not(.abox .alink)').trigger('click');
    expect(text('.etab tbody tr')).toContain('Goblin');
  });

  it('saves in the archive: needs a name, then saves; "Salva come nuovo" makes a copy', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a1');
    await ctx.wrapper.find('[data-act=encSave]').trigger('click'); await settle();
    expect(text('#encSt')).toBe("Dai un nome all'incontro");
    await ctx.wrapper.find('input[data-encname]').setValue('Agguato');
    await ctx.wrapper.find('[data-act=encSave]').trigger('click'); await settle();
    expect(text('#encSt')).toBe('Salvato in archivio ✓');
    const saved = ctx.server.db.cards.find((c) => c.kind === 'enc');
    expect(saved).toMatchObject({ nome: 'Agguato', pg: 4, tier: 1 });
    expect(ctx.wrapper.find('[data-act=encSave]').text()).toBe('Salva modifiche');
    await ctx.wrapper.find('[data-act=encSaveNew]').trigger('click'); await settle();
    expect(ctx.server.db.cards.filter((c) => c.kind === 'enc').map((c) => c.nome).sort()).toEqual(['Agguato', 'Agguato (copia)']);
  });

  it('an encounter opened from the archive is loaded for editing, and "Svuota" clears it', async () => {
    await open('/archivio', { cards: [adv('a1', 'Goblin'), { id: 'x1', kind: 'enc', nome: 'Imboscata', pg: 3, tier: 1, rows: [{ ref: 'a1', nome: 'Goblin', tipo: 'Standard', tier: 1, n: 2 }], env: '' }] });
    ctx.wrapper.findAll('.tile')[1].find('.tedit').element.click(); await settle(); // the list is sorted by name: Goblin, Imboscata
    expect(ctx.router.currentRoute.value.name).toBe('incontro');
    expect(ctx.wrapper.find('input[data-encname]').element.value).toBe('Imboscata');
    expect(text('#encSt')).toBe("Caricato dall'archivio");
    await button('Svuota').trigger('click');
    expect(ctx.wrapper.find('input[data-encname]').element.value).toBe('');
  });

  it('"Vai al Tracker" starts the fight: Minions in groups as big as the party, others one by one', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a1');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a1');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('m1');
    for (let i = 0; i < 5; i++) await ctx.wrapper.findAll('.etab .step button')[3].trigger('click'); // 6 Minions
    await ctx.wrapper.find('select[data-env]').setValue('e1');
    await button('Vai al Tracker →').trigger('click'); await settle();
    expect(ctx.router.currentRoute.value.name).toBe('tracker');
    expect(ctx.wrapper.findAll('.cmb .cname input').map((i) => i.element.value)).toEqual(['Goblin', 'Goblin #2', 'Ratto · gruppo 1', 'Ratto · gruppo 2']);
    expect(ctx.wrapper.findAll('.cmb .pips.mem span').map((s) => s.text())).toEqual(['Vivi 4/4', 'Vivi 2/2']);
    expect(text('.envb summary')).toContain('Guado');
    expect(text('.log li')).toBe("Caricato l'incontro: 8 avversari");
  });
});

describe('Tracker', () => {
  async function withFight(extra = {}) {
    await open('/archivio', { cards: [...SEED().cards.filter((c) => c.id !== 'e1'), env('e1', 'Guado', { feat: [{ n: 'Acque traditrici', t: 'Passiva', d: 'Il PG tira 1d6', pc: 2 }], cd: [{ n: 'La piena', v: '3', tipo: 'Ciclico', desc: 'Sale', eff: 'Travolge' }] }), ...(extra.cards || [])] });
    ctx.wrapper.find('.tile .tmain').element.click();
    return ctx;
  }
  const addAdv = async (id) => { await ctx.wrapper.find('#tAdd').setValue(id); };
  const goTracker = async () => { await ctx.router.push('/tracker'); await settle(); };

  it('starts empty with the message and the Fear counter at 0', async () => {
    await open('/tracker');
    expect(text('.empty')).toMatch(/Nessun avversario in campo/);
    expect(text('#fearbox .big')).toBe('0');
    expect(ctx.wrapper.findAll('#fearbox .fpips i.on')).toHaveLength(0);
  });

  it('adds adversaries from the archive and generic ones; copies are numbered', async () => {
    await open('/tracker');
    await addAdv('a1'); await addAdv('a1'); await addAdv('gen:Solo');
    expect(ctx.wrapper.findAll('.cmb .cname input').map((i) => i.element.value)).toEqual(['Goblin', 'Goblin #2', 'Solo generico']);
    expect(ctx.wrapper.findAll('.cmb .tag').map((t) => t.text())).toEqual(['valori stimati']);
    await addAdv('m1');
    expect(ctx.wrapper.findAll('.cmb .cname input').at(-1).element.value).toBe('Ratto · gruppo 1');
  });

  it('attack: a normal hit, a natural 20 critical hit', async () => {
    await open('/tracker');
    await addAdv('a1');
    dice(0.5); // d20 = 11, 1d8 = 5
    await ctx.wrapper.find('.cmb .cacts .pri').trigger('click');
    expect(text('.cmb .last')).toBe('Goblin → d20 11 +1 = 12 (colpisce se ≥ Evasione del PG) · danno [5] +3 = 8 fis');
    expect(text('.log li')).toBe(text('.cmb .last'));
    dice(0.99); // d20 = 20
    await ctx.wrapper.find('.cmb .cacts .pri').trigger('click');
    expect(text('.cmb .last')).toContain('20 NATURALE, CRITICO!');
    expect(ctx.wrapper.find('.log li').classes()).toContain('crit');
  });

  it('damage marks HP by the thresholds and defeats the adversary', async () => {
    await open('/tracker');
    await addAdv('a1');
    const apply = async (n) => { await ctx.wrapper.find('.dmg input').setValue(String(n)); await ctx.wrapper.find('.dmg button').trigger('click'); };
    await apply(5);
    expect(text('.cmb .last')).toBe('Goblin subisce 5 danni → segna 1 PF (Minore) (PF 1/6)');
    await apply(7);
    expect(text('.cmb .pips span')).toBe('PF 3/6');
    await apply(12); await apply(12);
    expect(ctx.wrapper.find('.cmb').classes()).toContain('out');
    expect(text('.cmb .last')).toContain('SCONFITTO');
  });

  it('Minion group: damage defeats members, X extra damage defeats more, size can change', async () => {
    await open('/tracker');
    await addAdv('m1');
    await ctx.wrapper.find('.dmg input').setValue('7'); await ctx.wrapper.find('.dmg button').trigger('click'); // 1 + floor(7/3) = 3
    expect(text('.cmb .last')).toBe('Ratto · gruppo 1 subisce 7: abbattuti 3 (1 + 2 extra con Minion (3)) · restano 1/4');
    await ctx.wrapper.find('.gsz').trigger('click'); // − member
    expect(ctx.wrapper.find('.gline .cnt').text()).toBe('3');
    expect(text('.log li')).toBe('Ratto · gruppo 1: tolto un membro (3)');
  });

  it('clicking a pip marks up to it; clicking the last marked one clears it', async () => {
    await open('/tracker');
    await addAdv('a1');
    const pf = () => ctx.wrapper.findAll('.cmb .pips:not(.st) button');
    await pf()[2].trigger('click');
    expect(text('.cmb .pips span')).toBe('PF 3/6');
    await pf()[2].trigger('click');
    expect(text('.cmb .pips span')).toBe('PF 2/6');
    await ctx.wrapper.findAll('.cmb .pips.st button')[0].trigger('click');
    expect(text('.cmb .pips.st span')).toBe('Stress 1/3');
  });

  it('renames a combatant (and keeps the old name if the new one is empty)', async () => {
    await open('/tracker');
    await addAdv('a1');
    const input = ctx.wrapper.find('.cname input');
    await input.setValue('Capo Goblin'); await input.trigger('change');
    expect(text('.log li')).toBe('Goblin ora si chiama «Capo Goblin»');
    await input.setValue('  '); await input.trigger('change');
    expect(input.element.value).toBe('Capo Goblin');
    expect(text('.cmb .s')).toContain('Scheda: Goblin');
  });

  it('a feature that costs Fear needs the Fear, spends it and is logged', async () => {
    await open('/tracker', { cards: [adv('a1', 'Goblin', { feat: [{ n: 'Urlo', t: 'Azione', ct: 'Paura', pc: '2', d: 'Spaventa' }] })] });
    await addAdv('a1');
    await ctx.wrapper.find('.cfeat summary').trigger('click');
    const use = () => ctx.wrapper.find('.cfeat .row button');
    expect(use().text()).toBe('Usa · −2 Paura');
    expect(use().attributes('disabled')).toBeDefined();
    expect(text('.cfeat .row .s')).toBe('Paura insufficiente');
    await ctx.wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    await ctx.wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    await ctx.wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    expect(use().attributes('disabled')).toBeUndefined();
    await use().trigger('click');
    expect(text('#fearbox .big')).toBe('1');
    expect(text('.log li')).toBe('Goblin: Urlo (−2 Paura)');
    expect(ctx.wrapper.find('.log li').classes()).toContain('crit');
  });

  it('Fear is kept between 0 and 12 and saved on the server', async () => {
    await open('/tracker');
    const minus = ctx.wrapper.find('#fearbox button[aria-label="Spendi una Paura"]');
    await minus.trigger('click');
    expect(text('#fearbox .big')).toBe('0');
    for (let i = 0; i < 14; i++) await ctx.wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    expect(text('#fearbox .big')).toBe('12');
    await vi.waitFor(() => expect(ctx.server.db.state.paura).toBe(12), { timeout: 2000 });
  });

  it('dice in a feature text are buttons that roll and write the log', async () => {
    await open('/tracker', { cards: [adv('a1', 'Goblin', { feat: [{ n: 'Colpo', t: 'Azione', d: 'Infligge 2d6+1 danni.' }] })] });
    await addAdv('a1');
    await ctx.wrapper.find('.cfeat summary').trigger('click');
    dice(0.5); // d6 = 4
    await ctx.wrapper.find('.cfeat .dlink').trigger('click');
    expect(text('.log li')).toBe('Goblin · Colpo → 2d6+1: [4, 4] +1 = 9');
    expect(text('.cmb .last')).toBe('Goblin · Colpo → 2d6+1: [4, 4] +1 = 9');
    expect(ctx.wrapper.find('.log li').classes()).toContain('roll');
  });

  it('dice box: rolls what is typed, d20, and says when it cannot read it', async () => {
    await open('/tracker');
    dice(0.5);
    await ctx.wrapper.find('#expr').setValue('3d4+2');
    await ctx.wrapper.find('[data-act=rollx]').trigger('click');
    expect(text('.log li')).toBe('3d4+2: [3, 3, 3] +2 = 11');
    await ctx.wrapper.find('[data-act=d20]').trigger('click');
    expect(text('.log li')).toBe('d20: 11');
    await ctx.wrapper.find('#expr').setValue('boh'); await ctx.wrapper.find('[data-act=rollx]').trigger('click');
    expect(text('.log li')).toBe('«boh» non è leggibile: usa ad es. 2d6+3');
  });

  it('free countdowns: add, change, remove', async () => {
    await open('/tracker');
    await ctx.wrapper.find('#cdN').setValue('Rinforzi');
    await ctx.wrapper.find('[data-act=cdAdd]').trigger('click');
    expect(text('.bal:nth-of-type(2) .row b')).toBe('Rinforzi');
    await ctx.wrapper.find('.bal:nth-of-type(2) .step button').trigger('click');
    expect(ctx.wrapper.find('.bal:nth-of-type(2) .step b').text()).toBe('3');
    await ctx.wrapper.find('.bal:nth-of-type(2) .x').trigger('click');
    expect(ctx.wrapper.find('.bal:nth-of-type(2) .step').exists()).toBe(false);
  });

  it('environment: features that cost Fear, and countdowns that log at 0 and restart when cyclic', async () => {
    await open('/tracker', { cards: [env('e1', 'Guado', { feat: [{ n: 'Acque traditrici', t: 'Passiva', d: 'Tira 1d6', pc: 2 }], cd: [{ n: 'La piena', v: '2', tipo: 'Ciclico', eff: 'Travolge' }] })] });
    await ctx.wrapper.find('#tEnv').setValue('e1');
    expect(text('.envb summary')).toContain('Guado');
    expect(ctx.wrapper.find('.envb .row button').attributes('disabled')).toBeDefined();
    expect(text('.ecdv')).toBe('2');
    await ctx.wrapper.find('.cdb').trigger('click'); // −1
    expect(text('.ecdv')).toBe('1');
    await ctx.wrapper.find('.cdb').trigger('click'); // reaches 0 -> logged, cyclic restarts
    expect(text('.ecdv')).toBe('2');
    expect(ctx.wrapper.findAll('.log li').map((l) => l.text())).toEqual(['«La piena» riparte da 2', 'Conto alla rovescia «La piena» arrivato a 0: Travolge']);
    await ctx.wrapper.findAll('.cdb')[1].trigger('click'); // +1, never above the start
    expect(text('.ecdv')).toBe('2');
  });

  it('"Svuota" clears the fight; "Importa dall\'Incontro" brings the prepared one', async () => {
    await open('/incontro');
    await ctx.wrapper.find('select[data-eadd=arch]').setValue('a2');
    await ctx.router.push('/tracker'); await settle();
    await button("Importa dall'Incontro").trigger('click');
    expect(ctx.wrapper.findAll('.cmb')).toHaveLength(1);
    await button('Svuota').trigger('click');
    expect(ctx.wrapper.findAll('.cmb')).toHaveLength(0);
    expect(ctx.wrapper.find('.log li').exists()).toBe(false);
  });

  it('the fight is kept on this device', async () => {
    await open('/tracker');
    await addAdv('a1');
    await settle();
    expect(JSON.parse(localStorage.getItem('forgia-trk')).cs).toHaveLength(1);
  });

  it('opening an encounter in the Tracker from the archive card window starts the fight', async () => {
    await open('/archivio', { cards: [adv('a1', 'Goblin'), { id: 'x1', kind: 'enc', nome: 'Imboscata', pg: 4, tier: 1, rows: [{ ref: 'a1', nome: 'Goblin', tipo: 'Standard', tier: 1, n: 2 }], env: '' }] });
    ctx.wrapper.find('.tile .tgo').element.click(); await settle();
    expect(ctx.router.currentRoute.value.name).toBe('tracker');
    expect(ctx.wrapper.findAll('.cmb')).toHaveLength(2);
  });
});
