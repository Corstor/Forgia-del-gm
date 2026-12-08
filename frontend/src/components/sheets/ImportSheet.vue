<script setup>
/** Preview of a backup file, with the choice of what to import. */
import { computed, ref } from 'vue';
import { describeImport, runImport } from '../../services/backup.js';
import { useUiStore } from '../../stores/ui.js';

const props = defineProps({ parsed: { type: Object, required: true } });
const ui = useUiStore();

const info = computed(() => describeImport(props.parsed));
const status = ref('');
const busy = ref(false);
const withReference = ref(false);

async function start(onlyNew) {
  busy.value = true;
  const { done, failed } = await runImport(props.parsed, { onlyNew, withReference: withReference.value },
    (n, total) => { status.value = `Importate ${n} di ${total}…`; });
  status.value = `Fatto: ${done} elementi importati${failed ? `, ${failed} non riuscite` : ''}.`;
}
</script>

<template>
  <div class="bal">
    <h3>Importa JSON</h3>
    <p>
      Trovate <b>{{ parsed.cards.length }}</b> schede: {{ info.countKind('adv') }} avversari, {{ info.countKind('env') }} ambienti,
      {{ info.countKind('npc') }} NPC, {{ info.countKind('enc') }} incontri.<template v-if="parsed.skipped"> {{ parsed.skipped }} elementi non riconosciuti verranno ignorati.</template>
      <template v-if="parsed.equipment.length"> Inoltre <b>{{ parsed.equipment.length }}</b> gruppi di equipaggiamento ({{ info.existing.equipment }} già presenti).</template>
      <template v-if="parsed.domains.length"> E <b>{{ parsed.domains.length }}</b> gruppi di carte di dominio ({{ info.existing.domains }} già presenti).</template>
      <template v-if="parsed.characters.length"> E <b>{{ parsed.characters.length }}</b> personaggi ({{ info.existing.characters }} già presenti).</template>
    </p>
    <p><b>{{ info.fresh }}</b> nuove · <b>{{ info.present }}</b> già presenti nell'archivio (stesso identificativo).</p>
    <label v-if="parsed.reference" class="chk" style="color: var(--ink)">
      <input v-model="withReference" type="checkbox" id="impRef">Sostituisci anche listino e note del Riferimento
    </label>
    <div class="acts" style="margin-top: 12px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button v-if="info.fresh && info.present" :disabled="busy" @click="start(true)">Importa solo le nuove ({{ info.fresh }})</button>
      <button class="pri" :disabled="busy" @click="start(false)">
        {{ info.present ? `Importa e aggiorna le esistenti (${info.total})` : `Importa (${info.total})` }}
      </button>
    </div>
    <p id="impSt" class="st">{{ status }}</p>
  </div>
</template>
