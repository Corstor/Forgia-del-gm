<script setup>
/** The "Paura" and "Stress" badges of a feature that has a cost. */
import { computed } from 'vue';
import { featureCost } from '../../domain/features.js';

const props = defineProps({ feature: { type: Object, required: true } });
const cost = computed(() => featureCost(props.feature));
</script>

<template>
  <span v-if="cost.pc" class="fear">{{ cost.pc > 1 ? cost.pc + ' ' : '' }}Paura</span><span v-if="cost.sc" class="fear stb">{{ cost.sc > 1 ? cost.sc + ' ' : '' }}Stress</span>
</template>
