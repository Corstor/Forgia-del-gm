/**
 * What the archive view shows: search, kind, folder, labels, advanced filters, sorting, pages and multiple selection.
 * The choices are kept on this device, so the archive looks the same after a reload.
 */
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { ADV_T, ENV_T } from '../domain/constants.js';
import { byName, tagsOf } from '../domain/cards.js';
import { plain } from '../api/client.js';
import { readLocal, writeLocal } from '../lib/localStore.js';
import { useCardsStore } from './cards.js';
import { useCampaignStore } from './campaign.js';

/** Cards per page. */
export const PAGE_SIZE = 24;
/** How many recently used folders are added to the folder bar, besides the pinned ones. */
const RECENT_FOLDERS_SHOWN = 3;

/** Ways to sort the archive, by the value of the "Ordina per" menu. */
const SORTERS = {
  nome: byName,
  tier: (a, b) => (+a.tier || 9) - (+b.tier || 9) || byName(a, b),
  diff: (a, b) => (+a.diff || 99) - (+b.diff || 99) || byName(a, b),
  recenti: (a, b) => (b.upd || 0) - (a.upd || 0),
};

export const useArchiveStore = defineStore('archive', () => {
  const cards = useCardsStore();
  const campaign = useCampaignStore();

  /** Persists a ref in localStorage under `key` whenever it changes. */
  const kept = (key, initial) => {
    const state = ref(readLocal(key, initial));
    watch(state, (value) => writeLocal(key, plain(value)), { deep: true });
    return state;
  };

  /* ---------- filters ---------- */
  /** 'all' or the kind of card to show: adv, env, npc, enc. */
  const kindFilter = ref('all');
  /** Text of the search box. */
  const query = ref('');
  /** 'all', 'none' (cards in no folder) or the id of a folder. */
  const folder = kept('forgia-afold', 'all');
  /** Labels that every shown card must have. */
  const tags = kept('forgia-atags', []);
  /** Advanced filters: Tier, type, Difficulty range and sorting. */
  const advanced = kept('forgia-fl', { tier: '', tipo: '', dmin: '', dmax: '', sort: 'nome' });
  const advancedOpen = kept('forgia-fopen', false);

  /** Types offered by the type filter, which depend on the kind chosen. */
  const availableTypes = computed(() => {
    if (kindFilter.value === 'adv') return Object.keys(ADV_T);
    if (kindFilter.value === 'env') return Object.keys(ENV_T);
    if (kindFilter.value === 'all') return [...Object.keys(ADV_T), ...Object.keys(ENV_T).filter((t) => t !== 'Social')];
    return [];
  });
  /** NPCs have no Tier; NPCs and encounters have no Difficulty. */
  const showTier = computed(() => kindFilter.value !== 'npc');
  const showDifficulty = computed(() => kindFilter.value !== 'npc' && kindFilter.value !== 'enc');

  // A filter that does not apply to the chosen kind is cleared.
  watch([availableTypes, showTier, showDifficulty], () => {
    if (advanced.value.tipo && !availableTypes.value.includes(advanced.value.tipo)) advanced.value.tipo = '';
    if (!showTier.value) advanced.value.tier = '';
    if (!showDifficulty.value) { advanced.value.dmin = ''; advanced.value.dmax = ''; }
  }, { immediate: true });

  // A folder that no longer exists falls back to "all".
  watch([folder, () => campaign.folders], () => {
    const f = folder.value;
    if (f !== 'all' && f !== 'none' && !campaign.folderName(f)) folder.value = 'all';
  }, { immediate: true });

  /** Number of advanced filters that are active (shown on the "Filtri" button). */
  const activeAdvancedCount = computed(() =>
    [advanced.value.tier, advanced.value.tipo, advanced.value.dmin, advanced.value.dmax].filter((v) => v !== '' && v != null).length);

  /* ---------- matching ---------- */
  const inFolder = (card) => folder.value === 'all' || (folder.value === 'none' ? !campaign.folderName(card.cartella) : card.cartella === folder.value);
  const hasAllTags = (card) => tags.value.every((t) => tagsOf(card).some((x) => x.toLowerCase() === t.toLowerCase()));

  /** Cards that match everything except the kind: used for the counts on the kind buttons. */
  const scope = computed(() => {
    const q = query.value.trim().toLowerCase();
    const num = (v) => (v === '' || v == null ? null : +v);
    const dmin = num(advanced.value.dmin);
    const dmax = num(advanced.value.dmax);
    const hasDiff = (c) => c.diff !== undefined && c.diff !== '';
    return cards.items.filter((c) =>
      inFolder(c) && hasAllTags(c)
      && (!q || (JSON.stringify(c) + ' ' + (campaign.folderName(c.cartella) || '')).toLowerCase().includes(q))
      && (!advanced.value.tier || +c.tier === +advanced.value.tier)
      && (!advanced.value.tipo || c.tipo === advanced.value.tipo)
      && (dmin == null || (hasDiff(c) && +c.diff >= dmin))
      && (dmax == null || (hasDiff(c) && +c.diff <= dmax)));
  });

  /** How many cards of each kind match (for the buttons "Avversari (3)"). */
  const kindCounts = computed(() => ({
    all: scope.value.length,
    adv: scope.value.filter((c) => c.kind === 'adv').length,
    env: scope.value.filter((c) => c.kind === 'env').length,
    npc: scope.value.filter((c) => c.kind === 'npc').length,
    enc: scope.value.filter((c) => c.kind === 'enc').length,
  }));

  /** The cards to list, sorted. */
  const results = computed(() =>
    scope.value
      .filter((c) => kindFilter.value === 'all' || c.kind === kindFilter.value)
      .sort(SORTERS[advanced.value.sort] || SORTERS.nome));

  /** True when something narrows the list (shown as "con i filtri attivi"). */
  const filtersActive = computed(() =>
    !!(advanced.value.tier || advanced.value.tipo || advanced.value.dmin !== '' || advanced.value.dmax !== '' || tags.value.length || folder.value !== 'all'));

  /* ---------- pages ---------- */
  const requestedPage = kept('forgia-apage', 1);
  let signature = readLocal('forgia-asig', '');

  // Changing any filter goes back to page 1; a reload with the same filters keeps the page.
  watch(
    () => JSON.stringify([kindFilter.value, folder.value, tags.value, query.value.trim().toLowerCase(), advanced.value.tier, advanced.value.tipo, advanced.value.dmin, advanced.value.dmax, advanced.value.sort]),
    (sig) => {
      if (sig === signature) return;
      signature = sig;
      requestedPage.value = 1;
      writeLocal('forgia-asig', sig);
    },
    { immediate: true },
  );

  const pageCount = computed(() => Math.max(1, Math.ceil(results.value.length / PAGE_SIZE)));
  /** The page being shown, kept between 1 and the last page. */
  const page = computed(() => Math.min(Math.max(1, requestedPage.value), pageCount.value));
  const shown = computed(() => results.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));
  const goToPage = (n) => { requestedPage.value = n; };

  /* ---------- folders and labels in the bar ---------- */
  const recentFolders = kept('forgia-frecent', {});
  /** Remembers that a folder was just used, so it is shown in the bar for a while. */
  function touchFolder(id) {
    if (!id || id === 'all' || id === 'none') return;
    recentFolders.value[id] = Date.now();
  }

  /** Chooses the folder to show. */
  function selectFolder(id) {
    folder.value = id;
    touchFolder(id);
  }

  /** How many cards a folder holds: pass 'all', 'none' or a folder id. */
  const folderCount = (id) =>
    cards.items.filter((c) => id === 'all' || (id === 'none' ? !campaign.folderName(c.cartella) : c.cartella === id)).length;

  /** The folders in the bar: the pinned ones, the most recently used, and the one chosen. */
  const barFolders = computed(() => {
    const pinned = campaign.folders.filter((f) => f.pin);
    const recent = campaign.folders
      .filter((f) => !f.pin && recentFolders.value[f.id])
      .sort((a, b) => recentFolders.value[b.id] - recentFolders.value[a.id])
      .slice(0, RECENT_FOLDERS_SHOWN);
    const shownFolders = [...pinned, ...recent];
    const active = campaign.folders.find((f) => f.id === folder.value);
    if (active && !shownFolders.includes(active)) shownFolders.push(active);
    return shownFolders;
  });

  /** Every label in use with how many cards have it, most used first. */
  const allTags = computed(() => {
    const byKey = {};
    cards.items.forEach((c) => tagsOf(c).forEach((t) => {
      const key = t.toLowerCase();
      byKey[key] = byKey[key] || { text: t, count: 0 };
      byKey[key].count++;
    }));
    return Object.values(byKey).sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
  });

  // A chosen label that no card has any more is dropped (only after the cards have been loaded).
  watch(allTags, (list) => {
    if (!cards.loaded) return;
    const present = new Set(list.map((x) => x.text.toLowerCase()));
    const kept2 = tags.value.filter((t) => present.has(t.toLowerCase()));
    if (kept2.length !== tags.value.length) tags.value = kept2;
  });

  /** Adds or removes a label from the filter. */
  function toggleTag(text) {
    const index = tags.value.findIndex((x) => x.toLowerCase() === text.toLowerCase());
    if (index >= 0) tags.value.splice(index, 1);
    else tags.value.push(text);
  }
  const clearTags = () => { tags.value = []; };

  /** Clears the advanced filters but keeps the sorting. */
  function resetAdvanced() {
    advanced.value = { tier: '', tipo: '', dmin: '', dmax: '', sort: advanced.value.sort };
  }

  /* ---------- sorting of the folder picker ---------- */
  const folderSort = kept('forgia-fpsort', 'nome');

  /* ---------- multiple selection ---------- */
  const selecting = ref(false);
  const selected = ref(new Set());

  function startSelecting() { selecting.value = true; selected.value = new Set(); }
  function stopSelecting() { selecting.value = false; selected.value = new Set(); }
  function toggleSelected(id) {
    const next = new Set(selected.value);
    if (next.has(id)) next.delete(id); else next.add(id);
    selected.value = next;
  }
  /** Selects every card of the results, not only those of the page shown. */
  function selectAllResults() { selected.value = new Set(results.value.map((c) => c.id)); }

  /**
   * Changes every selected card with `change` and saves them one by one.
   * @param {(card: object) => boolean|void} change Edits the copy of a card; returning false skips it.
   * @param {(done: number, total: number) => void} [onProgress]
   * @returns {Promise<number>} How many cards were saved.
   */
  async function applyToSelected(change, onProgress) {
    const ids = [...selected.value];
    let done = 0;
    for (const id of ids) {
      const card = cards.find(id);
      if (!card) continue;
      const copy = plain(card);
      if (change(copy) === false) continue;
      try { await cards.save(copy); done++; } catch { /* a card that cannot be saved is skipped */ }
      onProgress?.(done, ids.length);
    }
    return done;
  }

  return {
    kindFilter, query, folder, tags, advanced, advancedOpen, availableTypes, showTier, showDifficulty, activeAdvancedCount,
    scope, kindCounts, results, filtersActive,
    pageCount, page, shown, goToPage,
    touchFolder, selectFolder, folderCount, barFolders, recentFolders, allTags, toggleTag, clearTags, resetAdvanced, folderSort,
    selecting, selected, startSelecting, stopSelecting, toggleSelected, selectAllResults, applyToSelected,
  };
});
