/**
 * Labels for narrow screens: every cell of a `.stack` table gets a `data-l` attribute with the
 * title of its column, and the stylesheet shows it before the cell when the table is turned into a list.
 * A MutationObserver keeps newly rendered tables up to date.
 */
function labelCells() {
  for (const cell of document.querySelectorAll('.stack td:not([data-l])')) {
    let column = 0;
    for (let sibling = cell.previousElementSibling; sibling; sibling = sibling.previousElementSibling) column += sibling.colSpan;
    cell.dataset.l = cell.closest('table').rows[0].cells[column]?.textContent || '';
  }
}

new MutationObserver(labelCells).observe(document, { childList: true, subtree: true });
