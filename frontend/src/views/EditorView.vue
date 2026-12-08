<script setup>
/**
 * The editor of an adversary, environment or NPC: a form on one side, and on the other the card as it
 * will look and (adversaries, environments) how it compares with the SRD.
 * The card is kept as a draft while it is edited and is saved in the archive with "Salva".
 */
import { computed, ref, watch } from 'vue';
import { KIND } from '../domain/constants.js';
import { useEditorStore } from '../stores/editor.js';
import { useCardActions } from '../composables/useCardActions.js';
import CopyButton from '../components/CopyButton.vue';
import CardView from '../components/cards/CardView.vue';
import BalancePanel from '../components/BalancePanel.vue';
import OrganizationFields from '../components/forms/OrganizationFields.vue';
import AdversaryForm from '../components/forms/AdversaryForm.vue';
import EnvironmentForm from '../components/forms/EnvironmentForm.vue';
import NpcForm from '../components/forms/NpcForm.vue';

const props = defineProps({
  /** Kind of card edited: 'adv', 'env' or 'npc'. */
  kind: { type: String, required: true },
});

const editor = useEditorStore();
const { markdownOf } = useCardActions();

// Opening the view (or switching kind) loads the draft of that kind.
watch(() => props.kind, (kind) => editor.open(kind), { immediate: true });

const FORMS = { adv: AdversaryForm, env: EnvironmentForm, npc: NpcForm };

const card = computed(() => editor.current);
const title = computed(() => (card.value.id ? '' : 'Nuovo ') + KIND[props.kind] + (card.value.id && card.value.nome ? ' · ' + card.value.nome : ''));

/** A message about the last attempt to save; it goes away as soon as the card is edited again. */
const message = ref('');
watch(card, () => { message.value = ''; }, { deep: true });
const statusText = computed(() => message.value || (editor.isDirty ? 'Modifiche non salvate' : card.value.id ? "Salvata nell'archivio" : ''));

const saving = ref(false);
async function save() {
  if (!card.value.nome?.trim()) {
    document.querySelector('#form [data-k=nome]')?.focus();
    message.value = 'Dai un nome prima di salvare';
    return;
  }
  saving.value = true;
  const result = await editor.save();
  saving.value = false;
  if (!result.ok) message.value = result.reason === 'quota' ? 'Archivio pieno: elimina qualche scheda' : 'Salvataggio non riuscito, riprova';
}
</script>

<template>
  <section id="v-editor" class="view on">
    <div class="bar">
      <h2 id="edTitle">{{ title }}</h2>
      <span id="dirty" class="st">{{ statusText }}</span>
      <button data-act="new" @click="editor.clear()">Nuova</button>
      <CopyButton :get-text="() => markdownOf(card)" label="Copia markdown" />
      <button class="pri" data-act="save" :disabled="saving" @click="save">Salva</button>
    </div>
    <div class="ed">
      <form id="form" autocomplete="off" @submit.prevent>
        <OrganizationFields :card="card" mode="editor" />
        <component :is="FORMS[kind]" :card="card" />
      </form>
      <aside class="side">
        <div id="preview"><CardView :card="card" /></div>
        <div id="balance"><BalancePanel :card="card" /></div>
      </aside>
    </div>
  </section>
</template>
