<script setup>
/** Filter buttons by kind, and the advanced filters (Tier, type, Difficulty, sorting). */
import { typeLabel } from '../../domain/constants.js';
import { useArchiveStore } from '../../stores/archive.js';

const archive = useArchiveStore();

const KINDS = [['all', 'Tutte'], ['adv', 'Avversari'], ['env', 'Ambienti'], ['npc', 'NPC'], ['enc', 'Incontri']];
const SORTS = [['nome', 'Nome'], ['tier', 'Tier'], ['diff', 'Difficoltà'], ['recenti', 'Ultime modifiche']];
</script>

<template>
  <div id="filters" class="filters">
    <button v-for="[kind, label] in KINDS" :key="kind" :aria-pressed="archive.kindFilter === kind" @click="archive.kindFilter = kind">
      {{ label }} ({{ archive.kindCounts[kind] }})
    </button>
    <button class="ftog" :aria-expanded="archive.advancedOpen" aria-controls="filters2" @click="archive.advancedOpen = !archive.advancedOpen">
      Filtri {{ archive.advancedOpen ? '▴' : '▾' }}<template v-if="archive.activeAdvancedCount"> <span class="fbadge">{{ archive.activeAdvancedCount }}</span></template>
    </button>
  </div>
  <div id="filters2" class="adv-f" :hidden="!archive.advancedOpen">
    <label v-if="archive.showTier" class="f">
      <span>Tier</span>
      <select v-model="archive.advanced.tier">
        <option value="">Tutti</option>
        <option v-for="t in [1, 2, 3, 4]" :key="t" :value="t">Tier {{ t }}</option>
      </select>
    </label>
    <label v-if="archive.availableTypes.length" class="f">
      <span>Tipo</span>
      <select v-model="archive.advanced.tipo">
        <option value="">Tutti</option>
        <option v-for="t in archive.availableTypes" :key="t" :value="t">{{ typeLabel(t) }}</option>
      </select>
    </label>
    <template v-if="archive.showDifficulty">
      <label class="f"><span>Difficoltà da</span><input v-model="archive.advanced.dmin" type="number" inputmode="numeric" placeholder="min"></label>
      <label class="f"><span>a</span><input v-model="archive.advanced.dmax" type="number" inputmode="numeric" placeholder="max"></label>
    </template>
    <label class="f">
      <span>Ordina per</span>
      <select v-model="archive.advanced.sort"><option v-for="[v, l] in SORTS" :key="v" :value="v">{{ l }}</option></select>
    </label>
    <div class="f fend">
      <span id="fcount">{{ archive.results.length }} {{ archive.results.length === 1 ? 'risultato' : 'risultati' }}{{ archive.filtersActive ? ' con i filtri attivi' : '' }}</span>
      <button @click="archive.resetAdvanced()">Azzera filtri</button>
    </div>
  </div>
</template>
