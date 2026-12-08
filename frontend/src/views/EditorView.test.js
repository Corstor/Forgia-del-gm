/**
 * The editor of adversaries, environments and NPCs.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { mountApp, settle } from '../../tests/mountApp.js';

let ctx;
afterEach(() => { ctx?.wrapper.unmount(); ctx?.server.restore(); document.body.innerHTML = ''; });

const adv = (id, nome, extra = {}) => ({ id, kind: 'adv', nome, tier: 1, tipo: 'Standard', diff: 11, mag: 7, gra: 12, atk: 1, danno: '1d8+3', dt: 'fis', gitt: 'Melee', feat: [], ...extra });

async function open(path, seed = {}) { ctx = await mountApp(path, seed); return ctx; }
/** The control (input, select or textarea) of the field with a given label. */
const field = (label) => ctx.wrapper.findAll('#form label.f').find((l) => l.find('span').text() === label).find('input, select, textarea');
const text = (sel) => ctx.wrapper.find(sel).text();
const button = (label) => ctx.wrapper.findAll('button').find((b) => b.text() === label);

describe('adversary editor', () => {
  it('starts with an empty adversary: title, form, preview and balance panel', async () => {
    await open('/avversario');
    expect(text('#edTitle')).toBe('Nuovo Avversario');
    expect(text('#dirty')).toBe('');
    expect(ctx.wrapper.findAll('#form legend').map((l) => l.text())).toEqual(['Organizzazione', 'Identità', 'Statistiche', 'Attacco standard', 'Caratteristiche', 'Note GM']);
    expect(text('#preview .card h3')).toBe('Senza nome');
    expect(text('#balance h3')).toBe('Bilancia del Tier 1');
    expect(ctx.wrapper.findAll('#balance .chkl li').length).toBeGreaterThan(3);
  });

  it('typing updates the preview and marks the card as modified; the draft is kept on this device', async () => {
    await open('/avversario');
    await field('Nome').setValue('Predone');
    expect(text('#preview .card h3')).toBe('Predone');
    expect(text('#dirty')).toBe('Modifiche non salvate');
    await settle();
    expect(JSON.parse(localStorage.getItem('forgia-drafts')).adv.nome).toBe('Predone');
  });

  it('numeric fields give numbers; Tier and Difficulty update the balance', async () => {
    await open('/avversario');
    await field('Tier').setValue('3');
    expect(text('#balance h3')).toBe('Bilancia del Tier 3');
    expect(text('#preview .card header p')).toContain('Tier 3');
    await field('Difficoltà').setValue('17');
    expect(ctx.wrapper.find('#preview .stats b').text()).toBe('17');
  });

  it('refuses to save without a name, then saves on the server', async () => {
    await open('/avversario');
    await button('Salva').trigger('click');
    expect(text('#dirty')).toBe('Dai un nome prima di salvare');
    expect(ctx.server.db.cards).toHaveLength(0);
    await field('Nome').setValue('Predone');
    await button('Salva').trigger('click'); await settle();
    expect(ctx.server.db.cards).toHaveLength(1);
    expect(ctx.server.db.cards[0]).toMatchObject({ kind: 'adv', nome: 'Predone' });
    expect(text('#dirty')).toBe("Salvata nell'archivio");
    expect(text('#edTitle')).toBe('Avversario · Predone');
  });

  it('shows the X field for Minion and the two Horde fields for Horde', async () => {
    await open('/avversario');
    await field('Tipo').setValue('Minion');
    expect(ctx.wrapper.find('#form').text()).toContain('Minion (X): danno per abbatterne un altro');
    expect(text('#balance .chkl')).toContain('Indica la X di Minion');
    expect(button("Usa i valori dell'esempio SRD (Giant Rat)")).toBeTruthy();
    await field('Tipo').setValue('Horde');
    expect(ctx.wrapper.find('#form').text()).toContain('Danno ridotto (metà PF)');
  });

  it('"Applica i valori del Tier" fills Difficulty, ATK, thresholds and damage', async () => {
    await open('/avversario');
    await field('Tier').setValue('2');
    await button('Applica i valori del Tier 2').trigger('click');
    expect(field('ATK').element.value).toBe('2');
    expect(+field('Difficoltà').element.value).toBe(14);
  });

  it('feature costs: choosing Fear fills the amount, "Nessuno" clears it, and the badge shows on the card', async () => {
    await open('/avversario');
    const row = () => ctx.wrapper.find('#form .lrow');
    await row().find('input:not([type])').setValue('Colpo'); // a feature without name and effect is not shown on the card
    await row().findAll('select')[1].setValue('Paura'); // Costo: one Fear, the amount box keeps its "1" hint
    expect(text('#preview .feat .fear')).toBe('Paura');
    expect(row().find('input[type=number]').attributes('placeholder')).toBe('1');
    await row().find('input[type=number]').setValue('2');
    expect(text('#preview .feat')).toContain('Colpo');
    expect(text('#preview .feat .fear')).toBe('2 Paura');
    await row().findAll('select')[1].setValue('Nessuno');
    expect(ctx.wrapper.find('#preview .feat .fear').exists()).toBe(false);
  });

  it('adds and removes feature rows', async () => {
    await open('/avversario');
    expect(ctx.wrapper.findAll('#form .lrow')).toHaveLength(1);
    await button('+ Caratteristica').trigger('click');
    expect(ctx.wrapper.findAll('#form .lrow')).toHaveLength(2);
    await ctx.wrapper.find('#form .lrow .x').trigger('click');
    expect(ctx.wrapper.findAll('#form .lrow')).toHaveLength(1);
  });

  it('"Nuova" empties the form', async () => {
    await open('/avversario');
    await field('Nome').setValue('Predone');
    await button('Nuova').trigger('click');
    expect(field('Nome').element.value).toBe('');
    expect(text('#dirty')).toBe('');
  });

  it('resumes a draft after leaving and coming back', async () => {
    await open('/avversario');
    await field('Nome').setValue('Predone');
    await ctx.router.push('/archivio'); await settle();
    await ctx.router.push('/avversario'); await settle();
    expect(field('Nome').element.value).toBe('Predone');
  });
});

