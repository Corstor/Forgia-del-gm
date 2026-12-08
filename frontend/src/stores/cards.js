/**
 * The cards of the archive: adversaries, environments, NPCs and saved encounters.
 * Each card is saved on the server in the JSON file of its kind (see /api/schede).
 */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api, plain } from '../api/client.js';

export const useCardsStore = defineStore('cards', () => {
  /** Every card, of every kind. */
  const items = ref([]);
  /** False until the first load from the server has finished, so nothing is "cleaned up" against an empty list. */
  const loaded = ref(false);

  /** @param {string} id */
  const find = (id) => items.value.find((c) => c.id === id);

  /** @param {'adv'|'env'|'npc'|'enc'} kind */
  const ofKind = (kind) => items.value.filter((c) => c.kind === kind);

  /** Replaces the whole list (used when the data is loaded from the server). */
  function setAll(cards) {
    items.value = cards;
    loaded.value = true;
  }

  /**
   * Creates or updates a card on the server. The card needs an `id`.
   * The store keeps its own copy, so editing the object you passed does not change the saved card.
   * @param {object} card
   * @returns {Promise<object>} The saved card.
   */
  async function save(card) {
    const saved = { ...plain(card), upd: Date.now() };
    await api(`/api/schede/${saved.kind}/${encodeURIComponent(saved.id)}`, 'PUT', saved);
    items.value = items.value.filter((c) => c.id !== saved.id).concat(saved);
    return saved;
  }

  /** Deletes a card from the server and from the list. Nothing happens if it does not exist. */
  async function remove(id) {
    const card = find(id);
    if (!card) return;
    await api(`/api/schede/${card.kind}/${encodeURIComponent(id)}`, 'DELETE');
    items.value = items.value.filter((c) => c.id !== id);
  }

  return { items, loaded, find, ofKind, setAll, save, remove };
});
