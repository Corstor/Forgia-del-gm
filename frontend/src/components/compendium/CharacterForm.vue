<script setup>
/** Window to create or edit a player character: identity, traits, defenses, equipment, story and group. */
import { onMounted, reactive, ref } from 'vue';
import { CORE_CLASSES, HOPE_AND_FEAR_CLASSES, NEW_CHARACTER_DEFAULTS, TRAITS_OF_CHARACTER } from '../../domain/characters.js';
import { newId } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useCharactersStore } from '../../stores/collections.js';
import FormField from '../forms/FormField.vue';

const props = defineProps({
  /** The character to edit, or null for a new one. */
  character: { type: Object, default: null },
  /** Group to start from for a new character. */
  groupId: { type: String, default: '' },
  onSaved: { type: Function, default: () => {} },
});

const ui = useUiStore();
const campaign = useCampaignStore();
const characters = useCharactersStore();

const FIELDS = [
  'nome', 'giocatore', 'classe', 'classec', 'sotto', 'liv', 'asc', 'comu', 'agi', 'str', 'fin', 'ist', 'pre', 'con',
  'eva', 'arm', 'mag', 'gra', 'pf', 'stress', 'hope', 'prof', 'esp', 'armi', 'armatura', 'inv', 'oro', 'carte', 'bg', 'leg', 'note',
];
const start = props.character || NEW_CHARACTER_DEFAULTS;
const form = reactive({
  ...Object.fromEntries(FIELDS.map((k) => [k, start[k] ?? ''])),
  gruppo: props.character ? props.character.gruppo ?? '' : props.groupId,
});
const status = ref('');
const saving = ref(false);
const root = ref(null);
onMounted(() => setTimeout(() => root.value?.querySelector('[data-k=nome]')?.focus(), 30));

const LEVELS = Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)]);

async function save() {
  const values = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v ?? '').trim()]));
  if (!values.nome) { status.value = 'Dai un nome al personaggio'; return; }
  const old = props.character;
  const saved = { ...(old || {}), ...values, id: old ? old.id : newId() };
  delete saved.cartella;
  delete saved.tags;
  saving.value = true;
  try {
    await characters.save(saved);
    props.onSaved(saved.gruppo);
    ui.closeSheet();
  } catch {
    saving.value = false;
    status.value = 'Salvataggio non riuscito, riprova';
  }
}
</script>

<template>
  <div ref="root" class="bal">
    <h3>{{ character ? 'Modifica personaggio' : 'Nuovo personaggio' }}</h3>
    <p class="sec2">Identità</p>
    <div class="g">
      <FormField v-model="form.nome" field="nome" label="Nome del PG" wide placeholder="Es. Kaela Ventonero" />
      <FormField v-model="form.giocatore" field="giocatore" label="Giocatore" />
      <label class="f">
        <span>Classe</span>
        <select v-model="form.classe" data-k="classe">
          <option value="">—</option>
          <optgroup label="Manuale base"><option v-for="c in CORE_CLASSES" :key="c">{{ c }}</option></optgroup>
          <optgroup label="Hope & Fear"><option v-for="c in HOPE_AND_FEAR_CLASSES" :key="c">{{ c }}</option></optgroup>
        </select>
      </label>
      <FormField v-model="form.classec" field="classec" label="Oppure classe personalizzata" />
      <FormField v-model="form.sotto" field="sotto" label="Sottoclasse" />
      <FormField v-model="form.liv" field="liv" label="Livello" type="select" :options="[['', '—'], ...LEVELS]" />
      <FormField v-model="form.asc" field="asc" label="Ascendenza" />
      <FormField v-model="form.comu" field="comu" label="Comunità" />
    </div>
    <p class="sec2">Tratti</p>
    <div class="g"><FormField v-for="t in TRAITS_OF_CHARACTER" :key="t.key" v-model="form[t.key]" :field="t.key" :label="t.label" type="number" placeholder="0" /></div>
    <p class="sec2">Difese e risorse</p>
    <div class="g">
      <FormField v-model="form.eva" field="eva" label="Evasione" type="number" />
      <FormField v-model="form.arm" field="arm" label="Punteggio armatura" type="number" />
      <FormField v-model="form.mag" field="mag" label="Soglia Maggiore" type="number" />
      <FormField v-model="form.gra" field="gra" label="Soglia Grave" type="number" />
      <FormField v-model="form.pf" field="pf" label="PF massimi" type="number" />
      <FormField v-model="form.stress" field="stress" label="Stress massimo" type="number" placeholder="6" />
      <FormField v-model="form.hope" field="hope" label="Speranza massima" type="number" placeholder="6" />
      <FormField v-model="form.prof" field="prof" label="Competenza" type="number" placeholder="1" />
    </div>
    <p class="sec2">Equipaggiamento e carte</p>
    <div class="g">
      <FormField v-model="form.esp" field="esp" label="Esperienze (una per riga)" type="textarea" wide placeholder="Navigatore +2 · Cuore impavido +2" />
      <FormField v-model="form.armi" field="armi" label="Armi" type="textarea" wide placeholder="Primaria: … · Secondaria: …" />
      <FormField v-model="form.armatura" field="armatura" label="Armatura indossata" />
      <FormField v-model="form.inv" field="inv" label="Inventario" type="textarea" wide />
      <FormField v-model="form.oro" field="oro" label="Oro" placeholder="2 manciate, 1 sacco" />
      <FormField v-model="form.carte" field="carte" label="Carte di dominio" type="textarea" wide placeholder="Una per riga" />
    </div>
    <p class="sec2">Storia e note</p>
    <div class="g">
      <FormField v-model="form.bg" field="bg" label="Background" type="textarea" wide placeholder="Origini, domande di background…" />
      <FormField v-model="form.leg" field="leg" label="Legami" type="textarea" wide placeholder="Con gli altri PG" />
      <FormField v-model="form.note" field="note" label="Note del GM" type="textarea" wide placeholder="Segreti, agganci per la trama…" />
    </div>
    <p class="sec2">Gruppo</p>
    <div class="g">
      <label class="f">
        <span>Gruppo</span>
        <select v-model="form.gruppo" data-k="gruppo">
          <option value="">Senza gruppo</option>
          <option v-for="g in campaign.characterGroups" :key="g.id" :value="g.id">{{ g.nome }}</option>
        </select>
      </label>
    </div>
    <div class="acts" style="margin-top: 14px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button class="pri" data-pgsave="1" :disabled="saving" @click="save">Salva</button>
    </div>
    <p id="eqSt" class="st">{{ status }}</p>
  </div>
</template>