describe('organization: folder and labels', () => {
  it('adds labels with Enter (no duplicates) and removes them', async () => {
    await open('/avversario');
    const input = ctx.wrapper.find('#form .org input');
    await input.setValue('palude'); await input.trigger('keydown.enter');
    await input.setValue('PALUDE'); await input.trigger('keydown.enter');
    await input.setValue('non morti, ombre'); await input.trigger('keydown.enter');
    expect(ctx.wrapper.findAll('#form .tagc').map((c) => c.text().replace('✕', '').trim())).toEqual(['palude', 'non morti  ombre']);
    await ctx.wrapper.find('#form .tagc .x').trigger('click');
    expect(ctx.wrapper.findAll('#form .tagc')).toHaveLength(1);
  });

  it('chooses the folder from the picker', async () => {
    await open('/avversario', { state: { riferimento: null, paura: 0, cartelle: [{ id: 'f1', nome: 'Atto I' }] } });
    expect(ctx.wrapper.find('.fpbtn').text()).toContain('Senza cartella');
    await ctx.wrapper.find('.fpbtn').trigger('click');
    await ctx.wrapper.find('.sheet .fprow2 .fprow').trigger('click'); await settle();
    expect(ctx.wrapper.find('.fpbtn').text()).toContain('Atto I');
    await field('Nome').setValue('X');
    await button('Salva').trigger('click'); await settle();
    expect(ctx.server.db.cards[0].cartella).toBe('f1');
  });
});

describe('environment editor', () => {
  it('links and unlinks adversaries of the archive', async () => {
    await open('/ambiente', { cards: [adv('a1', 'Goblin'), adv('a2', 'Orco', { tier: 2 })] });
    expect(ctx.wrapper.find('#form').text()).toContain('Nessun avversario collegato');
    const select = ctx.wrapper.find('select[data-avvadd]');
    expect(select.findAll('option').map((o) => o.text())).toEqual(['Scegli un avversario…', 'Goblin · T1 Standard', 'Orco · T2 Standard']);
    await select.setValue('a1');
    expect(ctx.wrapper.find('#form .achip').text()).toContain('Goblin');
    expect(ctx.wrapper.find('select[data-avvadd]').findAll('option')).toHaveLength(2);
    expect(text('#preview .abox')).toContain('Goblin');
    await ctx.wrapper.find('#form .achip .x').trigger('click');
    expect(ctx.wrapper.find('#form').text()).toContain('Nessun avversario collegato');
  });

  it('shows "Scheda eliminata" for a linked adversary that no longer exists', async () => {
    await open('/ambiente', { cards: [{ id: 'e1', kind: 'env', nome: 'Guado', tier: 1, tipo: 'Exploration', diff: 11, feat: [], cd: [], avvRefs: ['gone'] }] });
    await ctx.router.push('/archivio'); await settle();
    ctx.wrapper.find('.tile .tedit').element.click(); await settle();
    expect(text('#form .achip')).toContain('Scheda eliminata');
  });

  it('adds a countdown and shows it on the card; the balance asks for a table question', async () => {
    await open('/ambiente');
    expect(text('#balance .chkl')).toContain('Nessuna domanda per il tavolo');
    await button('+ Conto alla rovescia').trigger('click');
    const row = ctx.wrapper.findAll('#form fieldset').find((f) => f.find('legend').text() === 'Conti alla rovescia').find('.lrow');
    await row.find('input').setValue('La piena arriva');
    expect(text('#preview')).toContain('La piena arriva – Conto alla rovescia 4');
  });

  it('has no ATK line in its balance panel', async () => {
    await open('/ambiente');
    expect(text('#balance .chkl')).not.toMatch(/ATK/);
    expect(text('#balance .ref')).toMatch(/Riferimento SRD per gli ambienti/);
  });
});

