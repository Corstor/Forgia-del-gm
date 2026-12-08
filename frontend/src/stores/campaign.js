/**
 * Shared state of the campaign, saved on the server in stato.json (see /api/stato):
 * the GM's Fear counter, the price list and notes of the Reference tab, the folders of the archive
 * and the groups of the player characters.
 * Each value is also kept in localStorage, so data from before the server existed is not lost.
 */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api, plain } from '../api/client.js';
import { readLocal, writeLocal } from '../lib/localStore.js';
import { newId } from '../domain/cards.js';
import { useUiStore } from './ui.js';

/** Folders are always shown sorted by name. */
const sortedByName = (list) => list.slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));

export const useCampaignStore = defineStore('campaign', () => {
  const ui = useUiStore();

  /* ---------- Fear ---------- */
  const MAX_FEAR = 12;
  const fear = ref(readLocal('forgia-fear', 0));
  let fearTimer = null;
  let lastFearSent = fear.value;

  /** Sets the Fear counter (kept between 0 and 12) and saves it on the server half a second after the last change. */
  function setFear(value) {
    fear.value = Math.max(0, Math.min(MAX_FEAR, value));
    writeLocal('forgia-fear', fear.value);
    clearTimeout(fearTimer);
    fearTimer = setTimeout(async () => {
      if (lastFearSent === fear.value) return;
      lastFearSent = fear.value;
      try {
        await api('/api/stato', 'PUT', { paura: fear.value });
      } catch {
        /* the next change tries again */
      }
    }, 500);
  }

  /* ---------- Reference: price list and notes ---------- */
  /** @type {import('vue').Ref<{listino: {v: string, p: string}[], note: string}>} */
  const reference = ref(readLocal('forgia-ref', { listino: [{ v: '', p: '' }], note: '' }));
  /** Text under the notes: "Salvataggio…", "Salvato" or an error. */
  const referenceStatus = ref('');
  let referenceTimer = null;

  /** Saves the price list and notes on the server 0.8 seconds after the last edit. */
  function saveReference() {
    writeLocal('forgia-ref', plain(reference.value));
    referenceStatus.value = 'Salvataggio…';
    clearTimeout(referenceTimer);
    referenceTimer = setTimeout(async () => {
      try {
        await api('/api/stato', 'PUT', { riferimento: plain(reference.value) });
        referenceStatus.value = 'Salvato';
      } catch {
        referenceStatus.value = 'Non salvato, riprova';
      }
    }, 800);
  }

  /* ---------- Folders of the archive ---------- */
  /** @type {import('vue').Ref<{id: string, nome: string, pin?: boolean}[]>} */
  const folders = ref(readLocal('forgia-folders', []));

  /** @param {string} id @returns {string|undefined} Name of the folder. */
  const folderName = (id) => (id ? (folders.value.find((f) => f.id === id) || {}).nome : undefined);

  /** Sorts and saves the folders. A failure is shown in the header, because nothing else would tell. */
  async function saveFolders() {
    folders.value = sortedByName(folders.value);
    writeLocal('forgia-folders', plain(folders.value));
    try {
      await api('/api/stato', 'PUT', { cartelle: plain(folders.value) });
    } catch {
      ui.setSync('Cartelle non salvate: server non raggiungibile');
    }
  }

  /**
   * Creates a folder, unless one with the same name (ignoring case) exists: then that one is returned.
   * @param {string} name
   * @returns {Promise<{id: string, nome: string}>}
   */
  async function createFolder(name) {
    const existing = folders.value.find((f) => f.nome.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    const folder = { id: newId(), nome: name };
    folders.value.push(folder);
    await saveFolders();
    return folder;
  }

  /** Renames a folder. An empty or unchanged name does nothing. */
  async function renameFolder(id, name) {
    const folder = folders.value.find((f) => f.id === id);
    const trimmed = name.trim();
    if (!folder || !trimmed || trimmed === folder.nome) return;
    folder.nome = trimmed;
    await saveFolders();
  }

  /** Deletes a folder. Its cards are not deleted: they just show as "Senza cartella". */
  async function deleteFolder(id) {
    folders.value = folders.value.filter((f) => f.id !== id);
    await saveFolders();
  }

  /** Pins or unpins a folder: pinned folders are always shown in the bar of the archive. */
  async function togglePinnedFolder(id) {
    const folder = folders.value.find((f) => f.id === id);
    if (!folder) return;
    folder.pin = !folder.pin;
    await saveFolders();
  }

  /* ---------- Groups of the player characters ---------- */
  /** @type {import('vue').Ref<{id: string, nome: string, desc: string}[]>} */
  const characterGroups = ref(readLocal('forgia-pggroups', []));

  /** Sorts and saves the character groups. */
  async function saveCharacterGroups() {
    characterGroups.value = sortedByName(characterGroups.value);
    writeLocal('forgia-pggroups', plain(characterGroups.value));
    try {
      await api('/api/stato', 'PUT', { gruppiPg: plain(characterGroups.value) });
    } catch {
      ui.setSync('Gruppi non salvati: server non raggiungibile');
    }
  }

  /**
   * Fills the store with the state received from the server. Values the server never saved are left as they are
   * (they may come from localStorage). The same cleaning is done that the server does, to be safe.
   * @param {object} state Answer of GET /api/stato.
   */
  function applyServerState(state) {
    if (state.riferimento) {
      reference.value = {
        listino: Array.isArray(state.riferimento.listino) ? state.riferimento.listino.map((x) => ({ ...x })) : [],
        note: String(state.riferimento.note || ''),
      };
      writeLocal('forgia-ref', plain(reference.value));
    }
    if (typeof state.paura === 'number') {
      fear.value = state.paura;
      lastFearSent = state.paura;
      writeLocal('forgia-fear', fear.value);
    }
    if (Array.isArray(state.cartelle)) {
      folders.value = sortedByName(
        state.cartelle.filter((f) => f && typeof f.id === 'string' && typeof f.nome === 'string').map((f) => ({ id: f.id, nome: f.nome, pin: !!f.pin })),
      );
      writeLocal('forgia-folders', plain(folders.value));
    }
    if (Array.isArray(state.gruppiPg)) {
      characterGroups.value = state.gruppiPg
        .filter((g) => g && typeof g.id === 'string' && typeof g.nome === 'string')
        .map((g) => ({ id: g.id, nome: g.nome, desc: String(g.desc || '') }));
      writeLocal('forgia-pggroups', plain(characterGroups.value));
    }
  }

  return {
    fear, MAX_FEAR, setFear,
    reference, referenceStatus, saveReference,
    folders, folderName, saveFolders, createFolder, renameFolder, deleteFolder, togglePinnedFolder,
    characterGroups, saveCharacterGroups,
    applyServerState,
  };
});
