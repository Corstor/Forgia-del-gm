<script setup>
/** Shows a text to select and copy by hand, when the browser would not copy it or download it. */
import { useUiStore } from '../../stores/ui.js';

defineProps({ text: { type: String, required: true } });
const ui = useUiStore();
</script>

<template>
  <div class="acts"><button @click="ui.closeSheet()">← Chiudi</button></div>
  <div class="bal">
    <h3>Markdown</h3>
    <p class="ref">Seleziona e copia il testo.</p>
    <textarea style="min-height: 360px" readonly :value="text"></textarea>
  </div>
</template>
