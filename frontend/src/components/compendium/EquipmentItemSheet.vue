<script setup>
/** Window to create or edit an item of a group of the Equipaggiamento tab. The fields depend on the category. */
import { onMounted, reactive, ref } from 'vue';
import { EQUIPMENT_CATEGORY } from '../../domain/equipment.js';
import { newId } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useEquipmentStore } from '../../stores/collections.js';

const props = defineProps({
  /** Id of the group the item belongs to. */
  groupId: { type: String, required: true },
  /** Category of the item (key of EQUIPMENT_CATEGORY). */
  category: { type: String, required: true },
  /** The item to edit, or null for a new one. */
  item: { type: Object, default: null },
  onSaved: { type: Function, default: () => {} },
});

const ui = useUiStore();
const equipment = useEquipmentStore();

const category = EQUIPMENT_CATEGORY[props.category];
const group = equipment.find(props.groupId);

// One text per field, as typed. Saved trimmed, empty ones included, like every item saved so far.
const form = reactive(Object.fromEntries(category.fields.map((f) => [f.key, props.item?.[f.key] ?? ''])));
const status = ref('');
const saving = ref(false);
const first = ref(null);
onMounted(() => setTimeout(() => first.value?.querySelector('[data-ef=nome]')?.focus(), 30));

async function save() {
  const values = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v).trim()]));
  if (!values.nome) { status.value = "Dai un nome all'oggetto"; return; }
  saving.value = true;
  try {
    const updated = JSON.parse(JSON.stringify(group));
    updated.items = updated.items || [];
    if (props.item) {
      const index = updated.items.findIndex((x) => x.id === props.item.id);
      if (index >= 0) updated.items[index] = { ...updated.items[index], ...values, cat: props.category };
    } else {
      updated.items.push({ id: newId(), cat: props.category, ...values });
    }
    await equipment.save(updated);
    props.onSaved();
    ui.closeSheet();
  } catch (err) {
    saving.value = false;
    status.value = err?.code === 'quota_exceeded' ? 'Spazio esaurito: elimina qualcosa' : 'Salvataggio non riuscito, riprova';
  }
}
</script>

<template>
  <div class="bal">
    <h3>{{ item ? 'Modifica' : 'Nuovo' }}: {{ category.singular.toLowerCase() }}</h3>
    <p class="st">Gruppo: {{ group.nome }}</p>
    <div ref="first" class="g">
      <label v-for="field in category.fields" :key="field.key" class="f" :class="{ w: field.type === 'area' || field.key === 'nome' }">
        <span>{{ field.label }}</span>
        <select v-if="field.type === 'tier'" v-model="form[field.key]" :data-ef="field.key">
          <option value="">—</option>
          <option v-for="n in [1, 2, 3, 4]" :key="n" :value="String(n)">Tier {{ n }}</option>
        </select>
        <select v-else-if="field.type === 'sel'" v-model="form[field.key]" :data-ef="field.key">
          <option value="">—</option>
          <option v-for="option in field.options" :key="option">{{ option }}</option>
        </select>
        <textarea v-else-if="field.type === 'area'" v-model="form[field.key]" :data-ef="field.key" :placeholder="field.placeholder || ''"></textarea>
        <input v-else v-model="form[field.key]" :data-ef="field.key" :type="field.type === 'num' ? 'number' : 'text'" :inputmode="field.type === 'num' ? 'numeric' : null" :placeholder="field.placeholder || ''">
      </label>
    </div>
    <div class="acts" style="margin-top: 12px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button class="pri" data-eqact="isave" :disabled="saving" @click="save">Salva</button>
    </div>
    <p id="eqSt" class="st">{{ status }}</p>
  </div>
</template>
