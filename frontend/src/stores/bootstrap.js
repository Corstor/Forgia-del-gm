/**
 * Loads everything from the server when the app starts and puts it in the stores.
 */
import { api } from '../api/client.js';
import { useCardsStore } from './cards.js';
import { useCampaignStore } from './campaign.js';
import { useEquipmentStore, useDomainsStore, useCharactersStore } from './collections.js';
import { useUiStore } from './ui.js';

/**
 * Fetches cards, collections and shared state in parallel. If the server cannot be reached the
 * stores stay empty and the header says so, because nothing typed would be saved.
 */
export async function loadAll() {
  const ui = useUiStore();
  try {
    const [cards, equipment, domains, characters, state] = await Promise.all([
      api('/api/schede'),
      api('/api/collezioni/equip'),
      api('/api/collezioni/domini'),
      api('/api/collezioni/personaggi'),
      api('/api/stato'),
    ]);
    useCardsStore().setAll(cards);
    useEquipmentStore().setAll(equipment);
    useDomainsStore().setAll(domains);
    useCharactersStore().setAll(characters);
    useCampaignStore().applyServerState(state);
    ui.setSync('Salvato sul server locale');
  } catch {
    useCardsStore().setAll([]);
    useEquipmentStore().setAll([]);
    useDomainsStore().setAll([]);
    useCharactersStore().setAll([]);
    ui.setSync('Server non raggiungibile: le modifiche non verranno salvate');
  }
}
