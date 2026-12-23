import isNumber from 'is-number';

import type {ExtensionAuto} from '#core';
import type {Node} from '#pm/model';

import {YfmTableAttr, YfmTableNode} from './const';
import {getCellAlignmentAxes} from './utils';

export const YfmTableSerializerSpecs: ExtensionAuto = (builder) => {
    builder
        .addNodeSerializerSpec(YfmTableNode.Table, () => (state, node) => {
            state.ensureNewLine();
            state.write('#|');
            state.ensureNewLine();

            const headerRows = Number(node.attrs[YfmTableAttr.HeaderRows]) || 0;
            if (headerRows > 0) {
                state.write(`|:{header-rows="${headerRows}"}`);
                state.ensureNewLine();
            }

            state.renderContent(node);
            state.write('|#');
            state.ensureNewLine();
            state.closeBlock();
            state.write('\n');
        })
        .addNodeSerializerSpec(YfmTableNode.Body, () => (state, tbody) => {
            const rowspanStack: Record<number, number> = {};

            tbody.forEach((trow) => {
                const firstCellAttrs =
                    rowspanStack[0] > 0 ? '' : serializeCellAttrs(trow.firstChild);
                state.write(`||${firstCellAttrs}`);
                state.ensureNewLine();
                state.write('\n');

                let colIndex = 0;
                trow.forEach((td) => {
                    while (colIndex in rowspanStack && rowspanStack[colIndex] > 0) {
                        state.write(colIndex === 0 ? '^' : '|^');
                        rowspanStack[colIndex]--;
                        colIndex++;
                    }

                    let rowspan = -1;
                    if (isNumber(td.attrs[YfmTableAttr.Rowspan])) {
                        rowspan = Math.max(0, Number.parseInt(td.attrs[YfmTableAttr.Rowspan], 10));
                        rowspanStack[colIndex] = rowspan - 1;
                    }

                    if (colIndex > 0) {
                        const cellAttrs = serializeCellAttrs(td);
                        state.write(cellAttrs ? `|${cellAttrs}` : '|');
                        state.ensureNewLine();
                        state.write('\n');
                    }
                    state.renderContent(td);
                    colIndex++;

                    if (isNumber(td.attrs[YfmTableAttr.Colspan])) {
                        let colspan = Math.max(
                            0,
                            Number.parseInt(td.attrs[YfmTableAttr.Colspan], 10),
                        );
                        while (--colspan > 0) {
                            state.write('|>');
                            if (rowspan > 0) rowspanStack[colIndex] = rowspan - 1;
                            colIndex++;
                        }
                    }
                });

                while (colIndex in rowspanStack && rowspanStack[colIndex] > 0) {
                    state.write(colIndex === 0 ? '^' : '|^');
                    rowspanStack[colIndex]--;
                    colIndex++;
                }

                state.ensureNewLine();
                state.write('||');
                state.ensureNewLine();
            });
        })
        .addNodeSerializerSpec(YfmTableNode.Row, () => (state, node) => {
            console.warn(`Should not serialize ${node.type.name} node via serialize-token`);

            state.write('||');
            state.ensureNewLine();
            state.write('\n');
            state.renderContent(node);
            state.write('||');
            state.ensureNewLine();
        })
        .addNodeSerializerSpec(YfmTableNode.Cell, () => (state, node, parent) => {
            console.warn(`Should not serialize ${node.type.name} node via serialize-token`);

            state.renderContent(node);

            const isLastCellInRow = parent.lastChild === node;
            if (!isLastCellInRow) {
                state.write('|');
                state.ensureNewLine();
                state.write('\n');
            }
        });
};

function serializeCellAttrs(node: Node | null): string {
    if (!node) return '';
    const attrs: string[] = [];
    const cellBg = node.attrs[YfmTableAttr.CellBg];
    const {halign, valign} = getCellAlignmentAxes(node.attrs);
    if (typeof cellBg === 'string') attrs.push(`bg="${escapeQuotedAttr(cellBg)}"`);
    if (halign) attrs.push(`halign="${halign}"`);
    if (valign) attrs.push(`valign="${valign}"`);

    return attrs.length ? `::{${attrs.join(' ')}}` : '';
}

function escapeQuotedAttr(value: string): string {
    return value.replace(/["\\]/g, '\\$&');
}
