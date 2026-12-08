<script setup>
/** Content of the pop-up window opened by the version button: the latest changes of the app. */
import { CHANGELOG, VERSION, formatDate, releaseLevel } from '../domain/changelog.js';
import { useUiStore } from '../stores/ui.js';

const ui = useUiStore();

/** How many of the latest versions are listed. */
const SHOWN = 10;
const entries = CHANGELOG.slice(0, SHOWN);

/** Italian name of a release level. */
const levelLabel = (version) => ({ maj: 'maggiore', min: 'nuove funzioni' })[releaseLevel(version)] || 'correzione';
</script>

<template>
  <div class="bal">
    <h3>Versione {{ VERSION }}</h3>
    <p class="st">Ultima modifica: {{ formatDate(CHANGELOG[0].date) }}</p>
    <p class="ref">
      Maggiore: cambia il modo in cui sono salvati i dati · Minore: nuove funzioni · Correzione: ritocchi e sistemazioni.
    </p>
    <ul class="chg">
      <li v-for="entry in entries" :key="entry.version" :class="releaseLevel(entry.version)">
        <b>{{ entry.version }}</b>
        <span class="st"> {{ levelLabel(entry.version) }} · {{ formatDate(entry.date) }}</span>
        <p><b style="font-family: inherit">{{ entry.title }}</b></p>
        <p>{{ entry.description }}</p>
      </li>
    </ul>
    <div class="acts" style="margin-top: 14px"><button @click="ui.closeSheet()">Chiudi</button></div>
  </div>
</template>
