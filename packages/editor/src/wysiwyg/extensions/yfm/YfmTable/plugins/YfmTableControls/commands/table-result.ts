import {Fragment, type Node, Slice} from 'prosemirror-model';
import {ReplaceAroundStep} from 'prosemirror-transform';

import {Selection, type Transaction} from '#pm/state';
import {selectCellContent} from 'src/wysiwyg/utils/table/matrix/selection';
import type {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {createYfmTableGeometry} from '../../../geometry';

const REFERENCE_LIMIT = 1_000_000;

type CellRange = {from: number; to: number; content: Node[]; keptSize: number};
type RowChange = {index: number; ranges: CellRange[]};

export function applyRowChanges(
    tr: Transaction,
    tablePos: number,
    desc: TableDesc,
    cellChanges: RowChange[],
) {
    const changes = exceedsStepBudget(desc, cellChanges)
        ? cellChanges.map(({index, ranges}) => ({index, ranges: joinAdjacentRanges(ranges)}))
        : cellChanges;
    if (changes !== cellChanges && exceedsStepBudget(desc, changes)) {
        const first = changes[0].index;
        const last = changes[changes.length - 1].index;
        const rows = desc.rowsDesc.slice(first, last + 1).map((row) => row.node);
        for (const {index, ranges} of changes) {
            rows[index - first] = replaceRowRanges(rows[index - first], ranges);
        }
        const start = tablePos + desc.getOffsetForRow(first);
        const end = tablePos + desc.getRelativePosForRow(last).to;
        tr.replaceWith(start, end, rows);
    } else {
        for (let i = changes.length - 1; i >= 0; i--) {
            const {index, ranges} = changes[i];
            const start = tablePos + desc.getOffsetForRow(index) + 1;
            for (let j = ranges.length - 1; j >= 0; j--) {
                replaceCellRange(tr, start, ranges[j]);
            }
        }
    }
    return getTableResultGeometry(tr.doc, tablePos);
}

export function rowOffsetAt({cells, node}: TableDesc['rowsDesc'][number], column: number) {
    if (column === 0) return 0;
    // Virtual cells take no space in the row's content.
    for (let index = column; index < cells.length; index++) {
        const cell = cells[index];
        if (cell.type === 'real') return cell.offset;
    }
    return node.content.size;
}

export function setTableResultSelection(
    tr: Transaction,
    tablePos: number,
    row: number | undefined,
    col: number | undefined,
): boolean {
    const geometry = getTableResultGeometry(tr.doc, tablePos);
    if (!geometry) return false;
    if (row === undefined || col === undefined) return true;
    const cell = geometry.cellAt(
        Math.min(row, geometry.height - 1),
        Math.min(col, geometry.width - 1),
    );
    const pos = tablePos + (cell?.offset ?? 0);
    const selection = cell && selectCellContent(tr.doc, pos, false);
    tr.setSelection(selection ?? Selection.near(tr.doc.resolve(pos)));
    return true;
}

export function getTableResultGeometry(doc: Node, tablePos: number) {
    const table = doc.nodeAt(tablePos);
    if (!table) return null;
    try {
        table.check();
    } catch {
        return null;
    }
    return createYfmTableGeometry(table);
}

export function isValidCursor(index: number | undefined, size: number): boolean {
    return index === undefined || (Number.isInteger(index) && index >= 0 && index < size);
}

function exceedsStepBudget(desc: TableDesc, changes: RowChange[]) {
    // Each step copies the row list. Extra steps in a row also copy its cell list.
    const steps = changes.reduce((count, {ranges}) => count + ranges.length, 0);
    return steps > 1 && steps * desc.rows + (steps - changes.length) * desc.cols >= REFERENCE_LIMIT;
}

function joinAdjacentRanges(ranges: CellRange[]) {
    if (ranges.length < 2) return ranges;
    const joined: CellRange[] = [];
    for (const range of ranges) {
        const last = joined.at(-1);
        if (last && last.to === range.from) {
            last.to = range.to;
            last.content.push(...range.content);
        } else {
            joined.push({...range, content: [...range.content]});
        }
    }
    return joined;
}

function replaceCellRange(
    tr: Transaction,
    start: number,
    {from, to, content, keptSize}: CellRange,
) {
    if (!keptSize) {
        tr.replaceWith(start + from, start + to, content);
        return;
    }
    // Leave the original blocks in the step's gap so positions inside them still map.
    const first = content[0];
    const rest = first.copy(first.content.cut(keptSize));
    const slice = new Slice(Fragment.fromArray(content).replaceChild(0, rest), 0, 0);
    const gap = start + from + 1;
    tr.step(new ReplaceAroundStep(start + from, start + to, gap, gap + keptSize, slice, 1));
}

function replaceRowRanges(row: Node, ranges: CellRange[]) {
    const cells: Node[] = [];
    let index = 0;
    let offset = 0;
    for (const {from, to, content} of ranges) {
        while (offset < to) {
            const cell = row.child(index++);
            if (offset < from) cells.push(cell);
            offset += cell.nodeSize;
        }
        content.forEach((cell) => cells.push(cell));
    }
    return row.copy(Fragment.fromArray(cells.concat(row.content.content.slice(index))));
}
