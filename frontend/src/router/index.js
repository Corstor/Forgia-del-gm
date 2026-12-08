/**
 * Routes of the app. The address bar uses the hash (#/archivio): the Express server then needs
 * no special rules for page addresses.
 */
import { createRouter, createWebHashHistory } from 'vue-router';
import { SECTIONS, EDITOR_KIND, sectionOf } from './sections.js';
import { useUiStore } from '../stores/ui.js';
import ArchiveView from '../views/ArchiveView.vue';
import EditorView from '../views/EditorView.vue';
import EncounterView from '../views/EncounterView.vue';
import TrackerView from '../views/TrackerView.vue';
import EquipmentView from '../views/EquipmentView.vue';
import ReferenceView from '../views/ReferenceView.vue';
import DomainsView from '../views/DomainsView.vue';
import CharactersView from '../views/CharactersView.vue';

/** The component of each route and the props it receives. */
const VIEWS = {
  archivio: { component: ArchiveView },
  avversario: { component: EditorView, props: { kind: EDITOR_KIND.avversario } },
  ambiente: { component: EditorView, props: { kind: EDITOR_KIND.ambiente } },
  npc: { component: EditorView, props: { kind: EDITOR_KIND.npc } },
  incontro: { component: EncounterView },
  tracker: { component: TrackerView },
  personaggi: { component: CharactersView },
  equipaggiamento: { component: EquipmentView },
  domini: { component: DomainsView },
  riferimento: { component: ReferenceView },
};

const routes = [
  { path: '/', redirect: '/archivio' },
  ...SECTIONS.flatMap((s) => s.views).map((v) => ({
    path: `/${v.path}`,
    name: v.path,
    component: VIEWS[v.path].component,
    props: VIEWS[v.path].props || false,
  })),
  { path: '/:pathMatch(.*)*', redirect: '/archivio' },
];

/**
 * Creates the router. Tests pass a memory history; the app uses the hash of the address.
 * @param {import('vue-router').RouterHistory} [history]
 */
export function createAppRouter(history = createWebHashHistory()) {
  const router = createRouter({ history, routes, scrollBehavior: () => ({ top: 0 }) });

  // Every navigation closes the pop-up window and remembers the view as the last one of its section.
  router.afterEach((to) => {
    const ui = useUiStore();
    ui.closeSheet();
    if (typeof to.name === 'string') {
      const section = sectionOf(to.name);
      if (section.views.length > 1) ui.rememberView(section.id, to.name);
    }
  });

  return router;
}

export default createAppRouter();
