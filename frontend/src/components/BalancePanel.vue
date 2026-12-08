<script setup>
/**
 * Side panel of the editor. For adversaries and environments it compares the card with the SRD values
 * of its Tier and offers to apply them; for an NPC it shows the card of the adversary it fights as.
 */
import { computed } from 'vue';
import { ADV_T, MINION_EXAMPLES } from '../domain/constants.js';
import { applyBenchmark, balanceChecks, environmentChecks } from '../domain/balance.js';
import { combatAdversary } from '../domain/cards.js';
import { useCardsStore } from '../stores/cards.js';
import CardView from './cards/CardView.vue';

const props = defineProps({ card: { type: Object, required: true } });
const cards = useCardsStore();

const checks = computed(() => (props.card.kind === 'env' ? environmentChecks(props.card) : balanceChecks(props.card)));
const isMinion = computed(() => props.card.kind === 'adv' && props.card.tipo === 'Minion');
const minionExample = computed(() => MINION_EXAMPLES[props.card.tier] || MINION_EXAMPLES[1]);
const fightsAs = computed(() => (props.card.kind === 'npc' ? combatAdversary(props.card, cards.items) : undefined));

const npcMessage = computed(() => {
  if (fightsAs.value) return "Collegato all'avversario salvato:";
  return props.card.combatte ? 'Nessun avversario salvato con questo nome.' : 'Indica un avversario salvato in «Se combatte» per vederne qui la carta.';
});

</script>

<template>
  <div v-if="card.kind === 'npc'" class="bal">
    <h3>In combattimento</h3>
    <p class="ref">{{ npcMessage }}</p>
    <CardView v-if="fightsAs" :card="fightsAs" />
  </div>
  <div v-else class="bal">
    <h3>Bilancia del Tier {{ card.tier }}</h3>
    <p v-if="card.kind === 'adv'" class="ref">{{ ADV_T[card.tipo] || '' }}</p>
    <p v-else class="ref">Riferimento SRD per gli ambienti: Difficoltà 11, 14, 17, 20 dal Tier 1 al 4.</p>
    <ul class="chkl">
      <li v-for="(check, i) in checks" :key="i"><span class="dot" :class="check.level"></span><span>{{ check.text }}</span></li>
    </ul>
    <template v-if="isMinion">
      <button type="button" data-act="bench" @click="applyBenchmark(card)">Usa i valori dell'esempio SRD ({{ minionExample.n }})</button>
      <p class="ref" style="margin-top: 10px">
        Per i Minion l'SRD non ha una tabella per Tier: il confronto usa un Minion ufficiale dello stesso Tier come esempio. I punti grigi sono solo informativi.
      </p>
    </template>
    <template v-else>
      <button type="button" data-act="bench" @click="applyBenchmark(card)">Applica i valori del Tier {{ card.tier }}</button>
      <p class="ref" style="margin-top: 10px">
        Riferimenti: tabella «Adversary Stats by Tier» dell'SRD. PF e Stress non hanno un riferimento unico: dipendono dal tipo.
      </p>
    </template>
  </div>
</template>
