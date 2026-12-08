<script setup>
/**
 * "Avversari potenziali" box of an environment: the linked adversaries as buttons that open their card,
 * plus the free-text adversaries. It is open by default when it has at most 4 adversaries, and remembers
 * if the user opened or closed it.
 */
import { computed, inject } from 'vue';
import { typeLabel } from '../../domain/constants.js';
import { linkedAdversaries } from '../../domain/cards.js';
import { useCardsStore } from '../../stores/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCardActions } from '../../composables/useCardActions.js';

const props = defineProps({
  /** The environment (or the environment of an encounter). */
  environment: { type: Object, required: true },
  /** Where the box is shown ('card', 'enc', ...): the open/closed state is remembered per place and environment. */
  context: { type: String, required: true },
  label: { type: String, default: 'Avversari potenziali' },
});

const cards = useCardsStore();
const ui = useUiStore();
const { openCard } = useCardActions();
const insideSheet = inject('insideSheet', false);

const linked = computed(() => linkedAdversaries(props.environment, cards.items));
const key = computed(() => `${props.context}:${props.environment.id}`);
const isOpen = computed(() => ui.boxOpen[key.value] ?? linked.value.length <= 4);
</script>

<template>
  <details v-if="linked.length || environment.avv" class="abox" :open="isOpen" @toggle="ui.setBoxOpen(key, $event.target.open)">
    <summary>{{ label }}<template v-if="linked.length"> <span class="acount">{{ linked.length }}</span></template></summary>
    <div v-if="linked.length" class="chiprow">
      <button v-for="adv in linked" :key="adv.id" type="button" class="alink" title="Apri la scheda" @click="openCard(adv.id, { fromSheet: insideSheet })">
        {{ adv.nome }} <small>{{ typeLabel(adv.tipo) }} · T{{ adv.tier }}</small>
      </button>
    </div>
    <p v-if="environment.avv" class="s" style="margin: 6px 0 0">{{ environment.avv }}</p>
  </details>
</template>
