<script setup>
/**
 * One adversary in the fight: name, key numbers, HP and Stress pips (or the members of a Minion group),
 * attack and damage buttons, its features with "Usa" buttons, and the result of the last roll.
 */
import { computed, ref } from 'vue';
import { typeLabel } from '../../domain/constants.js';
import { currentDamage, hordeReduced } from '../../domain/combat.js';
import { featureCost } from '../../domain/features.js';
import { useCardsStore } from '../../stores/cards.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useTrackerStore } from '../../stores/tracker.js';
import DiceText from './DiceText.vue';
import CostBadges from './CostBadges.vue';

const props = defineProps({ combatant: { type: Object, required: true } });

const cards = useCardsStore();
const campaign = useCampaignStore();
const tracker = useTrackerStore();

const card = computed(() => cards.find(props.combatant.ref));
const features = computed(() => tracker.featuresOf(props.combatant));
const originalName = computed(() => (card.value ? card.value.nome : props.combatant.orig));
const hasInfo = computed(() => !!card.value && !!(card.value.motivi || card.value.esp || card.value.desc));
const isMinion = computed(() => props.combatant.tipo === 'Minion');
const reduced = computed(() => hordeReduced(props.combatant));
const featuresOpen = computed(() => !!tracker.fight.openF?.[props.combatant.cid]);
const anyCost = (kind) => features.value.some((f) => featureCost(f)[kind]);

/** Whether a feature can be used now, and why not. */
function availability(feature) {
  const { pc, sc } = featureCost(feature);
  const free = Math.max(0, props.combatant.stMax - props.combatant.st);
  return { pc, sc, noFear: campaign.fear < pc, noStress: sc > free, free };
}

const damage = ref('');
const applyDamage = () => tracker.applyDamage(props.combatant.cid, +damage.value);

function rename(event) {
  const changed = tracker.rename(props.combatant.cid, event.target.value);
  if (!changed) event.target.value = props.combatant.nome;
}
</script>

<template>
  <article class="cmb" :class="{ out: combatant.out }">
    <div>
      <div class="chead">
        <div class="cname">
          <input :value="combatant.nome" aria-label="Nome in questo incontro" maxlength="60" @change="rename" @keydown.enter.prevent="$event.target.blur()">
          <span class="pen" aria-hidden="true">✎</span>
        </div>
        <button class="x crm" :aria-label="`Togli ${combatant.nome} dallo scontro`" title="Togli dallo scontro" @click="tracker.removeCombatant(combatant.cid)">✕</button>
      </div>
      <div v-if="originalName && !combatant.nome.startsWith(originalName)" class="s">Scheda: {{ originalName }}</div>
      <span v-if="combatant.est" class="tag" style="margin: 0">valori stimati</span>
      <div class="s">
        {{ typeLabel(combatant.tipo) }} · Diff <b>{{ combatant.diff }}</b> ·
        <template v-if="isMinion">Minion ({{ combatant.x || '?' }})</template><template v-else>Soglie <b>{{ combatant.mag }}/{{ combatant.gra }}</b></template>
        · ATK {{ combatant.atk >= 0 ? '+' : '' }}{{ combatant.atk }} · {{ combatant.attNome }}
        <DiceText :text="currentDamage(combatant)" :context="`${combatant.nome} · ${combatant.attNome}`" :cid="combatant.cid" /> {{ combatant.dt }}<template v-if="reduced"> (Horde ridotta)</template>
      </div>
    </div>

    <template v-if="isMinion">
      <div class="pips mem">
        <span>Vivi {{ combatant.mem - combatant.dead }}/{{ combatant.mem }}</span>
        <button v-for="i in combatant.mem" :key="i" :class="{ on: i - 1 < combatant.dead }" :aria-label="`Membro ${i}`" @click="tracker.togglePip(combatant.cid, 'mem', i - 1)">.</button>
      </div>
      <div class="gline">
        <span class="s">Membri del gruppo</span>
        <span class="step">
          <button class="gsz" aria-label="Un membro in meno" :disabled="combatant.mem <= 1" @click="tracker.changeGroupSize(combatant.cid, -1)">−</button>
          <b class="cnt">{{ combatant.mem }}</b>
          <button class="gsz" aria-label="Un membro in più" @click="tracker.changeGroupSize(combatant.cid, 1)">+</button>
        </span>
      </div>
    </template>
    <div v-else class="pips">
      <span>PF {{ combatant.pf }}/{{ combatant.pfMax }}</span>
      <button v-for="i in combatant.pfMax" :key="i" :class="{ on: i - 1 < combatant.pf }" :aria-label="`PF ${i}`" @click="tracker.togglePip(combatant.cid, 'pf', i - 1)">.</button>
    </div>
    <div class="pips st">
      <span>Stress {{ combatant.st }}/{{ combatant.stMax }}</span>
      <button v-for="i in combatant.stMax" :key="i" :class="{ on: i - 1 < combatant.st }" :aria-label="`Stress ${i}`" @click="tracker.togglePip(combatant.cid, 'st', i - 1)">.</button>
    </div>

    <div class="cacts">
      <button class="pri" @click="tracker.attack(combatant.cid)">⚔ Attacca</button>
      <div class="dmg">
        <input v-model="damage" type="number" inputmode="numeric" min="0" placeholder="Danni" :aria-label="`Danni subiti da ${combatant.nome}`" @keydown.enter.prevent="applyDamage">
        <button @click="applyDamage">Applica</button>
      </div>
    </div>

    <details v-if="features.length || hasInfo" class="cfeat" :open="featuresOpen" @toggle="tracker.setFeaturesOpen(combatant.cid, $event.target.open)">
      <summary>Caratteristiche<template v-if="features.length"> ({{ features.length }})</template><template v-if="anyCost('pc')"> <span class="fear">Paura</span></template><template v-if="anyCost('sc')"> <span class="fear stb">Stress</span></template></summary>
      <p v-if="card && card.motivi"><b>Motivazioni e tattiche:</b> {{ card.motivi }}</p>
      <p v-if="card && card.esp"><b>Esperienza:</b> {{ card.esp }}</p>
      <div v-for="(f, i) in features" :key="i" class="feat2">
        <p><b>{{ f.n || 'Senza nome' }}</b> – {{ f.t }}<CostBadges :feature="f" /></p>
        <p v-if="f.d"><DiceText :text="f.d" :context="`${combatant.nome} · ${f.n || ''}`" :cid="combatant.cid" /></p>
        <div v-if="availability(f).pc || availability(f).sc" class="row">
          <button :disabled="availability(f).noFear || availability(f).noStress" @click="tracker.useFeature(combatant.cid, i)">
            Usa<template v-if="availability(f).pc"> · −{{ availability(f).pc }} Paura</template><template v-if="availability(f).sc"> · +{{ availability(f).sc }} Stress</template>
          </button>
          <span v-if="availability(f).noFear" class="s">Paura insufficiente</span>
          <span v-else-if="availability(f).noStress" class="s">Stress insufficiente ({{ availability(f).free }} liber{{ availability(f).free === 1 ? 'o' : 'i' }})</span>
        </div>
      </div>
    </details>
    <p v-if="combatant.last" class="last">{{ combatant.last }}</p>
  </article>
</template>
