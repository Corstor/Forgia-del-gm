<script setup>
/** Folders in the archive: "Tutte", the pinned and recent ones, the chosen one, and a button for all of them. */
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useArchiveStore } from '../../stores/archive.js';
import FolderPickerSheet from '../sheets/FolderPickerSheet.vue';

const ui = useUiStore();
const campaign = useCampaignStore();
const archive = useArchiveStore();

const openPicker = () => ui.openSheet(FolderPickerSheet, {
  mode: 'filter',
  current: archive.folder,
  onPick: (id) => archive.selectFolder(id || 'all'),
});
</script>

<template>
  <div id="fbar" class="fbar">
    <span class="fl">Cartelle</span>
    <button class="fchip" :aria-pressed="archive.folder === 'all'" @click="archive.selectFolder('all')">Tutte <span class="fc">{{ archive.folderCount('all') }}</span></button>
    <button
      v-for="f in archive.barFolders" :key="f.id" class="fchip isf" :class="{ pinned: f.pin }"
      :aria-pressed="archive.folder === f.id" @click="archive.selectFolder(f.id)"
    >{{ f.nome }} <span class="fc">{{ archive.folderCount(f.id) }}</span></button>
    <button v-if="archive.folder === 'none'" class="fchip" aria-pressed="true" @click="archive.selectFolder('none')">Senza cartella <span class="fc">{{ archive.folderCount('none') }}</span></button>
    <button class="fchip fman" data-fpopen="filter" @click="openPicker">Tutte le cartelle… <span class="fc">{{ campaign.folders.length }}</span></button>
  </div>
</template>
