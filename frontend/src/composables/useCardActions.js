/**
 * Everything that can be done with a card from the archive, the card window or the editor:
 * open it, edit it, duplicate it, delete it, copy or download its Markdown, and create new ones.
 * Questions that protect unsaved work are asked here, so every place behaves the same.
 */
import { useRouter } from 'vue-router';
import { EDITOR_PATH } from '../router/sections.js';
import { KIND } from '../domain/constants.js';
import { encounterCount } from '../domain/cards.js';
import { toMarkdown } from '../domain/markdown.js';
import { downloadText, markdownFileName } from '../lib/files.js';
import { useUiStore } from '../stores/ui.js';
import { useCardsStore } from '../stores/cards.js';
import { useEditorStore } from '../stores/editor.js';
import { useEncounterStore } from '../stores/encounter.js';
import { useArchiveStore } from '../stores/archive.js';
import { useCampaignStore } from '../stores/campaign.js';
import { useTrackerStore } from '../stores/tracker.js';
import CardSheet from '../components/sheets/CardSheet.vue';
import ConfirmSheet from '../components/sheets/ConfirmSheet.vue';
import NewMenuSheet from '../components/sheets/NewMenuSheet.vue';
import TextFallbackSheet from '../components/sheets/TextFallbackSheet.vue';

