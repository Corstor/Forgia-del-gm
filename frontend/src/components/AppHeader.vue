<script setup>
/**
 * Top bar: title, version button, server status and the two levels of navigation
 * (the four sections, and the views of the current section).
 */
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { SECTIONS, sectionOf } from '../router/sections.js';
import { CHANGELOG, VERSION, formatDate } from '../domain/changelog.js';
import { useUiStore } from '../stores/ui.js';
import ChangelogSheet from './ChangelogSheet.vue';

const route = useRoute();
const ui = useUiStore();

/** The section of the current view. */
const currentSection = computed(() => sectionOf(String(route.name)));

/** Where each section link goes: the view visited last in that section, or its first view. */
const sectionTarget = (section) => ui.lastView[section.id] || section.views[0].path;

/** The views of the current section, shown as a second row only when there is more than one. */
const subViews = computed(() => (currentSection.value.views.length > 1 ? currentSection.value.views : []));

const versionDate = formatDate(CHANGELOG[0].date);
</script>

<template>
  <div class="top">
    <div class="brand">
      <h1>Forgia del GM</h1>
      <button
        id="ver" class="ver"
        :aria-label="`Versione ${VERSION}, aggiornata il ${versionDate}. Apri le novità`"
        @click="ui.openSheet(ChangelogSheet)"
      >v{{ VERSION }} · {{ versionDate }}</button>
      <small>Daggerheart · avversari, ambienti, NPC</small>
      <span id="sync">{{ ui.syncText }}</span>
    </div>
    <nav id="nav" aria-label="Sezioni">
      <a
        v-for="section in SECTIONS" :key="section.id"
        :href="`#/${sectionTarget(section)}`"
        :aria-current="section.id === currentSection.id ? 'page' : null"
      >{{ section.label }}</a>
    </nav>
    <nav id="subnav" aria-label="Sotto-sezioni">
      <a
        v-for="view in subViews" :key="view.path"
        :href="`#/${view.path}`"
        :aria-current="view.path === route.name ? 'page' : null"
      >{{ view.label }}</a>
    </nav>
  </div>
</template>
