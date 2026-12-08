<script setup>
/**
 * Preparing an encounter in four steps: the party, where the fight happens, the adversaries (with the
 * battle points they cost) and saving it. It can be saved in the archive or sent to the Tracker.
 */
import { computed, nextTick, ref, watch } from 'vue';
import { COST, typeLabel } from '../domain/constants.js';
import { byName, linkedAdversaries, rowName } from '../domain/cards.js';
import { useCardsStore } from '../stores/cards.js';
import { useEncounterStore } from '../stores/encounter.js';
import { useCardActions } from '../composables/useCardActions.js';
import AdversaryBox from '../components/cards/AdversaryBox.vue';
import OrganizationFields from '../components/forms/OrganizationFields.vue';

const cards = useCardsStore();
const encounter = useEncounterStore();
const { goToTracker } = useCardActions();

const enc = computed(() => encounter.enc);
const budget = computed(() => encounter.budget);
const environments = computed(() => cards.ofKind('env').sort(byName));
const adversaries = computed(() => cards.ofKind('adv').sort(byName));
const environment = computed(() => cards.find(enc.value.env));
const fromEnvironment = computed(() => (environment.value ? linkedAdversaries(environment.value, cards.items) : []));

const left = computed(() => budget.value.budget - budget.value.used);
const leftHint = computed(() => (left.value > 0 ? `restano ${left.value}` : left.value === 0 ? 'budget esatto' : `sforato di ${-left.value}`));
const meterWidth = computed(() => Math.min(100, budget.value.budget > 0 ? (budget.value.used / budget.value.budget) * 100 : 0));
const summaryText = computed(() => (left.value > 0 ? `Restano ${left.value} punti` : left.value === 0 ? 'Budget esatto' : `Sforato di ${-left.value} punti`));

/** Points a row costs: a group of Minions as big as the party costs 1, anything else its type's price each. */
const rowPoints = (row) => (!row.n ? 0 : row.tipo === 'Minion' ? Math.ceil(row.n / budget.value.pg) : row.n * COST[row.tipo]);

/** Message under the buttons; it goes away as soon as the encounter is edited. */
const status = ref('');
watch(enc, () => { status.value = ''; }, { deep: true });
const statusText = computed(() => status.value || (enc.value.id ? "Caricato dall'archivio" : ''));

const nameInput = ref(null);

/** A select that adds something: the choice is used and the select goes back to its first option. */
function choose(event, add) {
  const value = event.target.value;
  if (!value) return;
  add(value);
  event.target.value = '';
}

async function save(asNew) {
  const result = await encounter.saveToArchive({ asNew });
  await nextTick(); // the message must come after the edits made by saving
  if (result.ok) status.value = 'Salvato in archivio ✓';
  else if (result.reason === 'name') { nameInput.value?.focus(); status.value = "Dai un nome all'incontro"; }
  else status.value = 'Salvataggio non riuscito';
}
</script>

