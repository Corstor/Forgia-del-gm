<script setup>
/**
 * Equipaggiamento: groups (a place, a phase of the campaign) holding weapons, armor, provisions, treasures and
 * magic items. Each item can be edited from a window; the search looks at every field.
 */
import { computed, ref } from 'vue';
import { EQUIPMENT_CATEGORIES } from '../domain/equipment.js';
import { equipmentLine, equipmentText, itemMatches } from '../domain/equipment.js';
import { byName } from '../domain/cards.js';
import { useUiStore } from '../stores/ui.js';
import { useEquipmentStore } from '../stores/collections.js';
import { useOpenState } from '../composables/useOpenState.js';
import ConfirmSheet from '../components/sheets/ConfirmSheet.vue';
import GroupSheet from '../components/compendium/GroupSheet.vue';
import EquipmentItemSheet from '../components/compendium/EquipmentItemSheet.vue';

const ui = useUiStore();
const equipment = useEquipmentStore();
const { isOpen, setOpen } = useOpenState('forgia-eqopen');

const query = ref('');
const q = computed(() => query.value.trim().toLowerCase());

/** The groups to show: all of them, or only those with something that matches the search. */
const visible = computed(() => equipment.items.slice().sort(byName)
  .map((group) => ({
    group,
    matching: (group.items || []).filter((o) => itemMatches(o, q.value)),
    groupMatches: !!q.value && ((group.nome || '') + ' ' + (group.desc || '')).toLowerCase().includes(q.value),
  }))
  .filter((x) => !q.value || x.matching.length || x.groupMatches)
  .map(({ group, matching, groupMatches }) => ({ group, items: q.value && !groupMatches ? matching : group.items || [] })));

/** The items of a group that belong to a category. */
const inCategory = (items, category) => items.filter((o) => o.cat === category);

const opened = (key, fallback) => (q.value ? true : isOpen(key, fallback));
/** A group or category is remembered as open or closed only when not searching (a search opens everything). */
const remember = (key, event) => { if (!q.value) setOpen(key, event.target.open); };

const openGroupForm = (group = null) => ui.openSheet(GroupSheet, { kind: 'equip', group, onSaved: (id) => setOpen(id, true) });
const openItemForm = (group, category, item = null) =>
  ui.openSheet(EquipmentItemSheet, { groupId: group.id, category, item, onSaved: () => setOpen(`${group.id}:${category}`, true) });

function askDeleteGroup(group) {
  ui.openSheet(ConfirmSheet, {
    title: 'Eliminare il gruppo?',
    message: ['Il gruppo ', { name: group.nome }, ` e i suoi ${(group.items || []).length} oggetti verranno eliminati su tutti i dispositivi. Non si può annullare.`],
    buttons: [{ label: 'Annulla' }, { label: 'Elimina gruppo', variant: 'danger-pri', run: async () => { await equipment.remove(group.id); ui.closeSheet(); } }],
  });
}

function askDeleteItem(group, item) {
  ui.openSheet(ConfirmSheet, {
    title: "Eliminare l'oggetto?",
    message: [{ name: item.nome }, ` verrà tolto dal gruppo «${group.nome}».`],
    buttons: [{ label: 'Annulla' }, {
      label: 'Elimina', variant: 'danger-pri',
      run: async () => {
        const updated = JSON.parse(JSON.stringify(group));
        updated.items = (updated.items || []).filter((x) => x.id !== item.id);
        await equipment.save(updated);
        ui.closeSheet();
      },
    }],
  });
}
</script>

<template>
  <section id="v-equipaggiamento" class="view on">
    <div class="bar">
      <h2>Equipaggiamento</h2>
      <button class="pri" data-eqact="gnew" @click="openGroupForm()">+ Nuovo gruppo</button>
    </div>
    <input id="eqQ" v-model="query" type="search" placeholder="Cerca un oggetto, un gruppo, una caratteristica…" autocomplete="off" style="margin-bottom: 16px">
    <div id="eqList">
      <div v-if="!equipment.items.length" class="empty">Nessun gruppo ancora. Crea il primo con «+ Nuovo gruppo»: ad esempio una località («Mercato di Valdora») o una fase della campagna.</div>
      <div v-else-if="!visible.length" class="empty">Nessun oggetto corrisponde alla ricerca.</div>
      <template v-else>
      <details v-for="{ group, items } in visible" :key="group.id" class="grp" :open="opened(group.id, true)" @toggle="remember(group.id, $event)">
        <summary>
          <div>
            <b>{{ group.nome || 'Senza titolo' }}</b><span class="acount">{{ (group.items || []).length }}</span>
            <p v-if="group.desc" class="s">{{ group.desc }}</p>
          </div>
        </summary>
        <div class="grpacts">
          <button data-eqact="gedit" @click="openGroupForm(group)">Modifica gruppo</button>
          <button class="dan" data-eqact="gdel" @click="askDeleteGroup(group)">Elimina gruppo</button>
        </div>
        <template v-for="category in EQUIPMENT_CATEGORIES" :key="category.id">
          <details v-if="!q || inCategory(items, category.id).length" class="ecat" :open="opened(`${group.id}:${category.id}`, inCategory(items, category.id).length > 0)" @toggle="remember(`${group.id}:${category.id}`, $event)">
            <summary>
              {{ category.plural }} <span class="acount">{{ inCategory(items, category.id).length }}</span>
              <button class="eqadd" data-eqact="inew" :aria-label="`Aggiungi ${category.singular.toLowerCase()}`" @click.prevent="openItemForm(group, category.id)">+ {{ category.singular }}</button>
            </summary>
            <div v-for="item in inCategory(items, category.id)" :key="item.id" class="eqi">
              <div>
                <b>{{ item.nome || 'Senza nome' }}</b>
                <p v-if="equipmentLine(item)" class="s">{{ equipmentLine(item) }}</p>
                <p v-if="equipmentText(item)">{{ equipmentText(item) }}</p>
                <p v-if="item.desc" class="it">{{ item.desc }}</p>
              </div>
              <div class="eqb">
                <button data-eqact="iedit" @click="openItemForm(group, item.cat, item)">Modifica</button>
                <button class="dan" data-eqact="idel" :aria-label="`Elimina ${item.nome || 'oggetto'}`" @click="askDeleteItem(group, item)">✕</button>
              </div>
            </div>
            <p v-if="!inCategory(items, category.id).length" class="s" style="margin: 0 0 8px">Nessun oggetto: usa il pulsante qui sopra.</p>
          </details>
        </template>
      </details>
      </template>
    </div>
  </section>
</template>
