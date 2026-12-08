<script setup>
/**
 * The printed-style card of an adversary, environment, NPC or saved encounter.
 * Used in the editor preview, in the card window of the archive and in the Tracker.
 */
import { computed, inject } from 'vue';
import { typeLabel } from '../../domain/constants.js';
import { autoFeatures } from '../../domain/features.js';
import { encounterBudget } from '../../domain/encounter.js';
import { rowName } from '../../domain/cards.js';
import { useCardsStore } from '../../stores/cards.js';
import { useCardActions } from '../../composables/useCardActions.js';
import MultilineText from '../MultilineText.vue';
import FeatureLine from './FeatureLine.vue';
import AdversaryBox from './AdversaryBox.vue';

const props = defineProps({ card: { type: Object, default: null } });

const cards = useCardsStore();
const { openCard } = useCardActions();
const insideSheet = inject('insideSheet', false);

const name = computed(() => props.card?.nome || 'Senza nome');
/** Rows of a list that have some text in them. */
const filled = (list) => (list || []).filter((r) => Object.values(r).some(Boolean));

/* adversary */
const advFeatures = computed(() => (props.card?.kind === 'adv' ? [...autoFeatures(props.card), ...(props.card.feat || []).filter((f) => f.n || f.d)] : []));
/* environment */
const envFeatures = computed(() => (props.card?.feat || []).filter((f) => f.n || f.d));
const countdowns = computed(() => (props.card?.cd || []).filter((c) => c.n));
/* encounter */
const encounterEnv = computed(() => (props.card?.kind === 'enc' ? cards.find(props.card.env) : undefined));
const budget = computed(() => (props.card?.kind === 'enc' ? encounterBudget(props.card) : null));
/* NPC */
const npcSubtitle = computed(() => [props.card?.ruolo, props.card?.luogo, props.card?.fazione].filter(Boolean).join(' · ') || 'NPC');
const fightsAs = computed(() => (props.card?.combatteRef ? cards.find(props.card.combatteRef) : undefined));
const hasBonds = computed(() => !!props.card?.leg?.some((r) => r.a || r.b));
const hasLog = computed(() => !!props.card?.reg?.some((r) => r.a || r.b || r.c));
</script>

