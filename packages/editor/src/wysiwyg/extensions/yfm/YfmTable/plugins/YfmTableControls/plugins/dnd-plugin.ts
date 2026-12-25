import {Plugin, PluginKey, type Transaction} from '#pm/state';
import {Decoration, DecorationSet} from '#pm/view';
import {cn} from 'src/common/utils/classname';
import {findParentTableFromPos, isTableCellNode} from 'src/wysiwyg/utils/table';
import {mapCellPosition} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';
import {isNonStructuralTr} from 'src/wysiwyg/utils/transaction';

import {getCommonCellBg} from '../commands/set-cell-bg';
import {
    YfmTableDecorationType as DecoType,
    YfmTableDecorationTypeKey as decoTypeKey,
    YfmTableDecorationUniqKey as decoUniqKey,
} from '../const';
import {type SelectedCellPos, getSelectedCellsForColumns, getSelectedCellsForRows} from '../utils';

const b = cn('yfm-table-selected-cell');

type Menu = {type: 'row' | 'column'; pos: number; uniqKey: number};

type DndMeta =
    | {action: 'open-menu'; menu: Menu}
    | {action: 'close-menu'; uniqKey: number}
    | {action: 'drag-rows'; cells: SelectedCellPos[]}
    | {action: 'drag-columns'; cells: SelectedCellPos[]}
    | {action: 'hide'};

const key = new PluginKey<DecorationSet>('yfm-table-dnd-decos');

export function openMenu(tr: Transaction, menu: Menu): Transaction {
    return tr.setMeta(key, {action: 'open-menu', menu} satisfies DndMeta);
}

export function closeMenu(tr: Transaction, uniqKey: number): Transaction {
    return tr.setMeta(key, {action: 'close-menu', uniqKey} satisfies DndMeta);
}

export function selectDraggedRow(tr: Transaction, cells: SelectedCellPos[]): Transaction {
    const meta: DndMeta = {action: 'drag-rows', cells};
    tr.setMeta(key, meta);
    return tr;
}

export function selectDraggedColumn(tr: Transaction, cells: SelectedCellPos[]): Transaction {
    const meta: DndMeta = {action: 'drag-columns', cells};
    tr.setMeta(key, meta);
    return tr;
}

export function clearAllSelections(tr: Transaction): Transaction {
    const meta: DndMeta = {action: 'hide'};
    tr.setMeta(key, meta);
    return tr;
}

export const yfmTableDndPlugin = () => {
    return new Plugin<DecorationSet>({
        key,
        state: {
            init() {
                return DecorationSet.empty;
            },
            apply(tr, value) {
                const meta: DndMeta = tr.getMeta(key);

                if (meta?.action === 'hide') {
                    return DecorationSet.empty;
                }

                if (meta?.action === 'open-menu') {
                    return menuDecorations(tr, meta.menu);
                }

                if (meta?.action === 'close-menu') {
                    const decos = value.find(
                        undefined,
                        undefined,
                        (spec) => spec[decoUniqKey] === meta.uniqKey,
                    );
                    return value.remove(decos).map(tr.mapping, tr.doc);
                }

                if (meta?.action === 'drag-rows' || meta?.action === 'drag-columns') {
                    return DecorationSet.create(
                        tr.doc,
                        meta.cells.map((cell) =>
                            Decoration.node(cell.from, cell.to, {
                                class: b(cell.mods, 'dragged-cell'),
                            }),
                        ),
                    );
                }

                if (!tr.docChanged || value === DecorationSet.empty) return value;
                if (isNonStructuralTr(tr)) return value.map(tr.mapping, tr.doc);

                const [menu] = value.find(undefined, undefined, (spec) => spec.menuTable);
                if (!menu) return value.map(tr.mapping, tr.doc);

                // setNodeMarkup replaces cell boundaries and drops node decorations.
                const {pos, deleted} = mapCellPosition(tr.mapping, menu.from);
                if (deleted) return DecorationSet.empty;
                const table = findParentTableFromPos(tr.doc.resolve(pos));
                if (table?.node === menu.spec.menuTable) return value.map(tr.mapping, tr.doc);

                const type = menu.spec[decoTypeKey] === DecoType.OpenRowMenu ? 'row' : 'column';
                return menuDecorations(tr, {pos, type, uniqKey: menu.spec[decoUniqKey]});
            },
        },
        props: {
            decorations(state) {
                return this.getState(state);
            },
        },
    });
};

function menuDecorations(tr: Transaction, menu: Menu) {
    const {pos, type} = menu;
    const $cell = tr.doc.resolve(pos);
    const table = findParentTableFromPos($cell);
    const node = $cell.nodeAfter;
    if (!table || !node || !isTableCellNode(node)) return DecorationSet.empty;
    const desc = TableDesc.create(table.node)?.bind(table.pos);
    if (!desc) return DecorationSet.empty;

    const row = type === 'row';
    const rowIndex = $cell.index(-1);
    const column = desc.base.rowsDesc[rowIndex].cells.findIndex(
        (cell) => cell.type === 'real' && cell.offset === $cell.parentOffset,
    );
    if (column < 0 || (rowIndex > 0 && column > 0)) return DecorationSet.empty;
    const cells = row
        ? getSelectedCellsForRows(desc, desc.base.getRowRangeByRowIdx(rowIndex))
        : getSelectedCellsForColumns(desc, desc.base.getColumnRangeByColumnIdx(column));
    return DecorationSet.create(tr.doc, [
        Decoration.node(
            pos,
            pos + node.nodeSize,
            {},
            {
                [decoUniqKey]: menu.uniqKey,
                [decoTypeKey]: row ? DecoType.OpenRowMenu : DecoType.OpenColumnMenu,
                menuTable: table.node,
                menuCells: cells,
                currentCellBg: getCommonCellBg(cells, (cell) => cell.node),
            },
        ),
        ...cells.map(({from, to, mods}) =>
            Decoration.node(
                from,
                to,
                {class: b(mods)},
                {
                    [decoUniqKey]: menu.uniqKey,
                    [decoTypeKey]: row ? DecoType.ActivateRowCells : DecoType.ActivateColumnCells,
                },
            ),
        ),
    ]);
}
