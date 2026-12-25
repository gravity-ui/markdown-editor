import {Fragment, type Node, type NodeType, type Schema} from 'prosemirror-model';

import {BaseNode} from 'src/wysiwyg/extensions/base/BaseSchema';

import {createBuildOrigin, createCellInput} from './html';
import type {
    TableMatrixAdapter,
    TableMatrixCell,
    TableMatrixCellInput,
    TableMatrixCellSpec,
    TableMatrixSnapshot,
    TableMatrixSource,
} from './types';

// Use a source returned by a matrix reader or normalizeTableMatrix.
export function createMatrixTable(
    schema: Schema,
    adapter: TableMatrixAdapter,
    source: TableMatrixSource,
): TableMatrixSnapshot | null {
    try {
        const rows: Node[][] = Array.from({length: source.height}, () => []);
        for (const sourceCell of source.cells) {
            const cell = createMatrixCell(schema, adapter, {
                contributions: [sourceCell],
                source: sourceCell,
                origin: source,
                rect: sourceCell.rect,
            });
            if (!cell) return null;
            rows[sourceCell.rect.top].push(cell);
        }
        return adapter.buildTable(schema, {
            operation: 'create',
            rows,
            origin: createBuildOrigin(source),
        });
    } catch {
        return null;
    }
}

export function createMatrixCell(
    schema: Schema,
    adapter: TableMatrixAdapter,
    input: Omit<TableMatrixCellInput, 'html'> & {contributions: readonly TableMatrixCell[]},
): Node | null {
    let spec: TableMatrixCellSpec | null;
    try {
        spec = adapter.cell(schema, createCellInput(input));
    } catch {
        return null;
    }
    if (!spec) return null;
    const {type} = spec;
    const inline = type.inlineContent;
    let content = Fragment.empty;
    for (const [index, cell] of input.contributions.entries()) {
        const value = convertCellContent(schema, type, cell.node);
        if (!value) return null;
        if (inline && index) content = content.append(Fragment.from(schema.text(' ')));
        content = content.append(value);
    }
    if (!inline && !content.childCount)
        content = type.createAndFill(spec.attrs)?.content ?? Fragment.empty;
    return type.validContent(content) ? type.create(spec.attrs, content, spec.marks) : null;
}

function convertCellContent(schema: Schema, type: NodeType, cell: Node): Fragment | null {
    let content = cell.content;
    if (type.inlineContent && !cell.inlineContent) {
        const paragraph = content.firstChild;
        if (
            content.childCount !== 1 ||
            paragraph?.type.name !== BaseNode.Paragraph ||
            !canUnwrapParagraph(paragraph)
        )
            return null;
        content = paragraph.content;
    } else if (!type.inlineContent && cell.inlineContent) {
        const paragraph = schema.nodes[BaseNode.Paragraph];
        if (!paragraph?.validContent(content)) return null;
        content = Fragment.from(paragraph.create(null, content));
    }
    return type.inlineContent && !type.validContent(content) ? null : content;
}

function canUnwrapParagraph(node: Node): boolean {
    return (
        !node.marks.length &&
        Object.entries(node.attrs).every(
            ([name, value]) =>
                name === 'data-line' || value === node.type.spec.attrs?.[name]?.default,
        )
    );
}