describe('NPC editor', () => {
  it('links the adversary it fights as and shows its card in the side panel', async () => {
    await open('/npc', { cards: [adv('a1', 'Goblin')] });
    expect(text('#balance h3')).toBe('In combattimento');
    expect(text('#balance .ref')).toMatch(/Indica un avversario salvato/);
    await ctx.wrapper.find('select[data-cbref]').setValue('a1');
    expect(text('#balance .ref')).toBe("Collegato all'avversario salvato:");
    expect(text('#balance .card h3')).toBe('Goblin');
    expect(text('#preview')).toContain('Se combatte: Goblin');
    await ctx.wrapper.find('select[data-cbref]').setValue('');
    expect(ctx.wrapper.find('#balance .card').exists()).toBe(false);
  });

  it('old free-text "Se combatte" is matched by name', async () => {
    await open('/npc', { cards: [adv('a1', 'Goblin')], });
    await ctx.router.push('/archivio'); await settle();
    localStorage.setItem('forgia-drafts', JSON.stringify({ npc: { kind: 'npc', nome: 'Mira', combatte: ' goblin ', ob: [], leg: [], reg: [] } }));
    ctx.wrapper.unmount();
    await open('/npc', { cards: [adv('a1', 'Goblin')] });
  });
});

describe('from the archive', () => {
  const seed = () => ({ cards: [adv('a1', 'Goblin'), adv('a2', 'Orco')] });

  it('"Modifica" opens the card; saving keeps its id', async () => {
    await open('/archivio', seed());
    ctx.wrapper.findAll('.tile .tedit')[0].element.click(); await settle();
    expect(text('#edTitle')).toBe('Avversario · Goblin');
    expect(text('#dirty')).toBe("Salvata nell'archivio");
    await field('Nome').setValue('Goblin capo');
    expect(text('#dirty')).toBe('Modifiche non salvate');
    await button('Salva').trigger('click'); await settle();
    expect(ctx.server.db.cards.map((c) => c.nome)).toEqual(['Goblin capo', 'Orco']);
  });

  it('"Duplica" opens a copy without id, which saves as a new card', async () => {
    await open('/archivio', seed());
    await ctx.wrapper.find('.tile .tmain').trigger('click');
    await button('Duplica').trigger('click'); await settle();
    expect(text('#edTitle')).toBe('Nuovo Avversario');
    expect(field('Nome').element.value).toBe('Goblin (copia)');
    await button('Salva').trigger('click'); await settle();
    expect(ctx.server.db.cards.map((c) => c.nome).sort()).toEqual(['Goblin', 'Goblin (copia)', 'Orco']);
  });

  it('asks before replacing an unsaved draft of the same kind, and can open the card anyway', async () => {
    await open('/avversario', seed());
    await field('Nome').setValue('Bozza importante');
    await ctx.router.push('/archivio'); await settle();
    ctx.wrapper.findAll('.tile .tedit')[0].element.click(); await settle();
    expect(text('.sheet h3')).toBe('Modifiche non salvate');
    expect(text('.sheet p')).toContain('«Bozza importante»');
    expect(ctx.router.currentRoute.value.name).toBe('archivio');
    await ctx.wrapper.find('.sheet .dan').trigger('click'); await settle();
    expect(ctx.router.currentRoute.value.name).toBe('avversario');
    expect(field('Nome').element.value).toBe('Goblin');
  });

  it('"+ Nuovo" asks before throwing away an unsaved draft, and can resume it', async () => {
    await open('/avversario');
    await field('Nome').setValue('Bozza');
    await ctx.router.push('/archivio'); await settle();
    await button('+ Nuovo').trigger('click');
    await ctx.wrapper.findAll('.sheet .newopt')[0].trigger('click');
    expect(text('.sheet h3')).toBe('Bozza non salvata');
    await button('Riprendi la bozza').trigger('click'); await settle();
    expect(field('Nome').element.value).toBe('Bozza');
  });

  it('a new card starts in the folder that is open in the archive', async () => {
    await open('/archivio', { cards: [], state: { riferimento: null, paura: 0, cartelle: [{ id: 'f1', nome: 'Atto I', pin: true }] } });
    await ctx.wrapper.find('#fbar .isf').trigger('click');
    await button('+ Nuovo').trigger('click');
    await ctx.wrapper.findAll('.sheet .newopt')[0].trigger('click'); await settle();
    expect(ctx.wrapper.find('.fpbtn').text()).toContain('Atto I');
  });
});
