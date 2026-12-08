<script setup>
/**
 * The pop-up window of the app. It shows the component that `ui.openSheet` was given,
 * and closes on a click on the dark background or on the Escape key (handled in App.vue).
 */
import { useUiStore } from '../stores/ui.js';

const ui = useUiStore();
</script>

<template>
  <div class="sheet" :class="{ on: !!ui.sheet }" @click.self="ui.closeSheet()">
    <div v-if="ui.sheet" id="sheetIn" :class="{ wide: ui.sheet.wide }">
      <component :is="ui.sheet.component" v-bind="ui.sheet.props" />
    </div>
  </div>
</template>
