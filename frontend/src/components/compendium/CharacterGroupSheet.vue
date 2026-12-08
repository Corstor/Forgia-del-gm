<script setup>
/** Window to create or edit a group of player characters (e.g. "Gruppo del martedì"). */
import { onMounted, ref } from 'vue';
import { newId } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';

const props = defineProps({
  /** The group to edit, or null for a new one. */
  group: { type: Object, default: null },
  /** Called with the id of the saved group. */
  onSaved: { type: Function, default: () => {} },
});

const ui = useUiStore();
const campaign = useCampaignStore();

const name = ref(props.group?.nome || '');
const description = ref(props.group?.desc || '');
const status = ref('');
const nameInput = ref(null);
onMounted(() => setTimeout(() => nameInput.value?.focus(), 30));

async function save() {
  const nome = name.value.trim();
  if (!nome) { status.value = 'Dai un titolo al gruppo'; return; }
  const desc = description.value.trim();
  let id = props.group?.id;
  if (props.group) {
    const group = campaign.characterGroups.find((g) => g.id === id);
    group.nome = nome;
    group.desc = desc;
  } else {
    id = newId();
    campaign.characterGroups.push({ id, nome, desc });
  }
  await campaign.saveCharacterGroups();
  props.onSaved(id);
  ui.closeSheet();
}
</script>

<template>
  <div class="bal">
    <h3>{{ group ? 'Modifica gruppo' : 'Nuovo gruppo' }}</h3>
    <div class="g">
      <label class="f w"><span>Titolo</span><input ref="nameInput" v-model="name" data-ef="nome" placeholder="Es. Gruppo del martedì, One-shot di Natale"></label>
      <label class="f w"><span>Descrizione</span><textarea v-model="description" data-ef="desc" placeholder="Giocatori, campagna, quando giocate…"></textarea></label>
    </div>
    <div class="acts" style="margin-top: 12px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button class="pri" data-pgg="gsave" @click="save">Salva</button>
    </div>
    <p id="eqSt" class="st">{{ status }}</p>
  </div>
</template>
