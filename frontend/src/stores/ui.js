/**
 * State of the interface that is not data: the status text of the header, the pop-up window
 * ("sheet") and the section that was visited last.
 */
import { defineStore } from 'pinia';
import { markRaw, ref } from 'vue';
import { readLocal, writeLocal } from '../lib/localStore.js';

export const useUiStore = defineStore('ui', () => {
  /** Text next to the title: shows whether the data is saved on the server. */
  const syncText = ref('Apertura archivio…');
  const setSync = (text) => { syncText.value = text; };

  /**
   * The pop-up window currently open, or null.
   * @type {import('vue').Ref<null | {component: object, props: object, wide: boolean}>}
   */
  const sheet = ref(null);
  /** Id of the card shown in the pop-up window (when it shows a card), and the cards opened before it, so the window can go "back". */
  const sheetCard = ref(null);
  const sheetBack = ref([]);

  /**
   * Opens a pop-up window showing a component. Replaces the one already open.
   * @param {object} component Vue component to show.
   * @param {object} [props] Props passed to the component.
   * @param {{wide?: boolean}} [options] `wide` makes the window larger.
   */
  function openSheet(component, props = {}, options = {}) {
    sheet.value = { component: markRaw(component), props, wide: !!options.wide };
  }

  /** Closes the pop-up window and forgets the "back" history. */
  function closeSheet() {
    sheet.value = null;
    sheetCard.value = null;
    sheetBack.value = [];
  }

  /** Whether the "avversari potenziali" boxes are open, by box. Kept on this device. */
  const boxOpen = ref(readLocal('forgia-abox', {}));
  function setBoxOpen(key, open) {
    boxOpen.value = { ...boxOpen.value, [key]: open };
    writeLocal('forgia-abox', boxOpen.value);
  }

  /** Last view visited in each section, so a click on the section goes back where you were. */
  const lastView = ref(readLocal('forgia-seclast', {}));
  function rememberView(sectionId, viewPath) {
    lastView.value = { ...lastView.value, [sectionId]: viewPath };
    writeLocal('forgia-seclast', lastView.value);
  }

  return { syncText, setSync, sheet, sheetCard, sheetBack, openSheet, closeSheet, boxOpen, setBoxOpen, lastView, rememberView };
});
