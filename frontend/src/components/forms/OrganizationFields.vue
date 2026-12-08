<script setup>
/** "Organizzazione": the folder and the labels of a card or encounter. The card is edited in place. */
import { ref } from 'vue';
import { addTag, tagsOf } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import FolderPickerSheet from '../sheets/FolderPickerSheet.vue';

const props = defineProps({
  /** The card (or encounter) whose `cartella` and `tags` are edited. */
  card: { type: Object, required: true },
  /** 'editor' for the editor of a card, 'enc' for the encounter. */
  mode: { type: String, default: 'editor' },
  /** Without the frame and title, to put the fields inside another section (the encounter). */
  bare: { type: Boolean, default: false },
});

const ui = useUiStore();
const campaign = useCampaignStore();
const text = ref('');

const pickFolder = () => ui.openSheet(FolderPickerSheet, {
  mode: props.mode,
  current: props.card.cartella || '',
  onPick: (id) => { props.card.cartella = id; },
});

function addLabel() {
  if (addTag(props.card, text.value)) text.value = '';
}
</script>

<template>
  <component :is="bare ? 'div' : 'fieldset'" :class="bare ? 'org-in' : 'org'">
    <legend v-if="!bare">Organizzazione</legend>
    <div class="g">
      <div class="f">
        <span>Cartella</span>
        <button type="button" class="fpbtn" :data-fpopen="mode" @click="pickFolder">{{ campaign.folderName(card.cartella) || 'Senza cartella' }} <span aria-hidden="true">▾</span></button>
      </div>
      <label class="f s2">
        <span>Etichette</span>
        <input v-model="text" placeholder="Scrivi e premi Invio (es. non morti, palude)" autocomplete="off" @keydown.enter.prevent="addLabel">
      </label>
    </div>
    <div class="chiprow" style="margin-top: 8px">
      <span v-for="(tag, i) in tagsOf(card)" :key="tag" class="achip tagc">
        {{ tag }}<button type="button" class="x" :aria-label="`Togli etichetta ${tag}`" @click="card.tags.splice(i, 1)">✕</button>
      </span>
      <span v-if="!tagsOf(card).length" class="st">Nessuna etichetta</span>
    </div>
  </component>
</template>
