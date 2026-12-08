<script setup>
/**
 * A list of rows that can be added and removed (features, goals, countdowns, bonds, log entries).
 * The rows are edited in place; the parent is told about every change with `edited`, which is
 * where rules like "choosing Fear as the cost fills the Fear amount" are applied.
 */
defineProps({
  /** The rows (plain objects) of the list. Edited in place. */
  rows: { type: Array, required: true },
  /**
   * The fields of a row, in order: `{ key, label, type, options?, placeholder? }`.
   * `type` is 'text' (default), 'num', 'chk' (checkbox), 'sel' (uses `options`) or 'area'.
   */
  columns: { type: Array, required: true },
  /** Text of the button that adds a row, after the "+". */
  addLabel: { type: String, required: true },
});
const emit = defineEmits(['add', 'remove', 'edited']);

function edit(row, column, event) {
  row[column.key] = column.type === 'chk' ? event.target.checked : event.target.value;
  emit('edited', row, column.key);
}
</script>

<template>
  <div v-for="(row, i) in rows" :key="i" class="lrow">
    <div class="lcols">
      <template v-for="column in columns" :key="column.key">
        <label v-if="column.type === 'chk'" class="chk">
          <input type="checkbox" :checked="!!row[column.key]" @change="edit(row, column, $event)">{{ column.label }}
        </label>
        <label v-else class="f" :class="{ w: column.type === 'area' }">
          <span>{{ column.label }}</span>
          <input v-if="column.type === 'num'" type="number" inputmode="numeric" min="0" :value="row[column.key] ?? ''" :placeholder="column.placeholder || ''" @input="edit(row, column, $event)">
          <select v-else-if="column.type === 'sel'" :value="row[column.key] ?? ''" @change="edit(row, column, $event)">
            <option v-for="option in column.options" :key="option" :selected="option === row[column.key]">{{ option }}</option>
          </select>
          <textarea v-else-if="column.type === 'area'" :value="row[column.key] ?? ''" :placeholder="column.placeholder || ''" @input="edit(row, column, $event)"></textarea>
          <input v-else :value="row[column.key] ?? ''" :placeholder="column.placeholder || ''" @input="edit(row, column, $event)">
        </label>
      </template>
    </div>
    <button type="button" class="x" aria-label="Rimuovi riga" @click="emit('remove', i)">✕</button>
  </div>
  <button type="button" @click="emit('add')">+ {{ addLabel }}</button>
</template>
