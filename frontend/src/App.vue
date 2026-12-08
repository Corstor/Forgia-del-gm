<script setup>
/**
 * Root component: header, the current view, and the pop-up window.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';
import AppHeader from './components/AppHeader.vue';
import SheetHost from './components/SheetHost.vue';
import { useUiStore } from './stores/ui.js';

const ui = useUiStore();
const header = ref(null);
let observer = null;

/** The stylesheet needs the height of the sticky header (CSS variable --hh) to place the sticky side panels under it. */
function publishHeaderHeight() {
  const el = header.value?.$el;
  if (el) document.documentElement.style.setProperty('--hh', `${el.offsetHeight}px`);
}

const closeOnEscape = (e) => { if (e.key === 'Escape') ui.closeSheet(); };

onMounted(() => {
  publishHeaderHeight();
  observer = new ResizeObserver(publishHeaderHeight);
  observer.observe(header.value.$el);
  document.addEventListener('keydown', closeOnEscape);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  document.removeEventListener('keydown', closeOnEscape);
});
</script>

<template>
  <AppHeader ref="header" />
  <main class="band"><RouterView /></main>
  <SheetHost />
</template>
