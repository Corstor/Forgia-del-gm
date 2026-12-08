<script setup>
/** Labels in use, with how many cards have each. A pressed label narrows the archive to the cards that have it. */
import { useArchiveStore } from '../../stores/archive.js';

const archive = useArchiveStore();
const isOn = (text) => archive.tags.some((t) => t.toLowerCase() === text.toLowerCase());
</script>

<template>
  <div id="tagbar" class="fbar">
    <template v-if="archive.allTags.length">
      <span class="fl">Etichette</span>
      <button v-for="t in archive.allTags" :key="t.text" class="tchip" :aria-pressed="isOn(t.text)" @click="archive.toggleTag(t.text)">
        {{ t.text }} <span class="fc">{{ t.count }}</span>
      </button>
      <button v-if="archive.tags.length" class="tchip tclr" @click="archive.clearTags()">✕ Togli etichette</button>
    </template>
  </div>
</template>
