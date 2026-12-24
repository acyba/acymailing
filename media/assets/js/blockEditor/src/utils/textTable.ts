// Tables inside a Text block, like TinyMCE's table plugin in WYSID. The markup is email-safe: attributes Word reads
// (border, cellpadding, width) next to inline styles.
// ponytail: plain grids only, rows and columns spanning several cells are not handled by the row / column actions.
const CELL = '<td valign="top" style="border: 1px solid #cccccc; padding: 5px;"><br></td>';

export function buildTableHtml(rows: number, columns: number): string {
  const row = `<tr>${CELL.repeat(columns)}</tr>`;
  // The paragraph after it lets the user keep typing below the table
  return (
    '<table width="100%" border="1" cellpadding="5" cellspacing="0" style="width: 100%; border-collapse: collapse;">' +
    `<tbody>${row.repeat(rows)}</tbody></table><p><br></p>`
  );
}

export function findCell(node: Node | null | undefined, editable: HTMLElement): HTMLTableCellElement | null {
  const element = node instanceof Element ? node : node?.parentElement;
  const cell = element?.closest('td, th') as HTMLTableCellElement | null | undefined;
  return cell && editable.contains(cell) ? cell : null;
}

export type TTableAction = 'rowBefore' | 'rowAfter' | 'columnBefore' | 'columnAfter' | 'deleteRow' | 'deleteColumn' | 'deleteTable';

// A new cell keeps the attributes and styles of its neighbour
function emptyCopy(cell: HTMLTableCellElement): HTMLTableCellElement {
  const copy = cell.cloneNode(false) as HTMLTableCellElement;
  copy.innerHTML = '<br>';
  return copy;
}

export function applyTableAction(cell: HTMLTableCellElement, action: TTableAction): void {
  const row = cell.parentElement as HTMLTableRowElement;
  const table = cell.closest('table') as HTMLTableElement;
  const index = cell.cellIndex;

  switch (action) {
    case 'rowBefore':
    case 'rowAfter': {
      const newRow = row.cloneNode(false) as HTMLTableRowElement;
      Array.from(row.cells).forEach((one) => newRow.appendChild(emptyCopy(one)));
      row.parentNode?.insertBefore(newRow, action === 'rowBefore' ? row : row.nextSibling);
      break;
    }
    case 'columnBefore':
    case 'columnAfter':
      Array.from(table.rows).forEach((one) => {
        const reference = one.cells[Math.min(index, one.cells.length - 1)];
        if (reference) one.insertBefore(emptyCopy(reference), action === 'columnBefore' ? reference : reference.nextSibling);
      });
      break;
    case 'deleteRow':
      if (table.rows.length > 1) row.remove();
      else table.remove();
      break;
    case 'deleteColumn':
      if (row.cells.length > 1) Array.from(table.rows).forEach((one) => one.cells[index]?.remove());
      else table.remove();
      break;
    case 'deleteTable':
      table.remove();
      break;
  }
}
