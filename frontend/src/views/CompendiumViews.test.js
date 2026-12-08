/**
 * The four views of the Compendio section: Personaggi, Equipaggiamento, Carte di dominio and Riferimento.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mountApp, settle } from '../../tests/mountApp.js';

let ctx;
afterEach(() => { ctx?.wrapper.unmount(); ctx?.server.restore(); document.body.innerHTML = ''; vi.restoreAllMocks(); });

const open = async (path, seed = {}) => { ctx = await mountApp(path, seed); return ctx; };
const text = (sel) => ctx.wrapper.find(sel).text();
const btn = (label, root = ctx.wrapper) => root.findAll('button').find((b) => b.text() === label);
const sheet = () => ctx.wrapper.find('.sheet');
/** Sets the field of the open window with the given `data-ef` / `data-k` name. */
const fill = async (name, value) => sheet().find(`[data-ef=${name}], [data-k=${name}]`).setValue(value);

describe('Equipaggiamento', () => {
  it('starts empty, then creates a group (needs a title)', async () => {
    await open('/equipaggiamento');
    expect(text('.empty')).toMatch(/Nessun gruppo ancora/);
    await ctx.wrapper.find('[data-eqact=gnew]').trigger('click');
    await sheet().find('[data-gsave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe('Dai un titolo al gruppo');
    await fill('nome', 'Mercato di Valdora'); await fill('desc', 'Bancarelle del porto');
    await sheet().find('[data-gsave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.equip).toHaveLength(1);
    expect(ctx.server.db.collections.equip[0]).toMatchObject({ nome: 'Mercato di Valdora', desc: 'Bancarelle del porto', items: [] });
    expect(text('#eqList .grp summary')).toContain('Mercato di Valdora');
    expect(text('#eqList .grp summary .s')).toBe('Bancarelle del porto');
    expect(sheet().classes()).not.toContain('on');
  });

  it('adds, shows, edits and deletes an item; the line summarises its details', async () => {
    await open('/equipaggiamento', { equip: [{ id: 'g1', nome: 'Bazar', desc: '', items: [] }] });
    expect(ctx.wrapper.findAll('#eqList .ecat').map((c) => c.find('summary').text().split(' ')[0])).toEqual(['Armi', 'Armature', 'Provviste', 'Tesori', 'Oggetti']);
    await ctx.wrapper.find('[data-eqact=inew]').trigger('click');
    expect(text('.sheet h3')).toBe('Nuovo: arma');
    await fill('nome', 'Spada lunga'); await fill('tier', '2'); await fill('danno', '1d10+3'); await fill('dt', 'fis'); await fill('prezzo', '2 sacchi');
    await sheet().find('[data-eqact=isave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.equip[0].items[0]).toMatchObject({ cat: 'arma', nome: 'Spada lunga', tier: '2', danno: '1d10+3', prezzo: '2 sacchi', slot: '' });
    expect(text('#eqList .eqi b')).toBe('Spada lunga');
    expect(text('#eqList .eqi .s')).toBe('T2 · 1d10+3 fis · 2 sacchi');
    await ctx.wrapper.find('[data-eqact=iedit]').trigger('click');
    await fill('nome', 'Spada corta'); await sheet().find('[data-eqact=isave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.equip[0].items).toHaveLength(1);
    expect(text('#eqList .eqi b')).toBe('Spada corta');
    await ctx.wrapper.find('[data-eqact=idel]').trigger('click');
    expect(text('.sheet h3')).toBe("Eliminare l'oggetto?");
    await sheet().find('.dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.collections.equip[0].items).toEqual([]);
  });

  it('an item needs a name; search filters items and groups; deleting a group asks first', async () => {
    const items = [{ id: 'i1', cat: 'arma', nome: 'Spada' }, { id: 'i2', cat: 'tesoro', nome: 'Gemma blu' }];
    await open('/equipaggiamento', { equip: [{ id: 'g1', nome: 'Bazar', items }, { id: 'g2', nome: 'Cripta', items: [] }] });
    await ctx.wrapper.find('[data-eqact=inew]').trigger('click');
    await sheet().find('[data-eqact=isave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe("Dai un nome all'oggetto");
    await btn('Annulla', sheet()).trigger('click');
    await ctx.wrapper.find('#eqQ').setValue('gemma');
    expect(ctx.wrapper.findAll('#eqList .grp')).toHaveLength(1);
    expect(ctx.wrapper.findAll('#eqList .eqi')).toHaveLength(1);
    await ctx.wrapper.find('#eqQ').setValue('zzz');
    expect(text('.empty')).toBe('Nessun oggetto corrisponde alla ricerca.');
    await ctx.wrapper.find('#eqQ').setValue('');
    await ctx.wrapper.find('[data-eqact=gdel]').trigger('click');
    expect(text('.sheet p')).toContain('«Bazar» e i suoi 2 oggetti');
    await sheet().find('.dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.collections.equip.map((g) => g.id)).toEqual(['g2']);
  });

  it('migrates the old category "consumabile" to "provvista" when loading', async () => {
    await open('/equipaggiamento', { equip: [{ id: 'g1', nome: 'Bazar', items: [{ id: 'i1', cat: 'consumabile', nome: 'Pozione' }] }] });
    const provviste = ctx.wrapper.findAll('#eqList .ecat').find((c) => c.find('summary').text().startsWith('Provviste'));
    expect(provviste.text()).toContain('Pozione');
  });

  it('remembers which groups are open', async () => {
    await open('/equipaggiamento', { equip: [{ id: 'g1', nome: 'Bazar', items: [] }] });
    const group = ctx.wrapper.find('#eqList .grp');
    group.element.open = false; await group.trigger('toggle');
    expect(JSON.parse(localStorage.getItem('forgia-eqopen')).g1).toBe(false);
  });
});

describe('Carte di dominio', () => {
  const group = () => ({ id: 'd1', nome: 'Carte di Alarian', desc: '', cards: [] });

  it('creates a group, then a card in a domain, shown in its domain section', async () => {
    await open('/domini');
    expect(text('.empty')).toMatch(/Nessun gruppo ancora/);
    await ctx.wrapper.find('[data-dmact=gnew]').trigger('click');
    await fill('nome', 'Carte di Alarian'); await sheet().find('[data-gsave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.domini[0]).toMatchObject({ nome: 'Carte di Alarian', cards: [] });
    await ctx.wrapper.find('.grpacts .pri').trigger('click');
    expect(text('.sheet h3')).toBe('Nuova carta di dominio');
    await sheet().find('[data-dmact=csave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe('Dai un nome alla carta');
    await fill('nome', 'Fulmine'); await sheet().find('[data-dmact=csave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe('Scegli un dominio o scrivine uno personalizzato');
    await fill('dom', 'Arcana'); await fill('liv', '3'); await fill('tipo', 'Spell (Incantesimo)'); await fill('rc', '1'); await fill('eff', 'Danno magico.\nSecondo rigo');
    await sheet().find('[data-dmact=csave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.domini[0].cards[0]).toMatchObject({ nome: 'Fulmine', dom: 'Arcana', domc: '', liv: '3', rc: '1' });
    const card = ctx.wrapper.find('#dmList .dcard');
    expect(card.find('.dname').text()).toBe('Fulmine');
    expect(card.find('.dlv').text()).toBe('3');
    expect(card.find('.drc').text()).toBe('⚡ 1');
    expect(card.find('.dtype').text()).toBe('Spell (Incantesimo)');
    expect(card.attributes('style')).toContain('--dc: #7b4fa8');
    expect(ctx.wrapper.find('#dmList .ecat summary').text()).toContain('Arcana');
  });

  it('a custom domain wins over the list, is shown in its own section and can be edited back', async () => {
    await open('/domini', { domini: [{ ...group(), cards: [{ id: 'c1', nome: 'Tuono', dom: 'Arcana', domc: 'Tempesta', liv: '1', tipo: '', rc: '', eff: '', desc: '' }, { id: 'c2', nome: 'Lama', dom: 'Blade', liv: '2' }] }] });
    expect(ctx.wrapper.findAll('#dmList .ecat summary').map((s) => s.text().replace(/\s+/g, ' ').replace('+ Carta', '').trim())).toEqual(['Blade 1', 'Tempesta 1']);
    expect(ctx.wrapper.findAll('#dmList .dcard').at(-1).attributes('style')).toContain('#8a6d3b');
    await ctx.wrapper.findAll('[data-dmact=cedit]')[1].trigger('click');
    expect(sheet().find('[data-ef=dom]').element.value).toBe('Arcana');
    expect(sheet().find('[data-ef=domc]').element.value).toBe('Tempesta');
  });

  it('search matches the domain name; delete a card and a group (asks first)', async () => {
    await open('/domini', { domini: [{ ...group(), cards: [{ id: 'c1', nome: 'Tuono', dom: 'Arcana', liv: '1' }, { id: 'c2', nome: 'Lama', dom: 'Blade', liv: '2' }] }] });
    await ctx.wrapper.find('#dmQ').setValue('blade');
    expect(ctx.wrapper.findAll('#dmList .dcard')).toHaveLength(1);
    await ctx.wrapper.find('#dmQ').setValue('');
    await ctx.wrapper.find('[data-dmact=cdel]').trigger('click');
    expect(text('.sheet h3')).toBe('Eliminare la carta?');
    await sheet().find('.dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.collections.domini[0].cards).toHaveLength(1);
    await ctx.wrapper.find('[data-dmact=gdel]').trigger('click');
    expect(text('.sheet p')).toContain('e le sue 1 carte');
    await sheet().find('.dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.collections.domini).toEqual([]);
  });
});

describe('Personaggi', () => {
  it('creates a group and a character in it, with the defaults of a new character', async () => {
    await open('/personaggi');
    expect(text('.empty')).toMatch(/Nessun personaggio ancora/);
    await ctx.wrapper.find('[data-pgg=gnew]').trigger('click');
    await sheet().find('[data-pgg=gsave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe('Dai un titolo al gruppo');
    await fill('nome', 'Gruppo del martedì'); await sheet().find('[data-pgg=gsave]').trigger('click'); await settle();
    expect(ctx.server.db.state.gruppiPg).toEqual([expect.objectContaining({ nome: 'Gruppo del martedì', desc: '' })]);
    await ctx.wrapper.find('.grpacts .pri').trigger('click');
    expect(text('.sheet h3')).toBe('Nuovo personaggio');
    expect(sheet().find('[data-k=gruppo]').element.value).toBe(ctx.server.db.state.gruppiPg[0].id);
    expect(sheet().findAll('input[type=number]').map((i) => i.element.value).filter(Boolean)).toEqual(['6', '6', '1']);
    await sheet().find('[data-pgsave]').trigger('click');
    expect(text('.sheet #eqSt')).toBe('Dai un nome al personaggio');
    await fill('nome', 'Kaela'); await fill('classe', 'Warlock'); await fill('liv', '5'); await fill('asc', 'Elfa'); await fill('agi', '2');
    await sheet().find('[data-pgsave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.personaggi[0]).toMatchObject({ nome: 'Kaela', classe: 'Warlock', liv: '5', agi: '2', gruppo: ctx.server.db.state.gruppiPg[0].id, stress: '6' });
    const tile = ctx.wrapper.find('#pgList .tile');
    expect(tile.find('b').text()).toBe('Kaela');
    expect(tile.findAll('.s').map((s) => s.text())).toEqual(['Warlock · Livello 5 (Tier 3)', 'Elfa']);
  });

  it('opens a character as a card with traits and stats, and edits it from there', async () => {
    const pg = { id: 'p1', nome: 'Kaela', classe: 'Bard', classec: '', liv: '1', giocatore: 'Anna', agi: '2', str: '-1', eva: '10', mag: '6', gra: '12', esp: 'Navigatore +2\nCuore +2', gruppo: 'g1' };
    await open('/personaggi', { personaggi: [pg], state: { riferimento: null, paura: 0, gruppiPg: [{ id: 'g1', nome: 'Martedì', desc: '' }] } });
    await ctx.wrapper.find('[data-pgopen]').trigger('click');
    expect(sheet().find('#sheetIn').classes()).toContain('wide');
    expect(text('.sheet .card h3')).toBe('Kaela');
    expect(text('.sheet .card header p')).toBe('Bard · Livello 1 · Tier 1 · giocato da Anna');
    expect(sheet().findAll('.st7 div').map((d) => d.text())).toEqual(['10Evasione', '—Armatura', '6/12Soglie', '—PF', '—Stress', '—Speranza', '—Competenza']);
    expect(sheet().findAll('.st6 b').map((b) => b.text())).toEqual(['+2', '-1', '—', '—', '—', '—']);
    expect(text('.sheet .card')).toContain('Esperienze');
    expect(text('.sheet .acts .fold')).toBe('Martedì');
    await sheet().find('[data-pgedit]').trigger('click');
    expect(sheet().find('[data-k=nome]').element.value).toBe('Kaela');
    await fill('nome', 'Kaela Ventonero'); await sheet().find('[data-pgsave]').trigger('click'); await settle();
    expect(ctx.server.db.collections.personaggi[0].nome).toBe('Kaela Ventonero');
    expect(ctx.server.db.collections.personaggi[0].giocatore).toBe('Anna'); // untouched fields are kept
  });

  it('shows characters without a group under "Senza gruppo" and search looks at the group name too', async () => {
    await open('/personaggi', { personaggi: [{ id: 'p1', nome: 'Kaela', gruppo: 'g1' }, { id: 'p2', nome: 'Orfano', gruppo: 'gone' }], state: { riferimento: null, paura: 0, gruppiPg: [{ id: 'g1', nome: 'Martedì', desc: '' }] } });
    expect(ctx.wrapper.findAll('#pgList .grp summary b').map((b) => b.text())).toEqual(['Martedì', 'Senza gruppo']);
    await ctx.wrapper.find('#pgQ').setValue('martedì');
    expect(ctx.wrapper.findAll('#pgList .tile b').map((b) => b.text())).toEqual(['Kaela']);
  });

  it('deleting a character asks first; deleting a group deletes its characters too', async () => {
    await open('/personaggi', { personaggi: [{ id: 'p1', nome: 'Kaela', gruppo: 'g1' }, { id: 'p2', nome: 'Orfano', gruppo: '' }], state: { riferimento: null, paura: 0, gruppiPg: [{ id: 'g1', nome: 'Martedì', desc: '' }] } });
    await ctx.wrapper.findAll('[data-pgdel]')[1].trigger('click');
    expect(text('.sheet h3')).toBe('Eliminare il personaggio?');
    await btn('Annulla', sheet()).trigger('click');
    await ctx.wrapper.find('[data-pgg=gdel]').trigger('click');
    expect(text('.sheet p')).toContain('«Martedì» e il suo personaggio verranno eliminati');
    await sheet().find('.dangerbtn').trigger('click'); await settle();
    expect(ctx.server.db.collections.personaggi.map((p) => p.id)).toEqual(['p2']);
    expect(ctx.server.db.state.gruppiPg).toEqual([]);
  });
});

describe('Riferimento', () => {
  it('shows the rules cards and the average prices from the shared data', async () => {
    await open('/riferimento');
    expect(ctx.wrapper.findAll('#refnav a').map((a) => a.text())).toHaveLength(11);
    expect(ctx.wrapper.findAll('.ref-c')).toHaveLength(11);
    expect(ctx.wrapper.findAll('#r-eco .ptab tbody tr')).toHaveLength(12);
  });

  it('index links scroll to the card and do not change the route', async () => {
    await open('/riferimento');
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    await ctx.wrapper.find('#refnav a[href="#r-danno"]').trigger('click');
    expect(scroll).toHaveBeenCalled();
    expect(ctx.router.currentRoute.value.name).toBe('riferimento');
  });

  it('copies the average prices into the price list (once), and edits the list', async () => {
    await open('/riferimento');
    const copy = ctx.wrapper.find('[data-act=costi2listino]');
    await copy.trigger('click');
    expect(copy.text()).toBe('Aggiunte 12 voci ✓');
    expect(ctx.wrapper.findAll('#listino .lrow2')).toHaveLength(12);
    await copy.trigger('click');
    expect(copy.text()).toBe('Già tutte nel listino');
    await ctx.wrapper.find('[data-act=lAdd]').trigger('click');
    const rows = ctx.wrapper.findAll('#listino .lrow2');
    await rows.at(-1).findAll('input')[0].setValue('Corda'); await rows.at(-1).findAll('input')[1].setValue('1 manciata');
    await ctx.wrapper.find('#listino .lrow2 .x').trigger('click');
    expect(ctx.wrapper.findAll('#listino .lrow2')).toHaveLength(12);
    await vi.waitFor(() => expect(ctx.server.db.state.riferimento?.listino.at(-1)).toEqual({ v: 'Corda', p: '1 manciata' }), { timeout: 2500 });
    expect(text('#refSt')).toBe('Salvato');
  });

  it('notes are saved on the server and come back after a reload', async () => {
    await open('/riferimento');
    await ctx.wrapper.find('#refNote').setValue('Usiamo il danno massiccio');
    expect(text('#refSt')).toBe('Salvataggio…');
    await vi.waitFor(() => expect(ctx.server.db.state.riferimento?.note).toBe('Usiamo il danno massiccio'), { timeout: 2500 });
    const saved = ctx.server.db.state;
    ctx.wrapper.unmount(); ctx.server.restore();
    ctx = await mountApp('/riferimento', { state: saved });
    expect(ctx.wrapper.find('#refNote').element.value).toBe('Usiamo il danno massiccio');
  });
});
