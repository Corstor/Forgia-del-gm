<script setup>
/** Rename, delete and create folders. Deleting a folder does not delete its cards. */
import { ref } from 'vue';
import { useUiStore } from '../../stores/ui.js';
import { useCardsStore } from '../../stores/cards.js';
import { useCampaignStore } from '../../stores/campaign.js';

const ui = useUiStore();
const cards = useCardsStore();
const campaign = useCampaignStore();

/** Id of the folder whose deletion is waiting for a confirmation. */
const confirmId = ref(null);
const newName = ref('');

const cardCount = (id) => cards.items.filter((c) => c.cartella === id).length;

/** Renames when the field loses focus; an empty or unchanged name puts the old one back. */
async function rename(folder, event) {
  const value = event.target.value.trim();
  if (value && value !== folder.nome) await campaign.renameFolder(folder.id, value);
  else event.target.value = folder.nome;
}

async function remove(id) {
  await campaign.deleteFolder(id);
  confirmId.value = null;
}

async function create() {
  const name = newName.value.trim();
  if (!name) return;
  await campaign.createFolder(name);
  newName.value = '';
}
</script>

<template>
  <div class="bal">
    <h3>Gestisci cartelle</h3>
    <template v-if="campaign.folders.length">
      <div v-for="f in campaign.folders" :key="f.id" class="lrow2" style="grid-template-columns: minmax(0, 1fr) auto auto">
        <input :value="f.nome" aria-label="Nome cartella" @change="rename(f, $event)">
        <span class="st" style="align-self: center">{{ cardCount(f.id) }} schede</span>
        <button v-if="confirmId === f.id" class="dangerbtn" @click="remove(f.id)">Conferma</button>
        <button v-else class="x dan" :aria-label="`Elimina cartella ${f.nome}`" @click="confirmId = f.id">✕</button>
      </div>
    </template>
    <p v-else class="st">Nessuna cartella ancora.</p>
    <p v-if="confirmId" class="ref">Eliminando la cartella le schede non vengono cancellate: passano in «Senza cartella».</p>
    <div class="dmg" style="margin-top: 10px">
      <input v-model="newName" id="nfName" placeholder="Nuova cartella" @keydown.enter.prevent="create">
      <button @click="create">Crea</button>
    </div>
    <p class="ref">Per rinominare, modifica il nome e tocca fuori dal campo.</p>
    <div class="acts" style="margin-top: 8px"><button class="pri" @click="ui.closeSheet()">Fatto</button></div>
  </div>
</template>
