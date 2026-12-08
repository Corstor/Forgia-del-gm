<script setup>
/** The window that shows a player character like a card, with a button to edit it. */
import { computed } from 'vue';
import { CHARACTER_TEXT_SECTIONS, TRAITS_OF_CHARACTER, classOf, orDash, signedTrait, tierOfLevel } from '../../domain/characters.js';
import { useUiStore } from '../../stores/ui.js';
import { useCampaignStore } from '../../stores/campaign.js';
import { useCharactersStore } from '../../stores/collections.js';
import MultilineText from '../MultilineText.vue';
import CharacterForm from './CharacterForm.vue';

const props = defineProps({ characterId: { type: String, required: true } });

const ui = useUiStore();
const campaign = useCampaignStore();
const characters = useCharactersStore();

const character = computed(() => characters.find(props.characterId));
const groupName = computed(() => campaign.characterGroups.find((g) => g.id === character.value?.gruppo)?.nome);
const subtitle = computed(() => {
  const c = character.value;
  return [classOf(c), c.sotto, c.liv && `Livello ${c.liv} · Tier ${tierOfLevel(c.liv)}`].filter(Boolean).join(' · ');
});
const stats = computed(() => {
  const c = character.value;
  return [
    ['Evasione', orDash(c.eva)], ['Armatura', orDash(c.arm)], ['Soglie', (c.mag || '—') + '/' + (c.gra || '—')], ['PF', orDash(c.pf)],
    ['Stress', orDash(c.stress)], ['Speranza', orDash(c.hope)], ['Competenza', orDash(c.prof)],
  ];
});
const texts = computed(() => CHARACTER_TEXT_SECTIONS.map(([title, key]) => [title, character.value[key]]).filter(([, value]) => value));

const edit = () => ui.openSheet(CharacterForm, { character: character.value }, { wide: true });
</script>

<template>
  <template v-if="character">
    <div class="acts">
      <button @click="ui.closeSheet()">← Indietro</button>
      <button data-pgedit="1" @click="edit">Modifica</button>
      <span v-if="groupName" class="fold" style="font-size: 14px; padding: 4px 12px">{{ groupName }}</span>
    </div>
    <article class="card">
      <header>
        <h3>{{ character.nome || 'Senza nome' }}</h3>
        <p>{{ subtitle }}<template v-if="character.giocatore"> · giocato da {{ character.giocatore }}</template></p>
      </header>
      <div class="cb">
        <p v-if="character.asc || character.comu"><b>Ascendenza:</b> {{ character.asc || '—' }} · <b>Comunità:</b> {{ character.comu || '—' }}</p>
        <div class="stats st7"><div v-for="[label, value] in stats" :key="label"><b>{{ value }}</b><span>{{ label }}</span></div></div>
        <div class="stats st6"><div v-for="t in TRAITS_OF_CHARACTER" :key="t.key"><b>{{ signedTrait(character[t.key]) }}</b><span>{{ t.label }}</span></div></div>
        <template v-for="[title, value] in texts" :key="title"><p class="sec">{{ title }}</p><p><MultilineText :text="value" /></p></template>
      </div>
    </article>
  </template>
</template>
