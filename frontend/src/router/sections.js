/**
 * Structure of the navigation: four sections, each with one or more views.
 * The paths are the names used in the address bar (#/avversario, #/incontro, ...).
 */

/**
 * @typedef {{path: string, label: string}} NavView
 * @typedef {{id: string, label: string, views: NavView[]}} NavSection
 */

/** @type {NavSection[]} */
export const SECTIONS = [
  { id: 'archivio', label: 'Archivio', views: [{ path: 'archivio', label: 'Archivio' }] },
  {
    id: 'crea', label: 'Crea',
    views: [{ path: 'avversario', label: 'Avversario' }, { path: 'ambiente', label: 'Ambiente' }, { path: 'npc', label: 'NPC' }],
  },
  { id: 'gioca', label: 'Gioca', views: [{ path: 'incontro', label: 'Incontro' }, { path: 'tracker', label: 'Tracker' }] },
  {
    id: 'compendio', label: 'Compendio',
    views: [
      { path: 'personaggi', label: 'Personaggi' }, { path: 'equipaggiamento', label: 'Equipaggiamento' },
      { path: 'domini', label: 'Carte di dominio' }, { path: 'riferimento', label: 'Riferimento' },
    ],
  },
];

/** Card kind edited by each view of the Crea section. */
export const EDITOR_KIND = { avversario: 'adv', ambiente: 'env', npc: 'npc' };

/** Route of the editor of each card kind. */
export const EDITOR_PATH = { adv: 'avversario', env: 'ambiente', npc: 'npc' };

/** The section that contains a view. Unknown paths belong to the first section. */
export const sectionOf = (viewPath) => SECTIONS.find((s) => s.views.some((v) => v.path === viewPath)) || SECTIONS[0];
