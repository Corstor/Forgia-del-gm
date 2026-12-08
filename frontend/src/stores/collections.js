/**
 * The three collections that are saved whole, one JSON file each (see /api/collezioni):
 *   equipment   groups of the Equipaggiamento tab   { id, nome, desc, items }
 *   domains     groups of the Carte di dominio tab  { id, nome, desc, cards }
 *   characters  player character sheets             { id, nome, gruppo, ... }
 * They share the same behaviour, so one function defines the store of each.
 */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api, plain } from '../api/client.js';
import { normalizeEquipmentGroup } from '../domain/equipment.js';

/**
 * @param {string} storeId Pinia id of the store.
 * @param {'equip'|'domini'|'personaggi'} collection Name of the collection on the server.
 * @param {(item: object) => object} [normalize] Brings an item from an earlier version up to date.
 */
function defineCollectionStore(storeId, collection, normalize = (item) => item) {
  return defineStore(storeId, () => {
    const items = ref([]);

    /** @param {string} id */
    const find = (id) => items.value.find((x) => x.id === id);

    /** Replaces the whole list (used when the data is loaded from the server). */
    function setAll(list) {
      items.value = list.map(normalize);
    }

    /**
     * Creates or updates an object on the server. It needs an `id`.
     * @returns {Promise<object>} The saved object.
     */
    async function save(item) {
      const saved = normalize({ ...plain(item), upd: Date.now() });
      await api(`/api/collezioni/${collection}/${encodeURIComponent(saved.id)}`, 'PUT', saved);
      items.value = items.value.filter((x) => x.id !== saved.id).concat(saved);
      return saved;
    }

    /** Deletes an object from the server and from the list. */
    async function remove(id) {
      await api(`/api/collezioni/${collection}/${encodeURIComponent(id)}`, 'DELETE');
      items.value = items.value.filter((x) => x.id !== id);
    }

    return { items, find, setAll, save, remove };
  });
}

export const useEquipmentStore = defineCollectionStore('equipment', 'equip', normalizeEquipmentGroup);
export const useDomainsStore = defineCollectionStore('domains', 'domini');
export const useCharactersStore = defineCollectionStore('characters', 'personaggi');
