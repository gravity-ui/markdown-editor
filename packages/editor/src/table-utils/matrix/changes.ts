import type {Node, NodeType} from 'prosemirror-model';
import type {Transaction} from 'prosemirror-state';

import {getTableGeometry} from '../cell-selection/geometry';

import {getTableCells} from './structure';

export function applyTableChanges(tr: Transaction, tablePos: number, table: Node): boolean {
    const before = tr.doc.nodeAt(tablePos);
    const geometry = getTableGeometry(table);
    if (!before || before.type !== table.type || !geometry) return false;
    const cellTypes = new Set(getTableCells(geometry).map((cell) => cell.node.type));
    updateNode(tr, tablePos, before, table, cellTypes);
    return true;
}

function updateNode(
    tr: Transaction,
    pos: number,
    before: Node,
    after: Node,
    cellTypes: Set<NodeType>,
) {
    if (before.eq(after)) return;
    const children: {before: Node; after: Node; pos: number}[] = [];
    let descend = before.childCount <= after.childCount;
    before.forEach((child, offset, index) => {
        const next = after.maybeChild(index);
        if (!next || child.type !== next.type || cellTypes.has(child.type)) descend = false;
        if (next) children.push({before: child, after: next, pos: pos + offset + 1});
    });
    if (descend) {
        if (after.childCount > before.childCount) {
            tr.insert(
                pos + before.nodeSize - 1,
                after.content.cut(children.reduce((size, child) => size + child.after.nodeSize, 0)),
            );
        }
        for (const child of children.reverse())
            updateNode(tr, child.pos, child.before, child.after, cellTypes);
    } else {
        replaceChildren(tr, pos, before, after);
    }
    if (!before.sameMarkup(after)) tr.setNodeMarkup(pos, undefined, after.attrs, after.marks);
}

function replaceChildren(tr: Transaction, pos: number, before: Node, after: Node) {
    let first = 0;
    let start = 0;
    while (
        first < before.childCount &&
        first < after.childCount &&
        before.child(first).eq(after.child(first))
    ) {
        start += before.child(first++).nodeSize;
    }
    let oldEnd = before.childCount;
    let newEnd = after.childCount;
    let oldSize = before.content.size;
    let newSize = after.content.size;
    while (
        oldEnd > first &&
        newEnd > first &&
        before.child(oldEnd - 1).eq(after.child(newEnd - 1))
    ) {
        oldSize -= before.child(--oldEnd).nodeSize;
        newSize -= after.child(--newEnd).nodeSize;
    }
    if (first !== oldEnd || first !== newEnd) {
        tr.replaceWith(pos + 1 + start, pos + 1 + oldSize, after.content.cut(start, newSize));
    }
}
