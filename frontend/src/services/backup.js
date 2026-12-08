/**
 * Backup of the archive as a JSON file: export, and import with a preview. It connects the pure functions of
 * domain/backup.js to the stores. It never opens windows: the caller shows the preview and the result.
 */
import { buildBackup, backupFileName, parseBackup, cleanReference } from '../domain/backup.js';
import { useCardsStore } from '../stores/cards.js';
import { useCampaignStore } from '../stores/campaign.js';
import { useEquipmentStore, useDomainsStore, useCharactersStore } from '../stores/collections.js';

/** Largest backup file accepted. */
const MAX_FILE_BYTES = 20e6;

/**
 * Builds the backup file of everything that is saved.
 * @returns {{name: string, text: string}}
 */
export function createBackupFile() {
  const campaign = useCampaignStore();
  const data = buildBackup({
    cards: useCardsStore().items,
    equipment: useEquipmentStore().items,
    domains: useDomainsStore().items,
    folders: campaign.folders,
    characters: useCharactersStore().items,
    characterGroups: campaign.characterGroups,
    reference: campaign.reference,
  });
  return { name: backupFileName(), text: JSON.stringify(data, null, 2) };
}

/**
 * Reads a file chosen by the user.
 * @param {File} file
 * @returns {Promise<import('../domain/backup.js').ParsedBackup | {error: string}>}
 */
export async function readBackupFile(file) {
  if (file.size > MAX_FILE_BYTES) return { error: 'Il file è troppo grande.' };
  return parseBackup(await file.text());
}

/**
 * What an import would do: how many elements are new and how many already exist (same id).
 * @param {import('../domain/backup.js').ParsedBackup} parsed
 */
export function describeImport(parsed) {
  const cards = useCardsStore();
  const equipment = useEquipmentStore();
  const domains = useDomainsStore();
  const characters = useCharactersStore();
  const existing = {
    cards: parsed.cards.filter((x) => cards.find(x.id)).length,
    equipment: parsed.equipment.filter((x) => equipment.find(x.id)).length,
    domains: parsed.domains.filter((x) => domains.find(x.id)).length,
    characters: parsed.characters.filter((x) => characters.find(x.id)).length,
  };
  const total = parsed.cards.length + parsed.equipment.length + parsed.domains.length + parsed.characters.length;
  const present = existing.cards + existing.equipment + existing.domains + existing.characters;
  const countKind = (kind) => parsed.cards.filter((x) => x.kind === kind).length;
  return { existing, total, present, fresh: total - present, countKind };
}

/**
 * Saves the content of a backup.
 *
 * @param {import('../domain/backup.js').ParsedBackup} parsed
 * @param {{onlyNew: boolean, withReference: boolean}} options `onlyNew` skips what already exists.
 * @param {(done: number, total: number) => void} [onProgress] Called after each card.
 * @returns {Promise<{done: number, failed: number}>}
 */
export async function runImport(parsed, { onlyNew, withReference }, onProgress) {
  const cards = useCardsStore();
  const campaign = useCampaignStore();
  const equipment = useEquipmentStore();
  const domains = useDomainsStore();
  const characters = useCharactersStore();
  let done = 0;
  let failed = 0;

  /** Saves each element with `save`; an element that fails is counted and skipped. */
  const saveAll = async (list, save) => {
    for (const item of list) {
      try { await save(item); done++; } catch { failed++; }
    }
  };
  const pick = (list, store) => (onlyNew ? list.filter((x) => !store.find(x.id)) : list);

  const cardList = pick(parsed.cards, cards);
  for (const card of cardList) {
    try {
      await cards.save(card);
      done++;
    } catch (err) {
      failed++;
      if (err?.code === 'quota_exceeded') break;
    }
    onProgress?.(done, cardList.length);
  }

  await saveAll(pick(parsed.equipment, equipment), (g) => equipment.save(g));

  const newFolders = parsed.folders.filter((f) => !campaign.folders.some((x) => x.id === f.id));
  if (newFolders.length) {
    campaign.folders = campaign.folders.concat(newFolders);
    await campaign.saveFolders();
  }
  const newGroups = parsed.characterGroups.filter((g) => !campaign.characterGroups.some((x) => x.id === g.id));
  if (newGroups.length) {
    campaign.characterGroups = campaign.characterGroups.concat(newGroups);
    await campaign.saveCharacterGroups();
  }

  await saveAll(pick(parsed.characters, characters), (p) => characters.save(p));
  await saveAll(pick(parsed.domains, domains), (g) => domains.save(g));

  if (withReference && parsed.reference) {
    campaign.reference = cleanReference(parsed.reference);
    campaign.saveReference();
  }
  return { done, failed };
}
