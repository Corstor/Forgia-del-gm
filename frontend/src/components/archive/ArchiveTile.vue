<script setup>
/** One card in the list of the archive: open it, edit it, delete it, or (encounters) open it in the Tracker. */
import { computed } from 'vue';
import { KIND } from '../../domain/constants.js';
import { cardSubtitle, tagsOf } from '../../domain/cards.js';
import { useCardsStore } from '../../stores/cards.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useArchiveStore } from '../../stores/archive.js';
import { useCardActions } from '../../composables/useCardActions.js';

const props = defineProps({ card: { type: Object, required: true } });

const cards = useCardsStore();
const campaign = useCampaignStore();
const archive = useArchiveStore();
const { openCard, editCard, askDelete, openInTracker } = useCardActions();

const subtitle = computed(() => cardSubtitle(props.card, cards.items));
const folderName = computed(() => campaign.folderName(props.card.cartella));
const tags = computed(() => tagsOf(props.card));
const isSelected = computed(() => archive.selecting && archive.selected.has(props.card.id));

const press = () => (archive.selecting ? archive.toggleSelected(props.card.id) : openCard(props.card.id));
</script>

<template>
  <div class="tile" :class="{ selt: isSelected }">
    <button class="tmain" :aria-pressed="archive.selecting ? isSelected : null" @click="press">
      <span v-if="archive.selecting" class="tick">{{ isSelected ? '✓' : '' }}</span>
      <span class="k">{{ KIND[card.kind] }}</span>
      <b>{{ card.nome || 'Senza nome' }}</b>
      <span class="s">{{ subtitle }}</span>
      <p v-if="folderName || tags.length" class="orgl">
        <span v-if="folderName" class="fold">{{ folderName }}</span><span v-for="t in tags" :key="t" class="tag2">{{ t }}</span>
      </p>
    </button>
    <div class="tacts" :hidden="archive.selecting">
      <button class="tedit" :aria-label="`Modifica ${card.nome || 'scheda'}`" @click="editCard(card.id)">Modifica</button>
      <button class="tedit tdel" :aria-label="`Elimina ${card.nome || 'scheda'}`" @click="askDelete(card.id)">Elimina</button>
      <button v-if="card.kind === 'enc'" class="tedit tgo" :aria-label="`Apri ${card.nome || 'incontro'} nel Tracker`" @click="openInTracker(card.id)">Tracker →</button>
    </div>
  </div>
</template>
