/**
 * The shell: header, navigation, version window and loading of the data.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import App from './App.vue';
import { createAppRouter } from './router/index.js';
import { loadAll } from './stores/bootstrap.js';
import { useCardsStore } from './stores/cards.js';
import { useCampaignStore } from './stores/campaign.js';
import { installFakeServer } from '../tests/fakeServer.js';

let server;
beforeEach(() => localStorage.clear());
afterEach(() => server?.restore());

async function start(path = '/archivio', seed = {}) {
  server = installFakeServer(seed);
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  router.push(path);
  await router.isReady();
  const wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await loadAll();
  await flushPromises();
  return { wrapper, router, pinia };
}

describe('App shell', () => {
  it('shows the title, the version and the four sections', async () => {
    const { wrapper } = await start();
    expect(wrapper.find('h1').text()).toBe('Forgia del GM');
    expect(wrapper.find('#ver').text()).toMatch(/^v1\.29\.0 · 03\/12\/2026$/);
    expect(wrapper.findAll('#nav a').map((a) => a.text())).toEqual(['Archivio', 'Crea', 'Gioca', 'Compendio']);
    expect(wrapper.find('#nav a[aria-current]').text()).toBe('Archivio');
    expect(wrapper.find('#subnav').text()).toBe('');
    wrapper.unmount();
  });

  it('shows the views of the current section in the second row', async () => {
    const { wrapper } = await start('/tracker');
    expect(wrapper.find('#nav a[aria-current]').text()).toBe('Gioca');
    expect(wrapper.findAll('#subnav a').map((a) => a.text())).toEqual(['Incontro', 'Tracker']);
    expect(wrapper.find('#subnav a[aria-current]').text()).toBe('Tracker');
    wrapper.unmount();
  });

  it('remembers the last view of a section and the section link goes back to it', async () => {
    const { wrapper, router } = await start('/ambiente');
    await router.push('/archivio'); await flushPromises();
    const hrefs = wrapper.findAll('#nav a').map((a) => a.attributes('href'));
    expect(hrefs).toEqual(['#/archivio', '#/ambiente', '#/incontro', '#/personaggi']);
    wrapper.unmount();
  });

  it('unknown addresses go to the archive', async () => {
    const { router, wrapper } = await start('/boh');
    expect(router.currentRoute.value.name).toBe('archivio');
    wrapper.unmount();
  });

  it('opens the changelog from the version button and closes it with the button or the dark background', async () => {
    const { wrapper } = await start();
    await wrapper.find('#ver').trigger('click');
    expect(wrapper.find('.sheet').classes()).toContain('on');
    expect(wrapper.find('.sheet h3').text()).toBe('Versione 1.29.0');
    expect(wrapper.findAll('.sheet .chg li')).toHaveLength(10);
    await wrapper.find('.sheet .acts button').trigger('click');
    expect(wrapper.find('.sheet').classes()).not.toContain('on');
    await wrapper.find('#ver').trigger('click');
    await wrapper.find('.sheet').trigger('click');
    expect(wrapper.find('.sheet').classes()).not.toContain('on');
    wrapper.unmount();
  });

  it('closes the pop-up with Escape and when the view changes', async () => {
    const { wrapper, router } = await start();
    await wrapper.find('#ver').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(wrapper.find('.sheet').classes()).not.toContain('on');
    await wrapper.find('#ver').trigger('click');
    await router.push('/tracker'); await flushPromises();
    expect(wrapper.find('.sheet').classes()).not.toContain('on');
    wrapper.unmount();
  });
});

describe('loading the data', () => {
  it('fills the stores from the server and says so in the header', async () => {
    const { wrapper, pinia } = await start('/archivio', {
      cards: [{ id: 'a1', kind: 'adv', nome: 'Goblin' }],
      state: { riferimento: { listino: [{ v: 'Pasto', p: '1' }], note: 'ciao' }, paura: 4, cartelle: [{ id: 'f1', nome: 'Miniera', pin: 1, x: 1 }], gruppiPg: [{ id: 'g1', nome: 'Party', desc: null }] },
    });
    expect(wrapper.find('#sync').text()).toBe('Salvato sul server locale');
    expect(useCardsStore(pinia).items).toHaveLength(1);
    const campaign = useCampaignStore(pinia);
    expect(campaign.fear).toBe(4);
    expect(campaign.reference).toEqual({ listino: [{ v: 'Pasto', p: '1' }], note: 'ciao' });
    expect(campaign.folders).toEqual([{ id: 'f1', nome: 'Miniera', pin: true }]);
    expect(campaign.characterGroups).toEqual([{ id: 'g1', nome: 'Party', desc: '' }]);
    wrapper.unmount();
  });

  it('warns when the server cannot be reached', async () => {
    server = installFakeServer();
    globalThis.fetch.mockRejectedValue(new Error('offline'));
    const pinia = createPinia(); setActivePinia(pinia);
    const router = createAppRouter(createMemoryHistory()); router.push('/archivio'); await router.isReady();
    const wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
    await loadAll(); await flushPromises();
    expect(wrapper.find('#sync').text()).toBe('Server non raggiungibile: le modifiche non verranno salvate');
    wrapper.unmount();
  });
});
