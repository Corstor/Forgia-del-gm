<script setup>
/**
 * The window that shows a card with its actions: back, open in the Tracker, edit, copy, download, duplicate, delete.
 */
import { computed, provide } from 'vue';
import { tagsOf } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCardsStore } from '../../stores/cards.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useCardActions } from '../../composables/useCardActions.js';
import CardView from '../cards/CardView.vue';
import CopyButton from '../CopyButton.vue';

const props = defineProps({
  cardId: { type: String, required: true },
  /** Show "Conferma eliminazione" instead of "Elimina". */
  confirmDelete: { type: Boolean, default: false },
});

const ui = useUiStore();
const cards = useCardsStore();
const campaign = useCampaignStore();
const { openCard, goBack, editCard, duplicateCard, deleteCard, downloadCard, markdownOf, toggleTagFilter, openInTracker } = useCardActions();

// Cards opened from inside this window are added to its "back" history.
provide('insideSheet', true);

const card = computed(() => cards.find(props.cardId));
const folderName = computed(() => (card.value ? campaign.folderName(card.value.cartella) : undefined));
const tags = computed(() => (card.value ? tagsOf(card.value) : []));
const backName = computed(() => (cards.find(ui.sheetBack[ui.sheetBack.length - 1]) || {}).nome || 'Indietro');
</script>

<template>
  <template v-if="card">
    <div class="acts">
      <template v-if="ui.sheetBack.length">
        <button @click="goBack()">← {{ backName }}</button>
        <button @click="ui.closeSheet()">Chiudi</button>
      </template>
      <button v-else @click="ui.closeSheet()">← Indietro</button>
      <button v-if="card.kind === 'enc'" class="pri" @click="openInTracker(card.id)">Apri nel Tracker →</button>
      <button @click="editCard(card.id)">Modifica</button>
      <CopyButton :get-text="() => markdownOf(card)" label="Copia markdown" />
      <button @click="downloadCard(card)">Scarica .md</button>
      <button @click="duplicateCard(card.id)">Duplica</button>
      <button v-if="confirmDelete" class="dan" @click="deleteCard(card.id)">Conferma eliminazione</button>
      <button v-else class="dan" @click="openCard(card.id, { confirmDelete: true })">Elimina</button>
    </div>
    <div v-if="folderName || tags.length" class="bal" style="padding: 10px 14px">
      <p class="orgl">
        <span v-if="folderName" class="fold">{{ folderName }}</span>
        <button v-for="tag in tags" :key="tag" class="tag2" @click="toggleTagFilter(tag)">{{ tag }}</button>
      </p>
    </div>
    <CardView :card="card" />
  </template>
</template>
