<script setup>
/** The environment of the fight: impulses, adversaries, features that cost Fear, and its countdowns. */
import { computed } from 'vue';
import { COUNTDOWN_HINTS, typeLabel } from '../../domain/constants.js';
import { featureCost } from '../../domain/features.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useTrackerStore } from '../../stores/tracker.js';
import AdversaryBox from '../cards/AdversaryBox.vue';
import MultilineText from '../MultilineText.vue';
import CostBadges from './CostBadges.vue';
import DiceText from './DiceText.vue';

const props = defineProps({ environment: { type: Object, required: true } });

const campaign = useCampaignStore();
const tracker = useTrackerStore();

const features = computed(() => (props.environment.feat || []).filter((f) => f.n || f.d));
const countdowns = computed(() => (props.environment.cd || []).filter((c) => c.n).map((c, index) => {
  const start = parseInt(c.v) || 1;
  return { ...c, index, start, value: tracker.environmentCountdownValue(props.environment, index, start) };
}));
</script>

<template>
  <details class="envb" open>
    <summary><b>{{ environment.nome }}</b> <span class="s">Tier {{ environment.tier }} · {{ typeLabel(environment.tipo) }} · Diff {{ environment.diff }}</span></summary>
    <p v-if="environment.impulsi"><b>Impulsi:</b> {{ environment.impulsi }}</p>
    <div style="margin: 6px 0"><AdversaryBox :environment="environment" context="trk" /></div>
    <div v-for="(f, i) in features" :key="'f' + i" class="feat2">
      <p><b>{{ f.n || 'Senza nome' }}</b> – {{ f.t }}<CostBadges :feature="f" /></p>
      <p v-if="f.d"><DiceText :text="f.d" :context="`${environment.nome} · ${f.n || ''}`" /></p>
      <p v-if="f.q" class="q2"><MultilineText :text="f.q" /></p>
      <div v-if="featureCost(f).pc" class="row">
        <button :disabled="campaign.fear < featureCost(f).pc" @click="tracker.useEnvironmentFeature(i)">Usa · −{{ featureCost(f).pc }} Paura</button>
      </div>
    </div>
    <div v-for="c in countdowns" :key="'c' + c.index" class="feat2 ecd" :class="{ zero: c.value <= 0 }">
      <div class="ecdh">
        <span class="ecdv">{{ c.value }}</span>
        <div>
          <p><b>{{ c.n }}</b> <span class="s">{{ c.tipo }} · da {{ c.start }}</span></p>
          <p class="q2">{{ COUNTDOWN_HINTS[c.tipo] || '' }}</p>
        </div>
      </div>
      <p v-if="c.desc"><DiceText :text="c.desc" :context="`${environment.nome} · ${c.n}`" /></p>
      <p v-if="c.eff"><template v-if="c.value <= 0"><b>Si attiva:</b> </template><template v-else>A 0: </template><DiceText :text="c.eff" :context="`${environment.nome} · ${c.n}`" /></p>
      <div class="row">
        <button class="cdb" aria-label="Scendi di 1" @click="tracker.stepEnvironmentCountdown(c.index, 1)">−1</button>
        <button class="cdb" aria-label="Sali di 1" @click="tracker.stepEnvironmentCountdown(c.index, -1)">+1</button>
        <button @click="tracker.resetEnvironmentCountdown(c.index)">Ricomincia</button>
      </div>
    </div>
  </details>
</template>
