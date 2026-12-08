/**
 * Entry point: creates the Vue app, installs the store (Pinia) and the router, then loads the data.
 */
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router/index.js';
import { loadAll } from './stores/bootstrap.js';
import './styles/style.css';
import './lib/stackTables.js';

// Addresses of the previous version looked like "#archivio": turn them into "#/archivio".
if (location.hash && !location.hash.startsWith('#/')) location.hash = `#/${location.hash.slice(1)}`;

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
loadAll();
