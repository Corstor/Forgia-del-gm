<script setup>
/**
 * Window to create or edit a group (title and description) of the Equipaggiamento or of the Carte di dominio tab.
 * The two kinds of group are the same except for the texts and for what they hold (`items` or `cards`).
 */
import { onMounted, ref } from 'vue';
import { useUiStore } from '../../stores/ui.js';
import { useDomainsStore, useEquipmentStore } from '../../stores/collections.js';
import { newId } from '../../domain/cards.js';

const props = defineProps({
  /** 'equip' (Equipaggiamento) or 'domini' (Carte di dominio). */
  kind: { type: String, required: true },
  /** The group to edit, or null for a new one. */
  group: { type: Object, default: null },
  /** Called with the id of the saved group. */
  onSaved: { type: Function, default: () => {} },
});

const ui = useUiStore();
const store = props.kind === 'equip' ? useEquipmentStore() : useDomainsStore();
const TEXTS = {
  equip: { contents: 'items', title: 'Es. Mercato di Valdora, Bottino della cripta', desc: 'Località, momento della campagna, chi vende…' },
  domini: { contents: 'cards', title: 'Es. Carte di Alarian, Grimorio di Kaela', desc: 'Per chi sono, da dove vengono, quando si sbloccano…' },
}[props.kind];

const name = ref(props.group?.nome || '');
const description = ref(props.group?.desc || '');
const status = ref('');
const saving = ref(false);
const nameInput = ref(null);
onMounted(() => setTimeout(() => nameInput.value?.focus(), 30));

async function save() {
  const nome = name.value.trim();
  if (!nome) { status.value = 'Dai un titolo al gruppo'; return; }
  saving.value = true;
  try {
    const group = props.group
      ? { ...JSON.parse(JSON.stringify(props.group)), nome, desc: description.value.trim() }
      : { id: newId(), nome, desc: description.value.trim(), [TEXTS.contents]: [] };
    await store.save(group);
    props.onSaved(group.id);
    ui.closeSheet();
  } catch (err) {
    saving.value = false;
    status.value = err?.code === 'quota_exceeded' ? 'Spazio esaurito: elimina qualcosa' : 'Salvataggio non riuscito, riprova';
  }
}
</script>

<template>
  <div class="bal">
    <h3>{{ group ? 'Modifica gruppo' : 'Nuovo gruppo' }}</h3>
    <div class="g">
      <label class="f w"><span>Titolo</span><input ref="nameInput" v-model="name" data-ef="nome" :placeholder="TEXTS.title"></label>
      <label class="f w"><span>Descrizione</span><textarea v-model="description" data-ef="desc" :placeholder="TEXTS.desc"></textarea></label>
    </div>
    <div class="acts" style="margin-top: 12px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button class="pri" data-gsave="1" :disabled="saving" @click="save">Salva</button>
    </div>
    <p id="eqSt" class="st">{{ status }}</p>
  </div>
</template>