export function useCardActions() {
  const router = useRouter();
  const ui = useUiStore();
  const cards = useCardsStore();
  const editor = useEditorStore();
  const encounter = useEncounterStore();
  const archive = useArchiveStore();
  const campaign = useCampaignStore();
  const tracker = useTrackerStore();

  const ask = (title, message, buttons, note = '') => ui.openSheet(ConfirmSheet, { title, message, buttons, note });

  /** Opens a route; if it is the one already open, `again` runs instead because the router would do nothing. */
  function go(path, again) {
    if (router.currentRoute.value.path === `/${path}`) again?.();
    else router.push(`/${path}`);
  }

  /**
   * Shows a card in the pop-up window.
   * @param {string} id
   * @param {object} [options]
   * @param {boolean} [options.fromSheet] The click came from inside the window: the card shown so far is remembered for "back".
   * @param {boolean} [options.back] Going back: the history is not touched.
   * @param {boolean} [options.confirmDelete] Show the "Conferma eliminazione" button.
   */
  function openCard(id, { fromSheet = false, back = false, confirmDelete = false } = {}) {
    if (!cards.find(id)) return;
    if (back) { /* keep the history as it is */ }
    else if (fromSheet && ui.sheetCard && ui.sheetCard !== id) ui.sheetBack.push(ui.sheetCard);
    else if (!fromSheet) ui.sheetBack = [];
    ui.sheetCard = id;
    ui.openSheet(CardSheet, { cardId: id, confirmDelete });
  }

  /** Goes back to the card shown before the current one in the window. */
  function goBack() {
    const previous = ui.sheetBack.pop();
    if (previous) openCard(previous, { back: true });
  }

  /** Opens the editor on a card. Asks first if another card of the same kind has unsaved changes there. */
  function editCard(id, { force = false } = {}) {
    const card = cards.find(id);
    if (!card) return;
    if (card.kind === 'enc') {
      encounter.load(card);
      ui.closeSheet();
      go('incontro');
      return;
    }
    const draft = editor.drafts[card.kind];
    if (!force && draft && draft.id !== card.id && editor.draftHasChanges(card.kind)) {
      ask('Modifiche non salvate',
        [`Nella scheda ${KIND[card.kind]} c'è `, { name: draft.nome || 'Senza nome' }, ' con modifiche non salvate. Se apri ', { name: card.nome }, ' andranno perse.'],
        [{ label: 'Annulla' }, { label: 'Apri comunque', variant: 'dan', run: () => editCard(id, { force: true }) }]);
      return;
    }
    editor.startFrom(card);
    ui.closeSheet();
    go(EDITOR_PATH[card.kind], () => editor.open(card.kind));
  }

  /** Opens the editor on a copy of a card (named "... (copia)"). */
  function duplicateCard(id) {
    const card = cards.find(id);
    if (!card) return;
    if (card.kind === 'enc') {
      encounter.load(card);
      encounter.enc.id = '';
      encounter.enc.nome += ' (copia)';
      ui.closeSheet();
      go('incontro');
      return;
    }
    editor.startFrom(card, { duplicate: true });
    ui.closeSheet();
    go(EDITOR_PATH[card.kind], () => editor.open(card.kind));
  }

  /** Asks to confirm the deletion of a card (used by the buttons of the archive). */
  function askDelete(id) {
    const card = cards.find(id);
    if (!card) return;
    ask('Eliminare questa scheda?',
      ['La scheda ', { name: card.nome || 'Senza nome' }, ` (${KIND[card.kind]}) verrà eliminata dall'archivio su tutti i dispositivi. L'operazione non si può annullare.`],
      [{ label: 'Annulla' }, { label: 'Elimina definitivamente', variant: 'danger-pri', run: () => deleteCard(id) }],
      'Se vuoi conservarla, prima fai «Esporta JSON».');
  }

  /** Deletes a card for good and closes the window. */
  async function deleteCard(id) {
    if (encounter.enc.id === id) encounter.enc.id = '';
    await cards.remove(id).catch(() => ui.setSync('Eliminazione non riuscita'));
    ui.closeSheet();
  }

  /** Markdown of a card. */
  const markdownOf = (card) => toMarkdown(card, cards.items);

  /** Downloads the Markdown of a card as a .md file; if the browser refuses, shows the text instead. */
  function downloadCard(card) {
    const text = markdownOf(card);
    try {
      downloadText(markdownFileName(card.nome), text);
    } catch {
      ui.openSheet(TextFallbackSheet, { text });
    }
  }

  /** Shows or hides a label in the filter of the archive, going to the archive if needed. */
  function toggleTagFilter(tag) {
    archive.toggleTag(tag);
    if (router.currentRoute.value.name !== 'archivio') {
      ui.closeSheet();
      router.push('/archivio');
    }
  }

  /** Loads an encounter and opens the Tracker on it. */
  function openInTracker(id) {
    const card = cards.find(id);
    if (!card) return;
    encounter.load(card);
    goToTracker();
  }

  /** Starts the fight from the encounter that is loaded and opens the Tracker. */
  function goToTracker() {
    tracker.importEncounter(encounter.enc);
    ui.closeSheet();
    go('tracker');
  }

  /** The "+ Nuovo" button: asks what to create. */
  const openNewMenu = () => ui.openSheet(NewMenuSheet);

  /** Folder to put a new card in: the one chosen in the archive, if any. */
  const activeFolderId = () => (campaign.folderName(archive.folder) ? archive.folder : '');

  /**
   * Starts a new card of a kind. If something unsaved would be lost, asks first.
   * @param {'adv'|'env'|'npc'|'enc'} kind
   * @param {{force?: boolean}} [options] `force` throws the unsaved work away without asking.
   */
  function newCard(kind, { force = false } = {}) {
    if (kind === 'enc') {
      if (!force && encounter.hasContent) {
        const e = encounter.enc;
        ask('Incontro in preparazione',
          ["In Incontro c'è già ", ...(e.nome ? [{ name: e.nome }] : ['un incontro']), ` con ${encounterCount(e)} avversari${e.id ? '' : ' non salvato'}.`],
          [{ label: 'Annulla' }, { label: 'Apri quello', run: () => { ui.closeSheet(); go('incontro'); } },
            { label: 'Svuota e crea nuovo', variant: 'danger-pri', run: () => newCard('enc', { force: true }) }]);
        return;
      }
      if (force) encounter.reset();
      if (!encounter.enc.id && !encounter.enc.cartella && activeFolderId()) encounter.enc.cartella = activeFolderId();
      ui.closeSheet();
      go('incontro');
      return;
    }
    if (!force && editor.draftHasChanges(kind)) {
      ask('Bozza non salvata',
        [`Nella scheda ${KIND[kind]} c'è `, { name: editor.drafts[kind].nome || 'Senza nome' }, ' con modifiche non salvate.'],
        [{ label: 'Annulla' },
          { label: 'Riprendi la bozza', run: () => { editor.keepNext(); ui.closeSheet(); go(EDITOR_PATH[kind], () => editor.open(kind)); } },
          { label: 'Scarta e crea nuova', variant: 'danger-pri', run: () => newCard(kind, { force: true }) }]);
      return;
    }
    editor.startNew(kind, activeFolderId());
    ui.closeSheet();
    go(EDITOR_PATH[kind], () => editor.open(kind));
  }

  return {
    openCard, goBack, editCard, duplicateCard, askDelete, deleteCard, markdownOf, downloadCard,
    toggleTagFilter, openInTracker, goToTracker, openNewMenu, newCard,
  };
}
