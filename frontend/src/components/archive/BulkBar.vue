<script setup>
/** Bar shown while selecting several cards: move them to a folder or add a label to all of them. */
import { ref } from 'vue';
import { addTag } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useArchiveStore, PAGE_SIZE } from '../../stores/archive.js';
import FolderPickerSheet from '../sheets/FolderPickerSheet.vue';

const ui = useUiStore();
const campaign = useCampaignStore();
const archive = useArchiveStore();

const tagText = ref('');
const status = ref('');

/** Applies a change to the selected cards and reports progress and result. */
async function apply(change, doneText) {
  const done = await archive.applyToSelected(change, (n, total) => { status.value = `${n}/${total}…`; });
  status.value = `${doneText}: ${done} ✓`;
}

function openFolderPicker() {
  ui.openSheet(FolderPickerSheet, {
    mode: 'bulk',
    current: '',
    onPick: (id) => {
      const none = id === '__none' || id === '';
      return apply((card) => { card.cartella = none ? '' : id; },
        none ? 'Tolte dalla cartella' : `Spostate in «${campaign.folderName(id)}»`);
    },
  });
}

async function addLabel() {
  const text = tagText.value.trim();
  if (!text || !archive.selected.size) return;
  await apply((card) => addTag(card, text), `Etichetta «${text}» aggiunta`);
}
</script>

<template>
  <div id="bulk">
    <div v-if="archive.selecting" class="bulkbar">
      <b>{{ archive.selected.size }} selezionat{{ archive.selected.size === 1 ? 'a' : 'e' }}</b>
      <button data-fpopen="bulk" :disabled="!archive.selected.size" @click="openFolderPicker">Sposta in cartella…</button>
      <span class="dmg" style="max-width: 280px">
        <input v-model="tagText" placeholder="Etichetta da aggiungere" aria-label="Etichetta da aggiungere" @keydown.enter.prevent="addLabel">
        <button data-act="bulkTag" @click="addLabel">Aggiungi</button>
      </span>
      <button @click="archive.selectAllResults()">Seleziona tutte<template v-if="archive.results.length > PAGE_SIZE"> ({{ archive.results.length }})</template></button>
      <button class="pri" @click="archive.stopSelecting()">Fine</button>
      <span id="bulkSt" class="st">{{ status }}</span>
    </div>
  </div>
</template>
