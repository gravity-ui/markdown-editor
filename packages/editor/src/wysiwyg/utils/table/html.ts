export function countHtmlHeaderRows(table: HTMLTableElement): number {
    let count = 0;
    for (const row of Array.from(table.rows)) {
        if (
            row.parentElement?.tagName !== 'THEAD' &&
            (!row.cells.length || Array.from(row.cells).some((cell) => cell.tagName !== 'TH'))
        )
            break;
        count++;
    }
    return count;
}
