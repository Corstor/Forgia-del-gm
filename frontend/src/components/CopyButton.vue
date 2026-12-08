<script setup>
/**
 * A button that copies text to the clipboard and says "Copiato ✓" for a moment.
 * If the browser refuses, the text is shown in a window so it can be selected and copied by hand.
 */
import { ref } from 'vue';
import { copyToClipboard } from '../lib/files.js';
import { useUiStore } from '../stores/ui.js';
import TextFallbackSheet from './sheets/TextFallbackSheet.vue';

const props = defineProps({
  /** Called when the button is pressed; returns the text to copy (so it is built only when needed). */
  getText: { type: Function, required: true },
  label: { type: String, required: true },
});

const ui = useUiStore();
const copied = ref(false);

async function copy() {
  const text = props.getText();
  if (await copyToClipboard(text)) {
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1500);
  } else {
    ui.openSheet(TextFallbackSheet, { text });
  }
}
</script>

<template>
  <button type="button" @click="copy">{{ copied ? 'Copiato ✓' : label }}</button>
</template>
