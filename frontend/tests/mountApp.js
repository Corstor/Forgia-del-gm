/**
 * Mounts the whole app (router, stores, fake server) at a route, for component tests.
 */
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import App from '../src/App.vue';
import { createAppRouter } from '../src/router/index.js';
import { loadAll } from '../src/stores/bootstrap.js';
import { installFakeServer } from './fakeServer.js';

/**
 * @param {string} path Route to open, e.g. '/archivio'.
 * @param {object} [seed] Data of the fake server (see installFakeServer).
 * @returns {Promise<{wrapper: any, router: any, pinia: any, server: any}>}
 */
export async function mountApp(path = '/archivio', seed = {}) {
  localStorage.clear();
  const server = installFakeServer(seed);
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  router.push(path);
  await router.isReady();
  const wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await loadAll();
  await flushPromises();
  return { wrapper, router, pinia, server };
}

/** Waits for pending promises and a render. */
export const settle = () => flushPromises();
