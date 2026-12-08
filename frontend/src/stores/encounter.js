/**
 * The encounter being prepared in the Incontro view. It is kept on this device (localStorage) until
 * the GM saves it in the archive, where it becomes a card of kind 'enc'.
 */
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { readLocal, writeLocal } from '../lib/localStore.js';
import { plain } from '../api/client.js';
import { encounterBudget } from '../domain/encounter.js';
import { newId } from '../domain/cards.js';
import { useCardsStore } from './cards.js';

/** An empty encounter: 4 PG of Tier 1 and no adversaries. */
export const blankEncounter = () => ({
  pg: 4, tier: 1, easy: false, hard: false, boost: false, env: '', rows: [], nome: '', id: '', cartella: '', tags: [],
});

export const useEncounterStore = defineStore('encounter', () => {
  const cards = useCardsStore();
  const enc = ref({ ...blankEncounter(), ...readLocal('forgia-enc', {}) });

  // Every change is kept on this device.
  watch(enc, (value) => writeLocal('forgia-enc', plain(value)), { deep: true });

  /** Battle points available and used, with the notes that explain the adjustments. */
  const budget = computed(() => encounterBudget(enc.value));

  /** Empties the encounter. */
  function reset() {
    enc.value = blankEncounter();
  }

  /**
   * Loads an encounter card of the archive for editing.
   * @param {object} card Card of kind 'enc'.
   */
  function load(card) {
    const loaded = { ...blankEncounter(), ...plain(card) };
    delete loaded.kind;
    delete loaded.upd;
    enc.value = loaded;
  }

  /** True when there is something worth not throwing away: a name or at least one row. */
  const hasContent = computed(() => enc.value.rows.length > 0 || !!enc.value.nome);

  /**
   * Adds an adversary of the archive to the encounter, or one more of it if it is already there.
   * @param {object} adversary Adversary card.
   */
  function addAdversary(adversary) {
    const row = enc.value.rows.find((r) => r.ref === adversary.id);
    if (row) row.n++;
    else enc.value.rows.push({ ref: adversary.id, nome: adversary.nome, tipo: adversary.tipo, tier: adversary.tier, n: 1 });
  }

  /** Adds a generic adversary of a type (stats from the SRD for the party's Tier), or one more of it. */
  function addGeneric(type) {
    const row = enc.value.rows.find((r) => !r.ref && r.tipo === type);
    if (row) row.n++;
    else enc.value.rows.push({ nome: `${type} generico`, tipo: type, tier: enc.value.tier, n: 1 });
  }

  /** Changes how many of a row there are; never below zero. */
  function changeCount(index, delta) {
    const row = enc.value.rows[index];
    row.n = Math.max(0, row.n + delta);
  }

  const removeRow = (index) => { enc.value.rows.splice(index, 1); };

  /**
   * Saves the encounter in the archive as a card of kind 'enc'.
   * @param {{asNew?: boolean}} [options] `asNew` saves a copy instead of updating the loaded encounter.
   * @returns {Promise<{ok: true} | {ok: false, reason: 'name'|'error'}>}
   */
  async function saveToArchive({ asNew = false } = {}) {
    const current = enc.value;
    if (!(current.nome || '').trim()) return { ok: false, reason: 'name' };
    const card = { ...plain(current), kind: 'enc' };
    if (asNew || !card.id) card.id = newId();
    if (asNew && current.id && card.nome === (cards.find(current.id) || {}).nome) card.nome += ' (copia)';
    try {
      await cards.save(card);
      current.id = card.id;
      current.nome = card.nome;
      return { ok: true };
    } catch {
      return { ok: false, reason: 'error' };
    }
  }

  return { enc, budget, reset, load, hasContent, addAdversary, addGeneric, changeCount, removeRow, saveToArchive };
});
