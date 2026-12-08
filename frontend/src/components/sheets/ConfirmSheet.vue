<script setup>
/**
 * A question with buttons, used to ask before doing something that cannot be undone or that would lose work.
 *
 * `message` is a list of parts: a string is shown as it is, `{ name: 'X' }` is shown in bold between « ».
 * Each button is `{ label, variant?, run? }`: `variant` is '', 'pri', 'dan' or 'danger-pri'; `run` is called when
 * the button is pressed. A button without `run` only closes the window.
 */
import { useUiStore } from '../../stores/ui.js';

defineProps({
  title: { type: String, required: true },
  message: { type: Array, default: () => [] },
  /** A smaller grey paragraph under the message. */
  note: { type: String, default: '' },
  buttons: { type: Array, required: true },
});

const ui = useUiStore();
const CLASSES = { '': '', pri: 'pri', dan: 'dan', 'danger-pri': 'pri dangerbtn' };

function press(button) {
  if (button.run) button.run();
  else ui.closeSheet();
}
</script>

<template>
  <div class="bal">
    <h3>{{ title }}</h3>
    <p>
      <template v-for="(part, i) in message" :key="i"><b v-if="typeof part === 'object'">«{{ part.name }}»</b><template v-else>{{ part }}</template></template>
    </p>
    <p v-if="note" class="ref">{{ note }}</p>
    <div class="acts">
      <button v-for="button in buttons" :key="button.label" :class="CLASSES[button.variant || '']" @click="press(button)">{{ button.label }}</button>
    </div>
  </div>
</template>
