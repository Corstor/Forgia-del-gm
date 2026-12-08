<script setup>
/**
 * Choose a folder (or create one on the fly). Used to filter the archive, to put a card or encounter in a folder,
 * and to move the selected cards.
 */
import { computed, onMounted, ref } from 'vue';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useArchiveStore } from '../../stores/archive.js';
import FolderManageSheet from './FolderManageSheet.vue';

const props = defineProps({
  /** What the choice is for: 'filter' (archive filter), 'editor', 'enc' (the card or encounter being edited) or 'bulk' (the selected cards). */
  mode: { type: String, required: true },
  /** Id of the folder that is chosen now, to highlight it. */
  current: { type: String, default: '' },
  /**
   * Called with the id of the folder chosen after the window has closed.
   * Special values: '' = no folder, 'all' and 'none' in filter mode, '__none' = remove from folder in bulk mode.
   */
  onPick: { type: Function, required: true },
});

const ui = useUiStore();
const campaign = useCampaignStore();
const archive = useArchiveStore();

const query = ref('');
const search = ref(null);
onMounted(() => setTimeout(() => search.value?.focus(), 30));

const title = computed(() => ({ filter: 'Cartelle', bulk: 'Sposta le schede selezionate in…' })[props.mode] || 'Scegli la cartella');
const q = computed(() => query.value.trim().toLowerCase());

/** Folders matching the search, pinned first (or most recently used first, as chosen). */
const folders = computed(() => {
  const recent = archive.recentFolders;
  const byName = (a, b) => a.nome.localeCompare(b.nome);
  const list = campaign.folders.filter((f) => !q.value || f.nome.toLowerCase().includes(q.value));
  return list.slice().sort(archive.folderSort === 'recenti'
    ? (a, b) => (recent[b.id] || 0) - (recent[a.id] || 0) || byName(a, b)
    : (a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || byName(a, b));
});
const exactMatch = computed(() => campaign.folders.some((f) => f.nome.toLowerCase() === q.value));
const canCreate = computed(() => q.value && !exactMatch.value);

/** Number of cards in a folder, or 'all' / 'none'. */
const count = (id) => archive.folderCount(id);

async function pick(id) {
  archive.touchFolder(id);
  ui.closeSheet();
  await props.onPick(id);
}

async function createAndPick() {
  const name = query.value.trim();
  if (!name) return;
  const folder = await campaign.createFolder(name);
  await pick(folder.id);
}

/** Enter chooses the first folder shown, or creates the one being typed. */
function onEnter() {
  if (folders.value.length) pick(folders.value[0].id);
  else if (canCreate.value) createAndPick();
}

const setSort = (sort) => { archive.folderSort = sort; };
</script>

<template>
  <div class="bal">
    <h3>{{ title }}</h3>
    <input ref="search" v-model="query" id="fpQ" type="search" placeholder="Cerca o scrivi una nuova cartella" autocomplete="off" style="margin-bottom: 10px" @keydown.enter.prevent="onEnter">
    <div class="acts" style="margin-bottom: 8px">
      <span class="st">Ordina:</span>
      <button class="fsort" :aria-pressed="archive.folderSort === 'nome'" @click="setSort('nome')">Fissate e nome</button>
      <button class="fsort" :aria-pressed="archive.folderSort === 'recenti'" @click="setSort('recenti')">Usate di recente</button>
    </div>
    <div id="fpList" class="fplist">
      <template v-if="!q">
        <button v-if="mode !== 'bulk'" class="fprow" @click="pick(mode === 'filter' ? 'all' : '')">
          <b>{{ mode === 'filter' ? 'Tutte le schede' : 'Senza cartella' }}</b><span class="fc">{{ mode === 'filter' ? count('all') : '' }}</span>
        </button>
        <button v-if="mode === 'filter'" class="fprow" @click="pick('none')"><b>Senza cartella</b><span class="fc">{{ count('none') }}</span></button>
        <button v-if="mode === 'bulk'" class="fprow" @click="pick('__none')"><b>Togli dalla cartella</b></button>
      </template>
      <div v-for="f in folders" :key="f.id" class="fprow2" :class="{ on: current === f.id }">
        <button class="fprow" @click="pick(f.id)"><b>{{ f.nome }}</b><span class="fc">{{ count(f.id) }} schede</span></button>
        <button
          class="fpin" :class="{ on: f.pin }" :aria-label="f.pin ? 'Togli dalle fissate' : 'Fissa nella barra'"
          :title="f.pin ? 'Fissata nella barra' : 'Fissa nella barra'" @click="campaign.togglePinnedFolder(f.id)"
        >{{ f.pin ? '★' : '☆' }}</button>
      </div>
      <button v-if="canCreate" class="fprow fnew" data-fpnew="1" @click="createAndPick">+ Crea la cartella «{{ query.trim() }}»</button>
      <p v-if="!folders.length && !q" class="st">Nessuna cartella ancora: scrivi un nome qui sopra per crearla.</p>
    </div>
    <p class="ref">☆ fissa una cartella nella barra dell'archivio.</p>
    <div class="acts">
      <button @click="ui.closeSheet()">Chiudi</button>
      <button v-if="mode === 'filter'" @click="ui.openSheet(FolderManageSheet)">Rinomina o elimina</button>
    </div>
  </div>
</template>
