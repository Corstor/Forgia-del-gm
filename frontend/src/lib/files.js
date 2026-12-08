/**
 * Getting text out of the app: clipboard and file download.
 */

/**
 * Copies text to the clipboard.
 * @param {string} text
 * @returns {Promise<boolean>} False when the browser refuses (the caller can then show the text to copy by hand).
 */
export async function copyToClipboard(text) {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Downloads a text file from the browser (a Blob and a temporary link).
 * @param {string} filename
 * @param {string} text
 * @param {string} [mime] Type of the file; JSON for names ending in .json, otherwise Markdown.
 */
export function downloadText(filename, text, mime = filename.endsWith('.json') ? 'application/json' : 'text/markdown') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: mime }));
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** File name for the Markdown of a card: its name without strange characters, spaces turned into dashes. */
export const markdownFileName = (name) =>
  `${(name || 'scheda').replace(/[^\w\-àèéìòù ]/gi, '').trim().replace(/\s+/g, '-')}.md`;
