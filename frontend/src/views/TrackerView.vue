<script setup>
/**
 * The Tracker: the fight in progress. Adversaries with HP and Stress, attack and damage rolls, the Fear counter,
 * the environment with its countdowns, free countdowns and a log of everything that was rolled.
 */
import { computed } from 'vue';
import { COST, typeLabel } from '../domain/constants.js';
import { byName } from '../domain/cards.js';
import { useCardsStore } from '../stores/cards.js';
import { useEncounterStore } from '../stores/encounter.js';
import { useTrackerStore } from '../stores/tracker.js';
import FearBox from '../components/tracker/FearBox.vue';
import CombatantCard from '../components/tracker/CombatantCard.vue';
import EnvironmentPanel from '../components/tracker/EnvironmentPanel.vue';
import DiceCountdownLog from '../components/tracker/DiceCountdownLog.vue';

const cards = useCardsStore();
const encounter = useEncounterStore();
const tracker = useTrackerStore();

const environments = computed(() => cards.ofKind('env').sort(byName));
const adversaries = computed(() => cards.ofKind('adv').sort(byName));
const environment = computed(() => cards.find(tracker.fight.env));

/** Adds the chosen adversary and puts the menu back on its first option. */
function add(event) {
  if (!event.target.value) return;
  tracker.addFromChoice(event.target.value);
  event.target.value = '';
}
</script>

<template>
  <section id="v-tracker" class="view on">
    <div class="bar">
      <h2>Tracker</h2>
      <button data-act="tImport" @click="tracker.importEncounter(encounter.enc)">Importa dall'Incontro</button>
      <button data-act="tClear" @click="tracker.clear()">Svuota</button>
    </div>
    <FearBox />
    <div class="ed">
      <div>
        <div class="g" style="margin-bottom: 14px">
          <label class="f">
            <span>Ambiente</span>
            <select id="tEnv" :value="tracker.fight.env" @change="tracker.fight.env = $event.target.value">
              <option value="">Nessun ambiente</option>
              <option v-for="e in environments" :key="e.id" :value="e.id" :selected="e.id === tracker.fight.env">{{ e.nome }} · T{{ e.tier }}</option>
            </select>
          </label>
          <label class="f">
            <span>Aggiungi avversario</span>
            <select id="tAdd" @change="add">
              <option value="">Scegli un avversario…</option>
              <option v-for="a in adversaries" :key="a.id" :value="a.id">{{ a.nome }} · T{{ a.tier }} {{ typeLabel(a.tipo) }}</option>
              <optgroup :label="`Generico (Tier del gruppo: ${encounter.enc.tier})`">
                <option v-for="type in Object.keys(COST)" :key="type" :value="`gen:${type}`">{{ typeLabel(type) }} generico</option>
              </optgroup>
            </select>
          </label>
        </div>
        <div id="cmbs">
          <div v-if="tracker.fight.cs.length" class="cgrid"><CombatantCard v-for="c in tracker.fight.cs" :key="c.cid" :combatant="c" /></div>
          <div v-else class="empty">Nessun avversario in campo. Importa quelli preparati in «Incontro» o aggiungili dall'archivio.</div>
        </div>
      </div>
      <aside id="tSide" class="side" style="top: 110px">
        <EnvironmentPanel v-if="environment" :environment="environment" />
        <DiceCountdownLog />
      </aside>
    </div>
  </section>
</template>