<template>
  <article v-if="card && card.kind === 'enc'" class="card">
    <header>
      <h3>{{ name }}</h3>
      <p>Incontro · {{ card.pg }} PG · Tier {{ card.tier }}</p>
    </header>
    <div class="cb">
      <p v-if="encounterEnv"><b>Ambiente:</b> {{ encounterEnv.nome }}</p>
      <p v-for="(row, i) in card.rows || []" :key="i">
        {{ row.n }}× <b>{{ rowName(row, cards.items) }}</b> <span class="it">{{ typeLabel(row.tipo) }} · T{{ row.tier }}</span>
      </p>
      <p v-if="!(card.rows || []).length" class="it">Nessun avversario</p>
      <p class="sec">Punti battaglia</p>
      <p><b>{{ budget.used }} / {{ budget.budget }}</b><template v-if="budget.notes.length"> · {{ budget.notes.join(' · ') }}</template></p>
    </div>
  </article>

  <article v-else-if="card && card.kind === 'adv'" class="card">
    <header>
      <h3>{{ name }}</h3>
      <p>Tier {{ card.tier }} · {{ typeLabel(card.tipo) }}<template v-if="card.tipo === 'Horde' && card.x"> ({{ card.x }}/PF)</template></p>
    </header>
    <div class="cb">
      <p v-if="card.desc" class="it"><MultilineText :text="card.desc" /></p>
      <p v-if="card.motivi"><b>Motivazioni e tattiche:</b> {{ card.motivi }}</p>
      <div class="stats">
        <div><b>{{ card.diff }}</b><span>Difficoltà</span></div>
        <div><b>{{ card.tipo === 'Minion' ? '—' : card.mag + '/' + card.gra }}</b><span>Soglie</span></div>
        <div><b>{{ card.pf || '—' }}</b><span>PF</span></div>
        <div><b>{{ card.stress || '—' }}</b><span>Stress</span></div>
      </div>
      <p><b>ATK {{ +card.atk >= 0 ? '+' : '' }}{{ card.atk }}</b> · {{ card.attNome || 'Attacco' }}: {{ card.gitt }} · <b>{{ card.danno }} {{ card.dt }}</b></p>
      <p v-if="card.esp"><b>Esperienza:</b> {{ card.esp }}</p>
      <FeatureLine v-for="(f, i) in advFeatures" :key="i" :feature="f" />
      <template v-if="card.note"><p class="sec">Note GM</p><p><MultilineText :text="card.note" /></p></template>
    </div>
  </article>

  <article v-else-if="card && card.kind === 'env'" class="card">
    <header>
      <h3>{{ name }}</h3>
      <p>Tier {{ card.tier }} · {{ typeLabel(card.tipo) }}</p>
    </header>
    <div class="cb">
      <p v-if="card.desc" class="it"><MultilineText :text="card.desc" /></p>
      <p v-if="card.impulsi"><b>Impulsi:</b> {{ card.impulsi }}</p>
      <p><b>Difficoltà {{ card.diff }}</b></p>
      <AdversaryBox :environment="card" context="card" />
      <FeatureLine v-for="(f, i) in envFeatures" :key="'f' + i" :feature="f" environment />
      <div v-for="(c, i) in countdowns" :key="'c' + i" class="feat">
        <p><b>{{ c.n }}</b> – Conto alla rovescia {{ c.v }} <span class="it">({{ c.tipo }})</span></p>
        <p v-if="c.desc"><MultilineText :text="c.desc" /></p>
        <p v-if="c.eff">A 0: <MultilineText :text="c.eff" /></p>
      </div>
      <template v-if="card.legami"><p class="sec">Legami con la campagna</p><p><MultilineText :text="card.legami" /></p></template>
      <template v-if="card.segreti"><p class="sec">Segreti e indizi</p><p><MultilineText :text="card.segreti" /></p></template>
    </div>
  </article>

  <article v-else-if="card" class="card">
    <header>
      <h3>{{ name }}</h3>
      <p>{{ npcSubtitle }}</p>
    </header>
    <div class="cb">
      <dl v-if="card.parole || card.parla || card.ricordo" class="ct">
        <template v-if="card.parole"><dt>3 parole</dt><dd>{{ card.parole }}</dd></template>
        <template v-if="card.parla"><dt>Parla</dt><dd>{{ card.parla }}</dd></template>
        <template v-if="card.ricordo"><dt>Si ricorda per</dt><dd>{{ card.ricordo }}</dd></template>
      </dl>
      <p v-for="(r, i) in filled(card.ob)" :key="'o' + i"><b>Obiettivo:</b> {{ r.a }}<template v-if="r.b"> — {{ r.b }}</template></p>
      <template v-if="card.aspetto || card.strani">
        <p class="sec">Hooks</p>
        <p v-if="card.aspetto"><MultilineText :text="card.aspetto" /></p>
        <p v-if="card.strani" class="it"><MultilineText :text="card.strani" /></p>
      </template>
      <template v-if="card.probChi || card.probCome">
        <p class="sec">Problema attuale</p>
        <p><MultilineText :text="card.probChi" /><template v-if="card.probCome"> → <MultilineText :text="card.probCome" /></template></p>
      </template>
      <p v-if="hasBonds" class="sec">Legami</p>
      <p v-for="(r, i) in filled(card.leg)" :key="'l' + i">• <b>{{ r.a }}</b><template v-if="r.b">: {{ r.b }}</template></p>
      <template v-if="card.segreto">
        <p class="sec">Segreto</p>
        <p class="it"><MultilineText :text="card.segreto" /></p>
        <p v-if="card.emerge"><b>Può emergere:</b> <MultilineText :text="card.emerge" /></p>
        <p v-if="card.chiSa"><b>Chi lo sa:</b> <MultilineText :text="card.chiSa" /></p>
      </template>
      <template v-if="card.combatte || card.esp">
        <p class="sec">In gioco</p>
        <p>
          <template v-if="card.combatte || card.combatteRef">
            <template v-if="fightsAs">Se combatte: <button type="button" class="alink" @click="openCard(fightsAs.id, { fromSheet: insideSheet })">{{ fightsAs.nome }}</button></template>
            <template v-else>Se combatte: <b>{{ card.combatte }}</b></template>
          </template>
          <template v-if="card.combatte && card.esp"> · </template>
          <template v-if="card.esp">Esperienza: {{ card.esp }}</template>
        </p>
      </template>
      <p v-if="hasLog" class="sec">Registro</p>
      <p v-for="(r, i) in filled(card.reg)" :key="'r' + i"><b>S.{{ r.a }}</b> {{ r.b }}<template v-if="r.c"> <span class="it">(PG: {{ r.c }})</span></template></p>
    </div>
  </article>
</template>
