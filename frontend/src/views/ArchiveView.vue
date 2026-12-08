<script setup>
/**
 * The archive: every saved card, with search, folders, labels, filters, pages, multiple selection,
 * and the import / export of the whole archive.
 */
import { computed, ref } from 'vue';
import { byName } from '../domain/cards.js';
import { useUiStore } from '../stores/ui.js';
import { useCardsStore } from '../stores/cards.js';
import { useArchiveStore, PAGE_SIZE } from '../stores/archive.js';
import { useCardActions } from '../composables/useCardActions.js';
import { createBackupFile, readBackupFile } from '../services/backup.js';
import { downloadText } from '../lib/files.js';
import CopyButton from '../components/CopyButton.vue';
import ConfirmSheet from '../components/sheets/ConfirmSheet.vue';
import ImportSheet from '../components/sheets/ImportSheet.vue';
import TextFallbackSheet from '../components/sheets/TextFallbackSheet.vue';
import FolderBar from '../components/archive/FolderBar.vue';
import TagBar from '../components/archive/TagBar.vue';
import BulkBar from '../components/archive/BulkBar.vue';
import ArchiveFilters from '../components/archive/ArchiveFilters.vue';
import ArchiveTile from '../components/archive/ArchiveTile.vue';

const ui = useUiStore();
const cards = useCardsStore();
const archive = useArchiveStore();
const { openNewMenu, markdownOf } = useCardActions();

const list = ref(null);

/** Message shown instead of the list when there is nothing to list. */
const emptyText = computed(() => {
  if (!cards.items.length) return "L'archivio è vuoto: crea la prima scheda da Avversario, Ambiente o NPC e premi Salva.";
  return archive.folder !== 'all' || archive.tags.length ? 'Nessuna scheda in questa cartella o con queste etichette.' : 'Nessuna scheda corrisponde alla ricerca.';
});

/** Text range of the page, e.g. "1–24 di 60". */
const pageRange = computed(() => {
  const from = (archive.page - 1) * PAGE_SIZE;
  return `${from + 1}–${from + archive.shown.length} di ${archive.results.length}`;
});

/** Changes page and scrolls to the top of the list, below the sticky header. */
function goToPage(n) {
  archive.goToPage(n);
  const header = document.querySelector('.top');
  const top = list.value.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight || 0) - 12;
  window.scrollTo({ top, behavior: 'auto' });
}

/** The whole archive as Markdown, cards sorted by kind and name. */
const everythingAsMarkdown = () =>
  cards.items.slice().sort((a, b) => a.kind.localeCompare(b.kind) || byName(a, b)).map(markdownOf).join('\n---\n\n');

/** Downloads the backup; if the browser refuses, shows the JSON to copy by hand. */
function exportJson() {
  const { name, text } = createBackupFile();
  try {
    downloadText(name, text);
  } catch {
    ui.openSheet(TextFallbackSheet, { text });
  }
}

async function onFileChosen(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const parsed = await readBackupFile(file);
  if (parsed.error) {
    ui.openSheet(ConfirmSheet, { title: 'Importazione non riuscita', message: [parsed.error], buttons: [{ label: 'Chiudi' }] });
  } else {
    ui.openSheet(ImportSheet, { parsed });
  }
}
</script>

<template>
  <section id="v-archivio" class="view on">
    <div class="bar">
      <h2>Archivio</h2>
      <button class="pri" @click="openNewMenu()">+ Nuovo</button>
      <button @click="archive.startSelecting()">Seleziona</button>
      <CopyButton :get-text="everythingAsMarkdown" label="Copia tutto in markdown" />
      <button @click="exportJson()">Esporta JSON</button>
      <label class="btn" style="display: inline-flex; align-items: center">
        Importa JSON<input id="jsonIn" type="file" accept=".json,application/json" hidden @change="onFileChosen">
      </label>
    </div>
    <input id="q" v-model="archive.query" type="search" placeholder="Cerca per nome, parola chiave, luogo…" autocomplete="off">
    <FolderBar />
    <ArchiveFilters />
    <TagBar />
    <BulkBar />
    <div id="list" ref="list">
      <template v-if="archive.results.length">
        <nav v-if="archive.pageCount > 1" class="pager" aria-label="Pagine dell'archivio">
          <button :disabled="archive.page <= 1" aria-label="Pagina precedente" @click="goToPage(archive.page - 1)">‹ Precedente</button>
          <span><b>Pagina {{ archive.page }} di {{ archive.pageCount }}</b><span class="st"> · {{ pageRange }}</span></span>
          <button :disabled="archive.page >= archive.pageCount" aria-label="Pagina successiva" @click="goToPage(archive.page + 1)">Successiva ›</button>
        </nav>
        <div class="grid"><ArchiveTile v-for="card in archive.shown" :key="card.id" :card="card" /></div>
        <nav v-if="archive.pageCount > 1" class="pager" aria-label="Pagine dell'archivio">
          <button :disabled="archive.page <= 1" aria-label="Pagina precedente" @click="goToPage(archive.page - 1)">‹ Precedente</button>
          <span><b>Pagina {{ archive.page }} di {{ archive.pageCount }}</b><span class="st"> · {{ pageRange }}</span></span>
          <button :disabled="archive.page >= archive.pageCount" aria-label="Pagina successiva" @click="goToPage(archive.page + 1)">Successiva ›</button>
        </nav>
      </template>
      <div v-else class="empty">{{ emptyText }}</div>
    </div>
  </section>
</template>
