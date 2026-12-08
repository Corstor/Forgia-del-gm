<script setup>
/**
 * Carte di dominio: groups of domain cards (e.g. "Carte di Alarian" or the cards of a PC), each split by domain
 * and sorted by level. Each card can be edited from a window; the search looks at every field.
 */
import { computed, ref } from 'vue';
import { colorOf, domainCardMatches, domainOf, groupByDomain } from '../domain/domains.js';
import { byName } from '../domain/cards.js';
import { useUiStore } from '../stores/ui.js';
import { useDomainsStore } from '../stores/collections.js';
import { useOpenState } from '../composables/useOpenState.js';
import ConfirmSheet from '../components/sheets/ConfirmSheet.vue';
import GroupSheet from '../components/compendium/GroupSheet.vue';
import DomainCardSheet from '../components/compendium/DomainCardSheet.vue';
import MultilineText from '../components/MultilineText.vue';

const ui = useUiStore();
const domains = useDomainsStore();
const { isOpen, setOpen } = useOpenState('forgia-dmopen');

const query = ref('');
const q = computed(() => query.value.trim().toLowerCase());

/** The groups to show, each with its cards split by domain. With a search, only matching cards (or all of a group whose title matches). */
const visible = computed(() => domains.items.slice().sort(byName)
  .map((group) => {
    const groupMatches = !!q.value && ((group.nome || '') + ' ' + (group.desc || '')).toLowerCase().includes(q.value);
    const cards = (group.cards || []).filter((c) => !q.value || groupMatches || domainCardMatches(c, q.value));
    return { group, groupMatches, cards, sections: groupByDomain(cards) };
  })
  .filter((x) => !q.value || x.cards.length || x.groupMatches));

const opened = (key) => (q.value ? true : isOpen(key, true));
const remember = (key, event) => { if (!q.value) setOpen(key, event.target.open); };

const openGroupForm = (group = null) => ui.openSheet(GroupSheet, { kind: 'domini', group, onSaved: (id) => setOpen(id, true) });
const openCardForm = (group, card = null, domain = '') =>
  ui.openSheet(DomainCardSheet, { groupId: group.id, card, domain, onSaved: (name) => setOpen(`${group.id}:${name}`, true) });

function askDeleteGroup(group) {
  ui.openSheet(ConfirmSheet, {
    title: 'Eliminare il gruppo?',
    message: ['Il gruppo ', { name: group.nome }, ` e le sue ${(group.cards || []).length} carte verranno eliminati su tutti i dispositivi. Non si può annullare.`],
    buttons: [{ label: 'Annulla' }, { label: 'Elimina gruppo', variant: 'danger-pri', run: async () => { await domains.remove(group.id); ui.closeSheet(); } }],
  });
}

function askDeleteCard(group, card) {
  ui.openSheet(ConfirmSheet, {
    title: 'Eliminare la carta?',
    message: [{ name: card.nome }, ` verrà tolta dal gruppo «${group.nome}».`],
    buttons: [{ label: 'Annulla' }, {
      label: 'Elimina', variant: 'danger-pri',
      run: async () => {
        const updated = JSON.parse(JSON.stringify(group));
        updated.cards = (updated.cards || []).filter((x) => x.id !== card.id);
        await domains.save(updated);
        ui.closeSheet();
      },
    }],
  });
}
</script>

<template>
  <section id="v-domini" class="view on">
    <div class="bar">
      <h2>Carte di dominio</h2>
      <button class="pri" data-dmact="gnew" @click="openGroupForm()">+ Nuovo gruppo</button>
    </div>
    <input id="dmQ" v-model="query" type="search" placeholder="Cerca per nome, dominio, effetto…" autocomplete="off" style="margin-bottom: 16px">
    <div id="dmList">
      <div v-if="!domains.items.length" class="empty">Nessun gruppo ancora. Crea il primo con «+ Nuovo gruppo»: ad esempio «Carte di Alarian» o le carte di un PG.</div>
      <div v-else-if="!visible.length" class="empty">Nessuna carta corrisponde alla ricerca.</div>
      <template v-else>
        <details v-for="{ group, sections } in visible" :key="group.id" class="grp" :open="opened(group.id)" @toggle="remember(group.id, $event)">
          <summary>
            <div>
              <b>{{ group.nome || 'Senza titolo' }}</b><span class="acount">{{ (group.cards || []).length }}</span>
              <p v-if="group.desc" class="s">{{ group.desc }}</p>
            </div>
          </summary>
          <div class="grpacts">
            <button class="pri" data-dmact="cnew" @click="openCardForm(group)">+ Carta di dominio</button>
            <button data-dmact="gedit" @click="openGroupForm(group)">Modifica gruppo</button>
            <button class="dan" data-dmact="gdel" @click="askDeleteGroup(group)">Elimina gruppo</button>
          </div>
          <template v-if="sections.length">
            <details v-for="section in sections" :key="section.domain" class="ecat" :open="opened(`${group.id}:${section.domain}`)" @toggle="remember(`${group.id}:${section.domain}`, $event)">
              <summary>
                <span class="ddot" :style="{ background: section.color }"></span>{{ section.domain }} <span class="acount">{{ section.cards.length }}</span>
                <button class="eqadd" data-dmact="cnew" :aria-label="`Aggiungi carta ${section.domain}`" @click.prevent="openCardForm(group, null, section.domain)">+ Carta</button>
              </summary>
              <div class="dgrid">
                <div v-for="card in section.cards" :key="card.id" class="dcard" :style="{ '--dc': colorOf(card) }">
                  <div class="dtop">
                    <span class="dlv" title="Livello">{{ card.liv || '—' }}</span>
                    <span class="ddom">{{ domainOf(card) }}</span>
                    <span class="drc" title="Costo di richiamo">⚡ {{ card.rc === '' || card.rc == null ? '—' : card.rc }}</span>
                  </div>
                  <div class="dtype">{{ card.tipo || 'Carta' }}</div>
                  <b class="dname">{{ card.nome || 'Senza nome' }}</b>
                  <p v-if="card.eff"><MultilineText :text="card.eff" /></p>
                  <p v-if="card.desc" class="it"><MultilineText :text="card.desc" /></p>
                  <div class="eqb">
                    <button data-dmact="cedit" @click="openCardForm(group, card)">Modifica</button>
                    <button class="dan" data-dmact="cdel" :aria-label="`Elimina ${card.nome || 'carta'}`" @click="askDeleteCard(group, card)">✕</button>
                  </div>
                </div>
              </div>
            </details>
          </template>
          <p v-else class="s" style="margin: 4px 0 10px">Nessuna carta in questo gruppo: usa «+ Carta di dominio».</p>
        </details>
      </template>
    </div>
  </section>
</template>
