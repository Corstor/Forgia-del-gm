<script setup>
/** One feature of an adversary or environment: name, type, cost badges, effect and (environments) the question for the table. */
import { computed } from 'vue';
import { featureCost } from '../../domain/features.js';
import MultilineText from '../MultilineText.vue';

const props = defineProps({
  feature: { type: Object, required: true },
  /** True for an environment, whose features may have a question for the table. */
  environment: { type: Boolean, default: false },
});

const cost = computed(() => featureCost(props.feature));
</script>

<template>
  <div class="feat">
    <p>
      <b>{{ feature.n || 'Senza nome' }}</b> – {{ feature.t }}<span v-if="cost.pc" class="fear">{{ cost.pc > 1 ? cost.pc + ' ' : '' }}Paura</span><span v-if="cost.sc" class="fear stb">{{ cost.sc > 1 ? cost.sc + ' ' : '' }}Stress</span>
    </p>
    <p v-if="feature.d"><MultilineText :text="feature.d" /></p>
    <p v-if="environment && feature.q" class="q"><MultilineText :text="feature.q" /></p>
  </div>
</template>