<template>
  <section id="v-incontro" class="view on">
    <div class="bar">
      <h2>Incontro</h2>
      <button data-act="encReset" @click="encounter.reset()">Svuota</button>
      <button class="pri" data-act="encGo" @click="goToTracker()">Vai al Tracker →</button>
    </div>
    <div class="ed">
      <div id="encForm">
        <fieldset>
          <legend>1 · Il gruppo</legend>
          <p class="hint">Quanti PG combattono e quanto deve essere duro lo scontro.</p>
          <div class="g">
            <label class="f"><span>PG in combattimento</span><input type="number" min="1" :value="enc.pg" @change="enc.pg = +$event.target.value"></label>
            <label class="f">
              <span>Tier del gruppo</span>
              <select :value="enc.tier" @change="enc.tier = +$event.target.value">
                <option v-for="t in [1, 2, 3, 4]" :key="t" :value="t" :selected="+enc.tier === t">Tier {{ t }}</option>
              </select>
            </label>
          </div>
          <label class="chk" style="color: var(--ink)"><input v-model="enc.easy" type="checkbox">Scontro più facile o breve</label>
          <label class="chk" style="color: var(--ink)"><input v-model="enc.hard" type="checkbox">Scontro più difficile o lungo</label>
          <label class="chk" style="color: var(--ink)"><input v-model="enc.boost" type="checkbox">+1d4 (o +2) ai danni di tutti gli avversari</label>
        </fieldset>

        <fieldset>
          <legend>2 · Dove si combatte</legend>
          <div class="g">
            <label class="f w">
              <span>Dove si svolge lo scontro</span>
              <select data-env="1" :value="enc.env" @change="enc.env = $event.target.value">
                <option value="">Nessun ambiente</option>
                <option v-for="e in environments" :key="e.id" :value="e.id" :selected="e.id === enc.env">{{ e.nome }} · T{{ e.tier }} {{ typeLabel(e.tipo) }}</option>
              </select>
            </label>
          </div>
          <div v-if="environment" style="margin-top: 10px">
            <AdversaryBox :environment="environment" context="enc" label="Avversari potenziali · tocca per consultarli" />
          </div>
        </fieldset>

        <fieldset>
          <legend>3 · Avversari</legend>
          <p class="hint">Punti battaglia: <b>{{ budget.used }} / {{ budget.budget }}</b> · {{ leftHint }}</p>
          <template v-if="fromEnvironment.length">
            <p class="hint" style="margin: 4px 0 6px">Dall'ambiente, tocca per aggiungere:</p>
            <div class="chiprow" style="margin-bottom: 10px">
              <button v-for="a in fromEnvironment" :key="a.id" type="button" class="alink" @click="encounter.addAdversary(a)">+ {{ a.nome }} <small>{{ typeLabel(a.tipo) }}</small></button>
            </div>
          </template>
          <div class="g">
            <label class="f w">
              <span>Aggiungi dall'archivio</span>
              <select data-eadd="arch" @change="choose($event, (id) => encounter.addAdversary(cards.find(id)))">
                <option value="">Scegli…</option>
                <option v-for="a in adversaries" :key="a.id" :value="a.id">{{ a.nome }} · T{{ a.tier }} {{ typeLabel(a.tipo) }}</option>
              </select>
            </label>
            <label class="f w">
              <span>Oppure un avversario generico</span>
              <select data-eadd="gen" @change="choose($event, (type) => encounter.addGeneric(type))">
                <option value="">Scegli il tipo…</option>
                <option v-for="type in Object.keys(COST)" :key="type" :value="type">{{ typeLabel(type) }}</option>
              </select>
            </label>
          </div>
          <table v-if="enc.rows.length" class="stack etab" style="margin-top: 14px">
            <colgroup><col><col class="c-tipo"><col class="c-n"><col class="c-p"><col class="c-x"></colgroup>
            <thead><tr><th>Avversario</th><th>Tipo</th><th>Quanti</th><th class="n">Punti</th><th></th></tr></thead>
            <tbody>
              <tr v-for="(row, i) in enc.rows" :key="i" :class="{ zero: !row.n }">
                <td>{{ rowName(row, cards.items) }}</td>
                <td>{{ typeLabel(row.tipo) }} · T{{ row.tier }}</td>
                <td>
                  <span class="step">
                    <button aria-label="Meno" :disabled="!row.n" @click="encounter.changeCount(i, -1)">−</button>
                    <b class="cnt">{{ row.n }}</b>
                    <button aria-label="Più" @click="encounter.changeCount(i, 1)">+</button>
                  </span>
                </td>
                <td class="n">{{ rowPoints(row) }}</td>
                <td><button class="x" :aria-label="`Togli ${rowName(row, cards.items)} dall'incontro`" @click="encounter.removeRow(i)">✕</button></td>
              </tr>
            </tbody>
          </table>
          <p v-else class="hint" style="margin-top: 12px">Nessun avversario ancora.</p>
        </fieldset>

        <fieldset>
          <legend>4 · Salva e gioca</legend>
          <div class="g">
            <label class="f w">
              <span>Nome dell'incontro</span>
              <input ref="nameInput" v-model="enc.nome" data-encname="1" placeholder="Es. Agguato al Guado delle Ossa">
            </label>
          </div>
          <OrganizationFields :card="enc" mode="enc" bare />
          <div class="acts" style="margin-top: 12px">
            <button class="pri" data-act="encSave" @click="save(false)">{{ enc.id ? 'Salva modifiche' : 'Salva in archivio' }}</button>
            <button v-if="enc.id" data-act="encSaveNew" @click="save(true)">Salva come nuovo</button>
            <button data-act="encGo" @click="goToTracker()">Vai al Tracker →</button>
            <span id="encSt" class="st">{{ statusText }}</span>
          </div>
        </fieldset>
      </div>
      <aside class="side">
        <div id="encSum" class="bal">
          <h3>Punti battaglia</h3>
          <p class="big">{{ budget.used }} <span style="font-size: 22px; color: var(--mute)">/ {{ budget.budget }}</span></p>
          <div class="meter" style="margin: 12px 0"><i :class="{ over: left < 0 }" :style="{ width: meterWidth + '%' }"></i></div>
          <p><b>{{ summaryText }}</b></p>
          <p v-if="environment">Ambiente: <b>{{ environment.nome }}</b></p>
          <p class="ref">Budget: (3 × {{ budget.pg }} PG) + 2<template v-if="budget.notes.length"> · {{ budget.notes.join(' · ') }}</template></p>
          <p class="ref">Costi: Minion 1 per gruppo grande quanto il party · Social, Support 1 · Horde, Ranged, Skulk, Standard 2 · Leader 3 · Bruiser 4 · Solo 5 (SRD).</p>
        </div>
      </aside>
    </div>
  </section>
</template>
