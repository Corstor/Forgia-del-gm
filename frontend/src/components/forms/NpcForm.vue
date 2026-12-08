<script setup>
/** Form of an NPC: quick reference, goals, hooks, problem, bonds, secret, in-game data and log. */
import { computed } from 'vue';
import { typeLabel } from '../../domain/constants.js';
import { BLANK_ROW, byName, combatAdversary } from '../../domain/cards.js';
import { useCardsStore } from '../../stores/cards.js';
import FormField from './FormField.vue';
import RowList from './RowList.vue';

const props = defineProps({ card: { type: Object, required: true } });
const cards = useCardsStore();

const GOAL_COLUMNS = [{ key: 'a', label: 'Obiettivo' }, { key: 'b', label: 'Come li raggiunge' }];
const BOND_COLUMNS = [{ key: 'a', label: 'Con chi', placeholder: 'PG / NPC / fazione' }, { key: 'b', label: 'Tipo di legame', placeholder: 'Debitore, rivale…' }];
const LOG_COLUMNS = [{ key: 'a', label: 'Sessione', placeholder: '5' }, { key: 'b', label: 'Cosa è cambiato' }, { key: 'c', label: 'Cosa sanno i PG' }];

const adversaries = computed(() => cards.ofKind('adv').sort(byName));
/** The adversary the NPC fights as: the linked one, or the one with the same name as the old free text. */
const fightsAs = computed(() => combatAdversary(props.card, cards.items)?.id || '');

function chooseAdversary(event) {
  const adversary = cards.find(event.target.value);
  props.card.combatteRef = event.target.value;
  props.card.combatte = adversary ? adversary.nome : '';
}
</script>

<template>
  <fieldset>
    <legend>Quick Reference</legend>
    <p class="hint">Per ripescarlo al volo: queste parole entrano nella ricerca dell'archivio.</p>
    <div class="g">
      <FormField v-model="card.nome" field="nome" label="Nome" wide />
      <FormField v-model="card.parole" label="3 parole" placeholder="Avido, zoppo, cortese" />
      <FormField v-model="card.parla" label="Modo di parlare" placeholder="Chiama tutti «mio caro»" />
      <FormField v-model="card.ricordo" label="Si ricorda per" placeholder="Il dente d'oro" />
      <FormField v-model="card.ruolo" label="Ruolo" />
      <FormField v-model="card.luogo" label="Dove si trova" />
      <FormField v-model="card.fazione" label="Fazione" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Obiettivi e come li raggiunge</legend>
    <RowList :rows="card.ob" :columns="GOAL_COLUMNS" add-label="Obiettivo" @add="card.ob.push(BLANK_ROW.ob())" @remove="card.ob.splice($event, 1)" />
  </fieldset>
  <fieldset>
    <legend>Hooks</legend>
    <div class="g">
      <FormField v-model="card.aspetto" label="Aspetto / oggetto distintivo" type="textarea" />
      <FormField v-model="card.strani" label="Dettagli strani" type="textarea" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Problema attuale</legend>
    <div class="g">
      <FormField v-model="card.probChi" label="Chi / cosa riguarda" type="textarea" />
      <FormField v-model="card.probCome" label="Come prova a risolverlo" type="textarea" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Legami</legend>
    <RowList :rows="card.leg" :columns="BOND_COLUMNS" add-label="Legame" @add="card.leg.push(BLANK_ROW.leg())" @remove="card.leg.splice($event, 1)" />
  </fieldset>
  <fieldset>
    <legend>Segreto</legend>
    <div class="g">
      <FormField v-model="card.segreto" label="Segreto" type="textarea" wide />
      <FormField v-model="card.emerge" label="Come può emergere" type="textarea" />
      <FormField v-model="card.chiSa" label="Chi altro lo sa" type="textarea" />
    </div>
  </fieldset>
  <fieldset>
    <legend>In gioco</legend>
    <div class="g">
      <label class="f">
        <span>Se combatte: usa</span>
        <select data-cbref="1" :value="fightsAs" @change="chooseAdversary">
          <option value="">Nessun avversario</option>
          <option v-for="a in adversaries" :key="a.id" :value="a.id" :selected="a.id === fightsAs">{{ a.nome }} · T{{ a.tier }} {{ typeLabel(a.tipo) }}</option>
        </select>
      </label>
      <FormField v-model="card.esp" label="Oppure Esperienza" placeholder="Mercanteggiare +2" />
    </div>
  </fieldset>
  <fieldset>
    <legend>Registro</legend>
    <RowList :rows="card.reg" :columns="LOG_COLUMNS" add-label="Voce di registro" @add="card.reg.push(BLANK_ROW.reg())" @remove="card.reg.splice($event, 1)" />
  </fieldset>
</template>
