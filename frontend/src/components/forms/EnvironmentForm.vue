<script setup>
/** Form of an environment: identity, linked adversaries, features, countdowns and campaign notes. */
import { computed } from 'vue';
import { COUNTDOWN_TYPES, ENV_T, FEATURE_TYPES, typeLabel } from '../../domain/constants.js';
import { syncFeatureCost } from '../../domain/features.js';
import { BLANK_ROW, byName } from '../../domain/cards.js';
import { useCardsStore } from '../../stores/cards.js';
import FormField from './FormField.vue';
import RowList from './RowList.vue';

const props = defineProps({ card: { type: Object, required: true } });
const cards = useCardsStore();

const TIERS = [1, 2, 3, 4].map((t) => [t, `Tier ${t}`]);
const TYPES = Object.keys(ENV_T).map((t) => [t, typeLabel(t)]);
const FEATURE_COLUMNS = [
  { key: 'n', label: 'Nome', placeholder: 'Acque traditrici' },
  { key: 't', label: 'Tipo', type: 'sel', options: FEATURE_TYPES },
  { key: 'pc', label: 'Costo Paura', type: 'num', placeholder: 'dal testo' },
  { key: 'd', label: 'Effetto', type: 'area', placeholder: 'Quando un PG…, deve superare una prova di…' },
  { key: 'q', label: 'Domanda per il tavolo', type: 'area', placeholder: 'Chi ha costruito questo luogo?' },
];
const COUNTDOWN_COLUMNS = [
  { key: 'n', label: 'Nome', placeholder: 'La piena arriva' },
  { key: 'v', label: 'Parte da', placeholder: '4' },
  { key: 'tipo', label: 'Tipo', type: 'sel', options: COUNTDOWN_TYPES },
  { key: 'desc', label: 'Descrizione', type: 'area', placeholder: "Cosa sta succedendo e cosa lo fa avanzare: l'acqua sale dietro le chiuse incrinate" },
  { key: 'eff', label: 'Quando arriva a 0', type: 'area', placeholder: "L'acqua travolge il guado" },
];

/** Name of a linked adversary; a card that was deleted shows as "Scheda eliminata". */
const linkedName = (id) => cards.find(id)?.nome ?? 'Scheda eliminata';

/** Adversaries of the archive that are not linked yet, by name. */
const available = computed(() =>
  cards.ofKind('adv').filter((a) => !(props.card.avvRefs || []).includes(a.id)).sort(byName));

function link(event) {
  const id = event.target.value;
  if (!id) return;
  props.card.avvRefs = [...(props.card.avvRefs || []), id];
  event.target.value = '';
}
</script>

<template>
  <fieldset>
    <legend>Identità</legend>
    <div class="g">
      <FormField v-model="card.nome" field="nome" label="Nome" wide placeholder="Es. Il Guado delle Ossa" />
      <FormField v-model="card.tier" label="Tier" type="select" :options="TIERS" numeric />
      <FormField v-model="card.tipo" label="Tipo" type="select" :options="TYPES" span2 />
      <FormField v-model="card.diff" label="Difficoltà" type="number" numeric />
      <FormField v-model="card.desc" label="Descrizione" type="textarea" wide placeholder="Cosa si vede, si sente, si percepisce" />
      <FormField v-model="card.impulsi" label="Impulsi" wide placeholder="Inghiottire gli incauti, nascondere i segreti" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Avversari potenziali</legend>
    <p class="hint">Collega gli avversari dell'archivio: nella scheda dell'ambiente diventano cliccabili.</p>
    <div class="chiprow">
      <span v-for="(id, i) in card.avvRefs || []" :key="id" class="achip">
        {{ linkedName(id) }}<button type="button" class="x" aria-label="Scollega" @click="card.avvRefs.splice(i, 1)">✕</button>
      </span>
      <span v-if="!(card.avvRefs || []).length" class="st">Nessun avversario collegato</span>
    </div>
    <div class="g" style="margin-top: 10px">
      <label class="f w">
        <span>Aggiungi dall'archivio</span>
        <select data-avvadd="1" @change="link">
          <option value="">Scegli un avversario…</option>
          <option v-for="a in available" :key="a.id" :value="a.id">{{ a.nome }} · T{{ a.tier }} {{ typeLabel(a.tipo) }}</option>
        </select>
      </label>
      <FormField v-model="card.avv" label="Altri avversari (testo libero)" wide placeholder="Es. sciame di sanguisughe, non ancora in archivio" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Caratteristiche</legend>
    <RowList
      :rows="card.feat" :columns="FEATURE_COLUMNS" add-label="Caratteristica"
      @add="card.feat.push(BLANK_ROW.feat('env'))" @remove="card.feat.splice($event, 1)" @edited="syncFeatureCost"
    />
  </fieldset>
  <fieldset>
    <legend>Conti alla rovescia</legend>
    <p class="hint">Facoltativi: nel Tracker li fai scendere con un tocco.</p>
    <RowList :rows="card.cd" :columns="COUNTDOWN_COLUMNS" add-label="Conto alla rovescia" @add="card.cd.push(BLANK_ROW.cd())" @remove="card.cd.splice($event, 1)" />
  </fieldset>
  <fieldset>
    <legend>Campagna</legend>
    <div class="g">
      <FormField v-model="card.legami" label="Legami con la campagna" type="textarea" wide />
      <FormField v-model="card.segreti" label="Segreti e indizi" type="textarea" wide />
    </div>
  </fieldset>
</template>
