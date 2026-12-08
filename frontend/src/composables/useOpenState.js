/**
 * Remembers which collapsible groups are open, on this device. A group that was never opened or closed
 * uses the default of the place that asks.
 */
import { ref } from 'vue';
import { readLocal, writeLocal } from '../lib/localStore.js';

/**
 * @param {string} storageKey Key in localStorage.
 */
export function useOpenState(storageKey) {
  const state = ref(readLocal(storageKey, {}));

  /** Whether the group is open; `fallback` when it was never touched. */
  const isOpen = (key, fallback = true) => state.value[key] ?? fallback;

  /** Remembers that the group is open or closed. */
  function setOpen(key, open) {
    state.value = { ...state.value, [key]: open };
    writeLocal(storageKey, state.value);
  }

  return { isOpen, setOpen };
}
