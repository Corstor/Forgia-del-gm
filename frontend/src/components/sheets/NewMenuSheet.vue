<script setup>
/** "Cosa vuoi creare?": the four kinds of card that can be created from the archive. */
import { useUiStore } from '../../stores/ui.js';
import { useCardActions } from '../../composables/useCardActions.js';

const ui = useUiStore();
const { newCard } = useCardActions();

const OPTIONS = [
  { kind: 'adv', label: 'Avversario', hint: 'Statistiche, attacco, caratteristiche' },
  { kind: 'env', label: 'Ambiente', hint: 'Impulsi, caratteristiche, conti alla rovescia' },
  { kind: 'npc', label: 'NPC', hint: 'Obiettivi, hooks, segreto' },
  { kind: 'enc', label: 'Incontro', hint: 'Gruppo, ambiente, avversari' },
];
</script>

<template>
  <div class="bal">
    <h3>Cosa vuoi creare?</h3>
    <div class="newgrid">
      <button v-for="o in OPTIONS" :key="o.kind" class="newopt" @click="newCard(o.kind)"><b>{{ o.label }}</b><span>{{ o.hint }}</span></button>
    </div>
    <div class="acts" style="margin-top: 12px"><button @click="ui.closeSheet()">Annulla</button></div>
  </div>
</template>
