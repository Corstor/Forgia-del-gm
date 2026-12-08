<script setup>
/**
 * Personaggi: the player characters, in groups (e.g. one per table or campaign). Each character opens as a card;
 * the search looks at every field and at the name of the group.
 */
import { computed, ref } from 'vue';
import { characterSummary } from '../domain/characters.js';
import { byName } from '../domain/cards.js';
import { useUiStore } from '../stores/ui.js';
import { useCampaignStore } from '../stores/campaign.js';
import { useCharactersStore } from '../stores/collections.js';
import { useOpenState } from '../composables/useOpenState.js';
import ConfirmSheet from '../components/sheets/ConfirmSheet.vue';
import CharacterGroupSheet from '../components/compendium/CharacterGroupSheet.vue';
import CharacterForm from '../components/compendium/CharacterForm.vue';
import CharacterSheet from '../components/compendium/CharacterSheet.vue';

const ui = useUiStore();
const campaign = useCampaignStore();
const characters = useCharactersStore();
const { isOpen, setOpen } = useOpenState('forgia-pgopen');

const query = ref('');
const q = computed(() => query.value.trim().toLowerCase());

/** Name of the group of a character, if the group exists. */
const groupName = (id) => campaign.characterGroups.find((g) => g.id === id)?.nome;
const matches = (c) => !q.value || (JSON.stringify(c) + ' ' + (groupName(c.gruppo) || '')).toLowerCase().includes(q.value);

/** The sections to show: one per group, then "Senza gruppo" for characters whose group does not exist. */
const sections = computed(() => {
  const groups = campaign.characterGroups.slice().sort(byName);
  const all = [
    ...groups.map((group) => ({ group, key: group.id, list: characters.items.filter((c) => c.gruppo === group.id) })),
    { group: null, key: '__none', list: characters.items.filter((c) => !groupName(c.gruppo)) },
  ];
  return all
    .map((s) => ({ ...s, shown: s.list.filter(matches), groupMatches: !!q.value && !!s.group && ((s.group.nome || '') + ' ' + (s.group.desc || '')).toLowerCase().includes(q.value) }))
    .filter((s) => (s.group ? !q.value || s.shown.length || s.groupMatches : s.list.length && (!q.value || s.shown.length)))
    .map((s) => ({ ...s, cards: (q.value && !s.groupMatches ? s.shown : s.list).slice().sort(byName) }));
});

const opened = (key) => (q.value ? true : isOpen(key, true));
const remember = (key, event) => { if (!q.value) setOpen(key, event.target.open); };

const openGroupForm = (group = null) => ui.openSheet(CharacterGroupSheet, { group, onSaved: (id) => setOpen(id, true) });
const openCharacterForm = (character = null, groupId = '') =>
  ui.openSheet(CharacterForm, { character, groupId, onSaved: (id) => { if (id) setOpen(id, true); } }, { wide: true });
const openCharacter = (character) => ui.openSheet(CharacterSheet, { characterId: character.id }, { wide: true });

function askDeleteGroup(group) {
  const n = characters.items.filter((c) => c.gruppo === group.id).length;
  const what = n === 1 ? ' e il suo personaggio verranno eliminati' : n ? ` e i suoi ${n} personaggi verranno eliminati` : ' verrà eliminato';
  ui.openSheet(ConfirmSheet, {
    title: 'Eliminare il gruppo?',
    message: ['Il gruppo ', { name: group.nome }, `${what} su tutti i dispositivi. Non si può annullare.`],
    buttons: [{ label: 'Annulla' }, {
      label: 'Elimina gruppo', variant: 'danger-pri',
      run: async () => {
        for (const c of characters.items.filter((x) => x.gruppo === group.id)) {
          try { await characters.remove(c.id); } catch { /* a character that cannot be deleted stays, without a group */ }
        }
        campaign.characterGroups = campaign.characterGroups.filter((g) => g.id !== group.id);
        await campaign.saveCharacterGroups();
        ui.closeSheet();
      },
    }],
  });
}

function askDeleteCharacter(character) {
  ui.openSheet(ConfirmSheet, {
    title: 'Eliminare il personaggio?',
    message: ['La scheda di ', { name: character.nome }, ' verrà eliminata su tutti i dispositivi. Non si può annullare.'],
    buttons: [{ label: 'Annulla' }, { label: 'Elimina', variant: 'danger-pri', run: async () => { try { await characters.remove(character.id); } catch { /* keep it */ } ui.closeSheet(); } }],
  });
}
</script>

<template>
  <section id="v-personaggi" class="view on">
    <div class="bar">
      <h2>Personaggi</h2>
      <button class="pri" data-pgg="gnew" @click="openGroupForm()">+ Nuovo gruppo</button>
      <button data-act="pgNew" @click="openCharacterForm()">+ Nuovo personaggio</button>
    </div>
    <input id="pgQ" v-model="query" type="search" placeholder="Cerca per nome, giocatore, classe, gruppo…" autocomplete="off" style="margin-bottom: 16px">
    <div id="pgList">
      <div v-if="!characters.items.length && !campaign.characterGroups.length" class="empty">Nessun personaggio ancora. Crea un gruppo (es. «Gruppo del martedì») con «+ Nuovo gruppo», poi aggiungi i PG.</div>
      <div v-else-if="!sections.length" class="empty">Nessun personaggio corrisponde alla ricerca.</div>
      <template v-else>
        <details v-for="s in sections" :key="s.key" class="grp" :open="opened(s.key)" @toggle="remember(s.key, $event)">
          <summary>
            <div>
              <b>{{ s.group ? s.group.nome : 'Senza gruppo' }}</b><span class="acount">{{ s.list.length }}</span>
              <p v-if="s.group && s.group.desc" class="s">{{ s.group.desc }}</p>
            </div>
          </summary>
          <div v-if="s.group" class="grpacts">
            <button class="pri" data-pgg="pnew" @click="openCharacterForm(null, s.group.id)">+ Personaggio</button>
            <button data-pgg="gedit" @click="openGroupForm(s.group)">Modifica gruppo</button>
            <button class="dan" data-pgg="gdel" @click="askDeleteGroup(s.group)">Elimina gruppo</button>
          </div>
          <div v-if="s.cards.length" class="grid">
            <div v-for="c in s.cards" :key="c.id" class="tile">
              <button class="tmain" data-pgopen="1" @click="openCharacter(c)">
                <span class="k">{{ c.giocatore ? 'Giocatore: ' + c.giocatore : 'Personaggio' }}</span>
                <b>{{ c.nome || 'Senza nome' }}</b>
                <span class="s">{{ characterSummary(c) }}</span>
                <span class="s">{{ [c.asc, c.comu].filter(Boolean).join(' · ') }}</span>
              </button>
              <div class="tacts">
                <button class="tedit" data-pgedit="1" @click="openCharacterForm(c)">Modifica</button>
                <button class="tedit tdel" data-pgdel="1" :aria-label="`Elimina ${c.nome || 'personaggio'}`" @click="askDeleteCharacter(c)">Elimina</button>
              </div>
            </div>
          </div>
          <p v-else class="s" style="margin: 4px 0 10px">Nessun personaggio in questo gruppo: usa «+ Personaggio».</p>
        </details>
      </template>
    </div>
  </section>
</template>
