<script setup>
/**
 * A labelled field of a form: a text box, a number box, a select or a text area.
 * Use it with `v-model`. With `numeric` the value is a number (an empty box gives '').
 */
import { computed } from 'vue';

const props = defineProps({
  label: { type: String, required: true },
  modelValue: { type: [String, Number, Boolean], default: '' },
  /** 'text', 'number', 'select' or 'textarea'. */
  type: { type: String, default: 'text' },
  /** For a select: the choices as [value, label]. */
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  /** The value is a number (also for a select). */
  numeric: { type: Boolean, default: false },
  /** Takes the whole row of the form grid. */
  wide: { type: Boolean, default: false },
  /** Takes two columns of the form grid. */
  span2: { type: Boolean, default: false },
  /** Name of the field in the card, written as `data-k` on the control (lets other code find it, e.g. to focus it). */
  field: { type: String, default: null },
});
const emit = defineEmits(['update:modelValue']);

const shown = computed(() => props.modelValue ?? '');

function update(event) {
  const raw = event.target.value;
  emit('update:modelValue', props.numeric ? (raw === '' ? '' : +raw) : raw);
}
</script>

<template>
  <label class="f" :class="{ w: wide, s2: span2 }">
    <span>{{ label }}</span>
    <select v-if="type === 'select'" :data-k="field" :value="shown" @change="update">
      <option v-for="[value, text] in options" :key="value" :value="value" :selected="String(value) === String(shown)">{{ text }}</option>
    </select>
    <textarea v-else-if="type === 'textarea'" :data-k="field" :value="shown" :placeholder="placeholder" @input="update"></textarea>
    <input v-else :data-k="field" :type="type === 'number' ? 'number' : 'text'" :inputmode="type === 'number' ? 'numeric' : null" :value="shown" :placeholder="placeholder" @input="update">
  </label>
</template>
