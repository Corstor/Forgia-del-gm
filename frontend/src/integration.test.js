/**
 * The Vue app against the real Express server (not the in-memory copy): what the interface does ends up in the
 * JSON files, with the real validation of the backend in between.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import App from './App.vue';
import { createAppRouter } from './router/index.js';
import { loadAll } from './stores/bootstrap.js';

// The backend reads FORGIA_DATA_DIR when it is first loaded, so it is set before the require below.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forgia-it-'));
process.env.FORGIA_DATA_DIR = dataDir;
const require = createRequire(import.meta.url);
const { createApp } = require('../../src/app.js');
const { ensureDataDir } = require('../../src/storage/jsonFile.js');
const cardRepository = require('../../src/repositories/cardRepository.js');
const collectionRepository = require('../../src/repositories/collectionRepository.js');

const realFetch = globalThis.fetch;
let server;
let wrapper;

const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));

beforeAll(async () => {
  await ensureDataDir();
  await cardRepository.ensureFiles();
  await collectionRepository.ensureFiles();
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  globalThis.fetch = (url, options) => realFetch(base + url, options);
});
afterAll(async () => {
  globalThis.fetch = realFetch;
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});
beforeEach(() => { localStorage.clear(); });

async function start(route) {
  wrapper?.unmount();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  router.push(route);
  await router.isReady();
  wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await loadAll();
  await flushPromises();
  return { router };
}
const sheet = () => wrapper.find('.sheet');
const field = (label) => wrapper.findAll('#form label.f').find((l) => l.find('span').text() === label).find('input, select, textarea');
const settle = () => new Promise((r) => setTimeout(r, 60)).then(flushPromises);

describe('the interface and the real server', () => {
  it('saves an adversary from the editor in avversari.json', async () => {
    await start('/avversario');
    expect(wrapper.find('#sync').text()).toBe('Salvato sul server locale');
    await field('Nome').setValue('Predone');
    await field('Tier').setValue('2');
    await wrapper.find('[data-act=save]').trigger('click'); await settle();
    expect(wrapper.find('#dirty').text()).toBe("Salvata nell'archivio");
    expect(read('avversari.json')).toEqual([expect.objectContaining({ kind: 'adv', nome: 'Predone', tier: 2 })]);
    expect(read('ambienti.json')).toEqual([]);
  });

  it('saves an NPC and an environment in their own files', async () => {
    await start('/npc');
    await field('Nome').setValue('Mira');
    await wrapper.find('[data-act=save]').trigger('click'); await settle();
    await start('/ambiente');
    await field('Nome').setValue('Guado');
    await wrapper.find('[data-act=save]').trigger('click'); await settle();
    expect(read('npc.json').map((c) => c.nome)).toEqual(['Mira']);
    expect(read('ambienti.json').map((c) => c.nome)).toEqual(['Guado']);
  });

  it('saves an encounter in incontri.json', async () => {
    await start('/incontro');
    await wrapper.find('select[data-eadd=arch]').setValue(read('avversari.json')[0].id);
    await wrapper.find('input[data-encname]').setValue('Imboscata');
    await wrapper.find('[data-act=encSave]').trigger('click'); await settle();
    expect(read('incontri.json')[0]).toMatchObject({ kind: 'enc', nome: 'Imboscata', pg: 4 });
  });

  it('saves groups of equipment, domain cards and characters in their collections', async () => {
    await start('/equipaggiamento');
    await wrapper.find('[data-eqact=gnew]').trigger('click');
    await sheet().find('[data-ef=nome]').setValue('Bazar');
    await sheet().find('[data-gsave]').trigger('click'); await settle();
    await start('/domini');
    await wrapper.find('[data-dmact=gnew]').trigger('click');
    await sheet().find('[data-ef=nome]').setValue('Carte di Alarian');
    await sheet().find('[data-gsave]').trigger('click'); await settle();
    await start('/personaggi');
    await wrapper.find('[data-pgg=gnew]').trigger('click');
    await sheet().find('[data-ef=nome]').setValue('Martedì');
    await sheet().find('[data-pgg=gsave]').trigger('click'); await settle();
    await wrapper.find('.grpacts .pri').trigger('click');
    await sheet().find('[data-k=nome]').setValue('Kaela');
    await sheet().find('[data-pgsave]').trigger('click'); await settle();
    expect(read('equipaggiamento.json')).toEqual([expect.objectContaining({ nome: 'Bazar', items: [] })]);
    expect(read('carte-di-dominio.json')).toEqual([expect.objectContaining({ nome: 'Carte di Alarian', cards: [] })]);
    expect(read('personaggi.json')).toEqual([expect.objectContaining({ nome: 'Kaela', stress: '6' })]);
    expect(read('stato.json').gruppiPg).toEqual([expect.objectContaining({ nome: 'Martedì' })]);
  });

  it('saves folders, the Fear counter and the Reference notes in stato.json', async () => {
    await start('/archivio');
    await wrapper.find('[data-fpopen=filter]').trigger('click');
    await wrapper.find('#fpQ').setValue('Miniera');
    await wrapper.find('#fpList [data-fpnew]').trigger('click'); await settle();
    await start('/tracker');
    await wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    await wrapper.find('#fearbox button[aria-label="Guadagna una Paura"]').trigger('click');
    await start('/riferimento');
    await wrapper.find('#refNote').setValue('Danno massiccio attivo');
    await vi.waitFor(() => {
      const state = read('stato.json');
      expect(state.paura).toBe(2);
      expect(state.riferimento?.note).toBe('Danno massiccio attivo');
    }, { timeout: 3000 });
    expect(read('stato.json').cartelle).toEqual([expect.objectContaining({ nome: 'Miniera' })]);
    expect(read('stato.json').gruppiPg).toHaveLength(1); // the earlier fields are kept by the partial updates
  });

  it('everything comes back after a reload, with an empty localStorage', async () => {
    await start('/archivio');
    expect(wrapper.findAll('.tile b').map((b) => b.text()).sort()).toEqual(['Guado', 'Imboscata', 'Mira', 'Predone']);
    expect(wrapper.find('#fbar').text()).toContain('Tutte le cartelle… 1');
    await start('/tracker');
    expect(wrapper.find('#fearbox .big').text()).toBe('2');
    await start('/personaggi');
    expect(wrapper.find('#pgList').text()).toContain('Kaela');
    await start('/riferimento');
    expect(wrapper.find('#refNote').element.value).toBe('Danno massiccio attivo');
  });

  it('deleting a card removes it from its file', async () => {
    await start('/archivio');
    wrapper.findAll('.tile').find((t) => t.text().includes('Predone')).find('.tdel').element.click(); await settle();
    await wrapper.find('.sheet .dangerbtn').trigger('click'); await settle();
    expect(read('avversari.json')).toEqual([]);
  });

  it('a card the server refuses shows an error instead of failing silently', async () => {
    await start('/avversario');
    await field('Nome').setValue('X');
    const original = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await wrapper.find('[data-act=save]').trigger('click'); await settle();
    globalThis.fetch = original;
    expect(wrapper.find('#dirty').text()).toBe('Salvataggio non riuscito, riprova');
  });
});
