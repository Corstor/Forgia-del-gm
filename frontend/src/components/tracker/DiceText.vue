<script setup>
/** A text in which every dice expression ("2d8+3") is a button that rolls it and writes the result in the log. */
import { splitDice } from '../../domain/combat.js';
import { useTrackerStore } from '../../stores/tracker.js';

defineProps({
  text: { type: String, default: '' },
  /** Who is rolling, shown before the result in the log (e.g. "Goblin · Colpo basso"). */
  context: { type: String, default: '' },
  /** Id of the combatant that shows the result under its card, if any. */
  cid: { type: String, default: '' },
});

const tracker = useTrackerStore();
</script>

<template>
  <template v-for="(line, lineIndex) in String(text ?? '').split('\n')" :key="lineIndex"><br v-if="lineIndex"><template v-for="(part, i) in splitDice(line)" :key="i"><button v-if="part.dice" type="button" class="dlink" :title="`Tira ${part.dice}`" @click="tracker.rollFromText(part.dice, context, cid)">🎲 {{ part.label }}</button><template v-else>{{ part.text }}</template></template></template>
</template>
