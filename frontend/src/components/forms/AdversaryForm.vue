<script setup>
/** Form of an adversary: identity, statistics, standard attack, features and GM notes. */
import { ADV_T, FEATURE_TYPES, RANGES, typeLabel } from '../../domain/constants.js';
import { syncFeatureCost } from '../../domain/features.js';
import { BLANK_ROW } from '../../domain/cards.js';
import FormField from './FormField.vue';
import RowList from './RowList.vue';

const props = defineProps({ card: { type: Object, required: true } });

const TIERS = [1, 2, 3, 4].map((t) => [t, `Tier ${t}`]);
const TYPES = Object.keys(ADV_T).map((t) => [t, typeLabel(t)]);
const RANGE_OPTIONS = RANGES.map((r) => [r, r]);
const FEATURE_COLUMNS = [
  { key: 'n', label: 'Nome', placeholder: 'Colpo basso' },
  { key: 't', label: 'Tipo', type: 'sel', options: FEATURE_TYPES },
  { key: 'ct', label: 'Costo', type: 'sel', options: ['Nessuno', 'Paura', 'Stress'] },
  { key: 'cv', label: 'Quantità', type: 'num', placeholder: '1' },
  { key: 'd', label: 'Effetto', type: 'area', placeholder: 'Quando…, il bersaglio…' },
];
</script>

<template>
  <fieldset>
    <legend>Identità</legend>
    <div class="g">
      <FormField v-model="card.nome" field="nome" label="Nome" wide placeholder="Es. Predone delle Paludi" />
      <FormField v-model="card.tier" label="Tier" type="select" :options="TIERS" numeric />
      <FormField v-model="card.tipo" label="Tipo" type="select" :options="TYPES" span2 />
      <FormField v-if="card.tipo === 'Minion'" v-model="card.x" label="Minion (X): danno per abbatterne un altro" type="number" numeric />
      <template v-else-if="card.tipo === 'Horde'">
        <FormField v-model="card.x" label="Membri per PF" type="number" numeric />
        <FormField v-model="card.hx" label="Danno ridotto (metà PF)" placeholder="1d4+1" />
      </template>
      <FormField v-model="card.desc" label="Descrizione" type="textarea" wide placeholder="Aspetto, atteggiamento, una frase evocativa" />
      <FormField v-model="card.motivi" label="Motivazioni e tattiche" wide placeholder="Tendere agguati, rubare, fuggire nella nebbia" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Statistiche</legend>
    <div class="g">
      <FormField v-model="card.diff" label="Difficoltà" type="number" numeric />
      <FormField v-model="card.mag" label="Soglia Maggiore" type="number" numeric />
      <FormField v-model="card.gra" label="Soglia Grave" type="number" numeric />
      <FormField v-model="card.pf" label="PF" type="number" numeric />
      <FormField v-model="card.stress" label="Stress" type="number" numeric />
      <FormField v-model="card.atk" label="ATK" type="number" numeric />
    </div>
  </fieldset>
  <fieldset>
    <legend>Attacco standard</legend>
    <div class="g">
      <FormField v-model="card.attNome" label="Nome attacco" placeholder="Lama arrugginita" />
      <FormField v-model="card.gitt" label="Gittata" type="select" :options="RANGE_OPTIONS" />
      <FormField v-model="card.danno" label="Danno" placeholder="1d8+3" />
      <FormField v-model="card.dt" label="Tipo" type="select" :options="[['fis', 'Fisico'], ['mag', 'Magico']]" />
      <FormField v-model="card.esp" label="Esperienze" wide placeholder="Imboscate +2, Conoscere la palude +1" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Caratteristiche</legend>
    <RowList
      :rows="card.feat" :columns="FEATURE_COLUMNS" add-label="Caratteristica"
      @add="card.feat.push(BLANK_ROW.feat('adv'))" @remove="card.feat.splice($event, 1)" @edited="syncFeatureCost"
    />
  </fieldset>
  <fieldset>
    <legend>Note GM</legend>
    <div class="g"><FormField v-model="card.note" label="Note" type="textarea" wide placeholder="Fazione, dove compare, bottino" /></div>
  </fieldset>
</template>
