/**
 * The card being edited in the Crea section (adversary, environment or NPC).
 * Each kind has its own draft, kept on this device (localStorage) until the card is saved,
 * so leaving the page or switching tab never loses what was typed.
 */
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { BLANK, newId, sameContent } from '../domain/cards.js';
import { migrateFeature } from '../domain/features.js';
import { plain } from '../api/client.js';
import { readLocal, writeLocal } from '../lib/localStore.js';
import { useCardsStore } from './cards.js';

/** The lists each kind of card must have: cards saved by earlier versions may lack some. */
const LIST_KEYS = { adv: ['feat'], env: ['feat', 'cd', 'avvRefs'], npc: ['ob', 'leg', 'reg'] };

export const useEditorStore = defineStore('editor', () => {
  const cards = useCardsStore();

  /** Draft of each kind: { adv, env, npc }. */
  const drafts = ref(readLocal('forgia-drafts', {}));
  const kind = ref('adv');
  /** The card shown in the form. Its changes are copied into `drafts` automatically. */
  const current = ref(BLANK.adv());

  /** When true, the next time the editor is opened the draft is kept even if it equals a saved card. */
  let keepNextDraft = false;

  const persistDrafts = () => writeLocal('forgia-drafts', plain(drafts.value));

  watch(current, (card) => {
    drafts.value[kind.value] = plain(card);
    persistDrafts();
  }, { deep: true });

  /** The draft of a kind, or an empty card if there is none. */
  const draftOf = (k) => drafts.value[k] || BLANK[k]();

  /** The saved card with the same id as `card`, if any. */
  const savedVersionOf = (card) => (card.id ? cards.find(card.id) : undefined);

  /**
   * True when a card differs from what is saved: from its saved version, or, for a card never saved,
   * from an empty card of its kind.
   */
  function isModified(card) {
    const saved = savedVersionOf(card);
    return saved ? !sameContent(saved, card) : !sameContent(card, BLANK[card.kind]());
  }

  /** Whether the draft of a kind has changes that would be lost if it were replaced. */
  const draftHasChanges = (k) => !!drafts.value[k] && isModified(drafts.value[k]);

  /** Whether the card in the form has unsaved changes. */
  const isDirty = computed(() => isModified(current.value));

  /**
   * Called when the editor view for `k` opens. A draft that is identical to a saved card is thrown away
   * (there is nothing to resume), unless something asked to keep it (`keepNext`).
   * Features saved by older versions are brought up to date.
   * @param {'adv'|'env'|'npc'} k
   */
  function open(k) {
    kind.value = k;
    if (!keepNextDraft) {
      const draft = drafts.value[k];
      const saved = draft && savedVersionOf(draft);
      if (saved && sameContent(saved, draft)) {
        drafts.value[k] = BLANK[k]();
        persistDrafts();
      }
    }
    keepNextDraft = false;
    const card = plain(draftOf(k));
    LIST_KEYS[k].forEach((key) => { if (!card[key]) card[key] = []; });
    card.feat?.forEach((f) => migrateFeature(f, k));
    current.value = card;
  }

  /** Makes the next `open` keep the draft as it is. */
  const keepNext = () => { keepNextDraft = true; };

  /**
   * Replaces the draft of a kind with an empty card and makes the next `open` use it.
   * @param {'adv'|'env'|'npc'} k
   * @param {string} [folderId] Folder to put the new card in.
   */
  function startNew(k, folderId = '') {
    drafts.value[k] = BLANK[k]();
    if (folderId) drafts.value[k].cartella = folderId;
    persistDrafts();
    keepNextDraft = true;
    if (kind.value === k) current.value = plain(drafts.value[k]);
  }

  /** Empties the form (the "Nuovo" button). */
  function clear() {
    current.value = BLANK[kind.value]();
  }

  /**
   * Makes a saved card the draft of its kind, so the editor opens it (the "Modifica" and "Duplica" buttons).
   * @param {object} card
   * @param {{duplicate?: boolean}} [options] A duplicate has no id and a name ending in "(copia)".
   */
  function startFrom(card, { duplicate = false } = {}) {
    const copy = plain(card);
    if (duplicate) {
      delete copy.id;
      copy.nome += ' (copia)';
    }
    drafts.value[copy.kind] = copy;
    persistDrafts();
    keepNextDraft = true;
  }

  /**
   * Saves the card of the form in the archive.
   * @returns {Promise<{ok: true} | {ok: false, reason: 'name'|'quota'|'error'}>}
   */
  async function save() {
    const card = current.value;
    if (!card.nome?.trim()) return { ok: false, reason: 'name' };
    card.id = card.id || newId();
    try {
      const saved = await cards.save(card);
      card.upd = saved.upd;
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err?.code === 'quota_exceeded' ? 'quota' : 'error' };
    }
  }

  return { drafts, kind, current, isDirty, draftHasChanges, open, keepNext, startNew, clear, startFrom, save };
});
