<script setup>
/** Side panels of the Tracker: the dice box, the free countdowns and the log of rolls. */
import { ref } from 'vue';
import { useTrackerStore } from '../../stores/tracker.js';

const tracker = useTrackerStore();

const countdownName = ref('');
const countdownStart = ref(4);

function addCountdown() {
  if (!countdownName.value.trim()) return;
  tracker.addCountdown(countdownName.value, countdownStart.value);
  countdownName.value = '';
}
</script>

<template>
  <div class="bal">
    <h3>Tira i dadi</h3>
    <div class="row">
      <input id="expr" :value="tracker.fight.expr" style="width: 140px" aria-label="Espressione" @input="tracker.fight.expr = $event.target.value" @keydown.enter.prevent="tracker.rollExpression(tracker.fight.expr)">
      <button data-act="rollx" @click="tracker.rollExpression(tracker.fight.expr)">Tira</button>
      <button data-act="d20" @click="tracker.rollD20()">d20</button>
    </div>
  </div>
  <div class="bal">
    <h3>Conti alla rovescia</h3>
    <div v-for="(d, i) in tracker.fight.cds" :key="i" class="row" style="align-items: center; margin-bottom: 8px">
      <b style="flex: 1">{{ d.nome }}</b>
      <span class="step">
        <button aria-label="Meno" @click="tracker.changeCountdown(i, -1)">−</button>
        <b :style="{ minWidth: '2ch', textAlign: 'center', color: d.v <= 0 ? 'var(--fear)' : null }">{{ d.v }}</b>
        <button aria-label="Più" @click="tracker.changeCountdown(i, 1)">+</button>
      </span>
      <button class="x" aria-label="Rimuovi" @click="tracker.removeCountdown(i)">✕</button>
    </div>
    <div class="row">
      <input id="cdN" v-model="countdownName" placeholder="Nome" style="flex: 1; width: auto" @keydown.enter.prevent="addCountdown">
      <input id="cdV" v-model="countdownStart" type="number" style="width: 70px" aria-label="Partenza">
      <button data-act="cdAdd" @click="addCountdown">Aggiungi</button>
    </div>
  </div>
  <div class="bal">
    <h3>Registro tiri</h3>
    <ul v-if="tracker.fight.log.length" class="log"><li v-for="(line, i) in tracker.fight.log" :key="i" :class="line.c">{{ line.t }}</li></ul>
    <p v-else class="ref">I risultati compariranno qui.</p>
  </div>
</template>
