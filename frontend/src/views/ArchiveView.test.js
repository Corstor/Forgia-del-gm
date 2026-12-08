/**
 * The archive view: listing, filters, folders, labels, pages, selection, deletion, import and export.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mountApp, settle } from '../../tests/mountApp.js';

let ctx;
afterEach(() => { ctx?.wrapper.unmount(); ctx?.server.restore(); document.body.innerHTML = ''; });

const adv = (id, nome, extra = {}) => ({ id, kind: 'adv', nome, tier: 1, tipo: 'Standard', diff: 11, danno: '1d8+3', dt: 'fis', ...extra });
const env = (id, nome, extra = {}) => ({ id, kind: 'env', nome, tier: 2, tipo: 'Exploration', diff: 14, ...extra });
const npc = (id, nome, extra = {}) => ({ id, kind: 'npc', nome, ruolo: 'Oste', ...extra });
const SEED = () => ({
  cards: [adv('a1', 'Goblin', { tags: ['palude'], cartella: 'f1' }), adv('a2', 'Orco', { tier: 2, diff: 14 }), env('e1', 'Guado', { tags: ['palude'] }), npc('n1', 'Mira')],
  state: { riferimento: null, paura: 0, cartelle: [{ id: 'f1', nome: 'Atto I', pin: true }] },
});
const tiles = () => ctx.wrapper.findAll('.tile b').map((b) => b.text());
const button = (text) => ctx.wrapper.findAll('button').find((b) => b.text().includes(text));

async function open(seed = SEED()) {
  ctx = await mountApp('/archivio', seed);
  return ctx;
}

describe('listing and filters', () => {
  it('lists every card sorted by name, with kind buttons and their counts', async () => {
    await open();
    expect(tiles()).toEqual(['Goblin', 'Guado', 'Mira', 'Orco']);
    expect(ctx.wrapper.findAll('#filters button').map((b) => b.text())).toEqual(['Tutte (4)', 'Avversari (2)', 'Ambienti (1)', 'NPC (1)', 'Incontri (0)', 'Filtri ▾']);
    expect(ctx.wrapper.find('.tile .s').text()).toBe('Tier 1 · Standard · Diff 11 · 1d8+3 fis');
  });

  it('filters by kind, by search text and says when nothing matches', async () => {
    await open();
    await button('Avversari (2)').trigger('click');
    expect(tiles()).toEqual(['Goblin', 'Orco']);
    await ctx.wrapper.find('#q').setValue('gob');
    expect(tiles()).toEqual(['Goblin']);
    await ctx.wrapper.find('#q').setValue('zzz');
    expect(ctx.wrapper.find('.empty').text()).toBe('Nessuna scheda corrisponde alla ricerca.');
  });

  it('shows the empty-archive message when there are no cards', async () => {
    await open({ cards: [] });
    expect(ctx.wrapper.find('.empty').text()).toMatch(/L'archivio è vuoto/);
  });

  it('filters by folder and by label, and the counts follow', async () => {
    await open();
    expect(ctx.wrapper.find('#fbar').text()).toContain('Atto I 1');
    await ctx.wrapper.find('#fbar .isf').trigger('click');
    expect(tiles()).toEqual(['Goblin']);
    await ctx.wrapper.find('#fbar .fchip').trigger('click'); // Tutte
    await ctx.wrapper.find('#tagbar .tchip').trigger('click'); // palude
    expect(tiles()).toEqual(['Goblin', 'Guado']);
    expect(ctx.wrapper.find('#fcount').text()).toBe('2 risultati con i filtri attivi');
    await ctx.wrapper.find('.tclr').trigger('click');
    expect(tiles()).toHaveLength(4);
  });

  it('advanced filters: Tier, Difficulty range and sorting; NPC hides Tier and Difficulty', async () => {
    await open();
    await button('Filtri').trigger('click');
    const selects = ctx.wrapper.findAll('#filters2 select');
    await selects[0].setValue('2');
    expect(tiles()).toEqual(['Guado', 'Orco']);
    await selects[0].setValue('');
    await ctx.wrapper.findAll('#filters2 input')[0].setValue('12');
    expect(tiles()).toEqual(['Guado', 'Orco']);
    await ctx.wrapper.find('#filters2 .fend button').trigger('click');
    await ctx.wrapper.findAll('#filters2 select').at(-1).setValue('recenti');
    await button('NPC (1)').trigger('click');
    expect(ctx.wrapper.findAll('#filters2 label').map((l) => l.find('span').text())).toEqual(['Ordina per']);
  });

  it('splits the list in pages of 24 and goes back to page 1 when a filter changes', async () => {
    const cards = Array.from({ length: 30 }, (_, i) => adv(`c${i}`, `Mostro ${String(i).padStart(2, '0')}`));
    await open({ cards });
    expect(tiles()).toHaveLength(24);
    expect(ctx.wrapper.find('.pager').text()).toContain('Pagina 1 di 2');
    await ctx.wrapper.findAll('.pager button')[1].trigger('click');
    expect(tiles()).toHaveLength(6);
    expect(ctx.wrapper.find('.pager').text()).toContain('25–30 di 30');
    await ctx.wrapper.find('#q').setValue('Mostro 0');
    expect(ctx.wrapper.find('.pager').exists()).toBe(false);
    expect(tiles()).toHaveLength(10);
  });
});

describe('opening, deleting and creating', () => {
  it('opens a card in the window with its actions and closes it', async () => {
    await open();
    await ctx.wrapper.find('.tile .tmain').trigger('click');
    expect(ctx.wrapper.find('.sheet').classes()).toContain('on');
    expect(ctx.wrapper.find('.sheet .card h3').text()).toBe('Goblin');
    expect(ctx.wrapper.findAll('.sheet .acts button').map((b) => b.text())).toEqual(['← Indietro', 'Modifica', 'Copia markdown', 'Scarica .md', 'Duplica', 'Elimina']);
    expect(ctx.wrapper.find('.sheet .orgl').text()).toContain('Atto I');
    await ctx.wrapper.find('.sheet .acts button').trigger('click');
    expect(ctx.wrapper.find('.sheet').classes()).not.toContain('on');
  });

  it('opens a linked adversary from an environment and can go back', async () => {
    await open({ cards: [adv('a1', 'Goblin'), env('e1', 'Guado', { avvRefs: ['a1'] })] });
    await ctx.wrapper.findAll('.tile .tmain')[1].trigger('click');
    expect(ctx.wrapper.find('.sheet .abox .alink').text()).toContain('Goblin');
    await ctx.wrapper.find('.sheet .abox .alink').trigger('click');
    expect(ctx.wrapper.find('.sheet .card h3').text()).toBe('Goblin');
    expect(ctx.wrapper.find('.sheet .acts button').text()).toBe('← Guado');
    await ctx.wrapper.find('.sheet .acts button').trigger('click');
    expect(ctx.wrapper.find('.sheet .card h3').text()).toBe('Guado');
  });

  it('asks before deleting, then removes the card from the server', async () => {
    await open();
    await ctx.wrapper.findAll('.tile .tdel')[0].trigger('click');
    expect(ctx.wrapper.find('.sheet h3').text()).toBe('Eliminare questa scheda?');
    expect(ctx.wrapper.find('.sheet p').text()).toContain('«Goblin» (Avversario)');
    await ctx.wrapper.find('.sheet .dangerbtn').trigger('click');
    await settle();
    expect(tiles()).toEqual(['Guado', 'Mira', 'Orco']);
    expect(ctx.server.db.cards.map((c) => c.id)).not.toContain('a1');
    expect(ctx.wrapper.find('.sheet').classes()).not.toContain('on');
  });

  it('the card window asks to confirm the deletion in two steps', async () => {
    await open();
    await ctx.wrapper.find('.tile .tmain').trigger('click');
    await ctx.wrapper.find('.sheet .acts .dan').trigger('click');
    expect(ctx.wrapper.find('.sheet .acts .dan').text()).toBe('Conferma eliminazione');
    await ctx.wrapper.find('.sheet .acts .dan').trigger('click'); await settle();
    expect(ctx.server.db.cards).toHaveLength(3);
  });

  it('"Modifica" opens the editor on that card', async () => {
    await open();
    await ctx.wrapper.find('.tile .tedit').trigger('click');
    await settle();
    expect(ctx.router.currentRoute.value.name).toBe('avversario');
    expect(JSON.parse(localStorage.getItem('forgia-drafts')).adv.nome).toBe('Goblin');
  });

  it('"+ Nuovo" offers the four kinds', async () => {
    await open();
    await button('+ Nuovo').trigger('click');
    expect(ctx.wrapper.findAll('.sheet .newopt b').map((b) => b.text())).toEqual(['Avversario', 'Ambiente', 'NPC', 'Incontro']);
    await ctx.wrapper.findAll('.sheet .newopt')[2].trigger('click'); await settle();
    expect(ctx.router.currentRoute.value.name).toBe('npc');
  });
});

describe('folders', () => {
  it('creates a folder from the picker by typing its name', async () => {
    await open();
    await button('Tutte le cartelle…').trigger('click');
    expect(ctx.wrapper.find('.sheet h3').text()).toBe('Cartelle');
    await ctx.wrapper.find('#fpQ').setValue('Miniera');
    await ctx.wrapper.find('#fpList [data-fpnew]').trigger('click'); await settle();
    expect(ctx.server.db.state.cartelle.map((f) => f.nome)).toEqual(['Atto I', 'Miniera']);
    expect(ctx.wrapper.find('.sheet').classes()).not.toContain('on');
    expect(ctx.wrapper.find('#fbar').text()).toContain('Miniera 0');
  });

  it('pins, renames and deletes folders', async () => {
    await open();
    await button('Tutte le cartelle…').trigger('click');
    await ctx.wrapper.find('.fpin').trigger('click'); await settle();
    expect(ctx.server.db.state.cartelle[0].pin).toBe(false);
    await ctx.wrapper.findAll('.sheet .acts button').find((b) => b.text() === 'Rinomina o elimina').trigger('click');
    const input = ctx.wrapper.find('.sheet input[aria-label="Nome cartella"]');
    await input.setValue('Atto Uno'); await input.trigger('change'); await settle();
    expect(ctx.server.db.state.cartelle[0].nome).toBe('Atto Uno');
    await ctx.wrapper.find('.sheet .x.dan').trigger('click');
    await ctx.wrapper.find('.sheet .dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.state.cartelle).toEqual([]);
    expect(ctx.server.db.cards.find((c) => c.id === 'a1')).toBeTruthy(); // the card is kept
  });
});

describe('multiple selection', () => {
  it('selects cards and adds a label to all of them', async () => {
    await open();
    await button('Seleziona').trigger('click');
    await ctx.wrapper.findAll('.tile .tmain')[0].trigger('click');
    await ctx.wrapper.findAll('.tile .tmain')[1].trigger('click');
    expect(ctx.wrapper.find('.bulkbar b').text()).toBe('2 selezionate');
    await ctx.wrapper.find('.bulkbar input').setValue('nuova');
    await ctx.wrapper.find('[data-act=bulkTag]').trigger('click'); await settle();
    expect(ctx.wrapper.find('#bulkSt').text()).toBe('Etichetta «nuova» aggiunta: 2 ✓');
    expect(ctx.server.db.cards.filter((c) => (c.tags || []).includes('nuova')).map((c) => c.id).sort()).toEqual(['a1', 'e1']);
    await ctx.wrapper.find('.bulkbar .pri').trigger('click');
    expect(ctx.wrapper.find('.bulkbar').exists()).toBe(false);
  });

  it('moves the selected cards to a folder', async () => {
    await open();
    await button('Seleziona').trigger('click');
    await ctx.wrapper.findAll('.tile .tmain')[3].trigger('click');
    await button('Sposta in cartella…').trigger('click');
    await ctx.wrapper.find('.sheet .fprow2 .fprow').trigger('click'); await settle();
    expect(ctx.server.db.cards.find((c) => c.id === 'a2').cartella).toBe('f1');
  });
});

describe('import and export', () => {
  it('imports a backup file with a preview', async () => {
    await open({ cards: [adv('a1', 'Goblin')] });
    const file = new File([JSON.stringify({ schede: [adv('a1', 'Goblin'), adv('x9', 'Nuovo')], cartelle: [{ id: 'f9', nome: 'Importata' }] })], 'b.json');
    const input = ctx.wrapper.find('#jsonIn');
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await vi.waitFor(() => expect(ctx.wrapper.find('.sheet h3').exists()).toBe(true));
    expect(ctx.wrapper.find('.sheet h3').text()).toBe('Importa JSON');
    expect(ctx.wrapper.find('.sheet').text()).toContain('1 nuove · 1 già presenti');
    await ctx.wrapper.findAll('.sheet .acts button').find((b) => b.text().startsWith('Importa solo le nuove')).trigger('click'); await settle();
    expect(ctx.wrapper.find('#impSt').text()).toBe('Fatto: 1 elementi importati.');
    expect(ctx.server.db.cards.map((c) => c.id).sort()).toEqual(['a1', 'x9']);
    expect(ctx.server.db.state.cartelle.map((f) => f.nome)).toContain('Importata');
  });

  it('refuses a file that is not JSON', async () => {
    await open();
    const input = ctx.wrapper.find('#jsonIn');
    Object.defineProperty(input.element, 'files', { value: [new File(['non json'], 'x.json')], configurable: true });
    await input.trigger('change');
    await vi.waitFor(() => expect(ctx.wrapper.find('.sheet h3').exists()).toBe(true));
    expect(ctx.wrapper.find('.sheet h3').text()).toBe('Importazione non riuscita');
    expect(ctx.wrapper.find('.sheet p').text()).toBe('Il file non è un JSON valido.');
  });

  it('exports the whole archive as a JSON file', async () => {
    await open();
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { clicked.download = this.download; });
    await button('Esporta JSON').trigger('click');
    expect(clicked.download).toMatch(/^forgia-archivio-\d{4}-\d{2}-\d{2}\.json$/);
    const blob = URL.createObjectURL.mock.calls[0][0];
    const file = JSON.parse(await blob.text());
    expect(file.schede).toHaveLength(4); expect(file.cartelle[0].nome).toBe('Atto I');
    clicked.mockRestore();
  });
});
