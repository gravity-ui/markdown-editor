import {undo} from 'prosemirror-history';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {type ExtensionAuto, WysiwygEditor} from '#core';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Clipboard} from 'src/wysiwyg/extensions/behavior/Clipboard';
import {DataTransferType} from 'src/wysiwyg/extensions/behavior/Clipboard/utils';
import {History} from 'src/wysiwyg/extensions/behavior/History';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {TableCellSelectionExtension} from 'src/wysiwyg/extensions/behavior/TableCellSelection/TableCellSelectionExtension';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {YfmTableAttr} from 'src/wysiwyg/extensions/yfm/YfmTable/YfmTableSpecs/const';
import {TableCellSelection, createTableAdapter, getTableGeometry} from 'src/wysiwyg/utils/table';

import {ClipboardEventMock, DataTransferMock} from '../event-mock';

const editors: WysiwygEditor[] = [];
const formats = [
    {
        name: 'Markdown',
        markup: '| H1 | H2 |\n| --- | --- |\n| source | other |',
        attrs: {'cell-align': 'right'},
    },
    {
        name: 'YFM',
        markup: '#|\n|| H1 | H2 ||\n|| source | other ||\n|#',
        attrs: {[YfmTableAttr.CellAlign]: 'cell-align-bottom-right', [YfmTableAttr.CellBg]: 'red'},
    },
];

beforeEach(() => vi.stubGlobal('ClipboardEvent', ClipboardEventMock));
afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy());
    vi.unstubAllGlobals();
});

describe('third-party table clipboard', () => {
    it.each(formats)('should paste a custom cell into a $name table', ({markup}) => {
        const source = createCustomEditor();
        const target = createEditor(markup);
        selectCells(source, 3);
        selectCells(target, 2);

        pasteCopiedCells(source, target);

        expect(cellTexts(target)).toEqual(['H1', 'H2', 'D', 'other']);
        expect(target.view.state.selection).toBeInstanceOf(TableCellSelection);
        target.doc.check();
    });

    it.each(formats)(
        'should paste a $name cell with supported alignment into a custom table',
        ({markup, attrs}) => {
            const source = createEditor(markup);
            const target = createCustomEditor();
            const cell = tableCells(source)[2];
            source.view.dispatch(
                source.view.state.tr.setNodeMarkup(cell.offset, undefined, {
                    ...cell.node.attrs,
                    ...attrs,
                }),
            );
            selectCells(source, 2);
            selectCells(target, 3);

            pasteCopiedCells(source, target);

            expect(cellTexts(target)).toEqual(['A', 'B', 'C', 'source']);
            expect(target.doc.firstChild?.type.name).toBe('custom_table');
            expect(tableCells(target)[3].node.attrs.align).toBe('right');
            target.doc.check();
        },
    );

    it('should cut a custom row and restore it with one undo', () => {
        const editor = createCustomEditor();
        const original = editor.doc;
        const data = new DataTransferMock();
        selectCells(editor, 0, 1);

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(cellTexts(editor)).toEqual(['C', 'D']);
        expect(data.getData(DataTransferType.Text)).toBe('A\tB');
        expect(undo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(editor.doc.eq(original)).toBe(true);
    });

    it('should paste native cell metadata without replacing target table and row metadata', () => {
        const source = createCustomEditor();
        const target = createCustomEditor();
        const first = tableCells(source)[0];
        source.view.dispatch(
            source.view.state.tr
                .setNodeMarkup(0, undefined, {payload: {label: 'table'}})
                .setNodeMarkup(1, undefined, {payload: {label: 'row'}})
                .setNodeMarkup(first.offset, undefined, {payload: {label: 'cell'}}),
        );
        selectCells(source, 0, 1);
        selectCells(target, 2);

        pasteCopiedCells(source, target);

        const table = target.doc.firstChild;
        expect(table?.type.name).toBe('custom_table');
        expect(table?.attrs.payload).toBeNull();
        expect(table?.lastChild?.attrs.payload).toBeNull();
        expect(tableCells(target)[2].node.attrs.payload).toEqual({label: 'cell'});
        expect(cellTexts(target)).toEqual(['A', 'B', 'A', 'B']);
    });
});

const CustomTable: ExtensionAuto = (builder) => {
    builder
        .addNodeSpec('custom_table', () => ({
            group: 'block',
            content: 'custom_row+',
            attrs: {payload: {default: null}},
            parseDOM: [{tag: 'table[data-custom]'}],
            toDOM: () => ['table', {'data-custom': ''}, ['tbody', 0]],
            ...createTableAdapter({table: 'custom_table', row: 'custom_row', cell: 'custom_cell'}),
        }))
        .addNodeSpec('custom_row', () => ({
            content: 'custom_cell+',
            attrs: {payload: {default: null}},
            parseDOM: [{tag: 'table[data-custom] tr'}],
            toDOM: () => ['tr', 0],
        }))
        .addNodeSpec('custom_cell', () => ({
            content: 'inline*',
            attrs: {align: {default: null}, payload: {default: null}},
            parseDOM: [{tag: 'td', getAttrs: (dom) => ({align: dom.style.textAlign || null})}],
            toDOM: () => ['td', 0],
        }))
        .addMarkdownTokenParserSpec('custom_table', () => ({name: 'custom_table', type: 'block'}))
        .addMarkdownTokenParserSpec('custom_row', () => ({name: 'custom_row', type: 'block'}))
        .addMarkdownTokenParserSpec('custom_cell', () => ({name: 'custom_cell', type: 'block'}))
        .addNodeSerializerSpec('custom_table', () => (state, node) => {
            state.write('<table data-custom>');
            state.renderContent(node);
            state.write('</table>');
            state.closeBlock(node);
        })
        .addNodeSerializerSpec('custom_row', () => (state, node) => {
            state.write('<tr>');
            state.renderContent(node);
            state.write('</tr>');
        })
        .addNodeSerializerSpec('custom_cell', () => (state, node) => {
            state.write('<td>');
            state.renderInline(node);
            state.write('</td>');
        });
};

function createEditor(initialContent = '') {
    const editor = new WysiwygEditor({
        initialContent,
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Clipboard, {})
                .use(Table)
                .use(YfmTable, {controls: false})
                .use(CustomTable)
                .use(History, {})
                .use(TableCellSelectionExtension),
    });
    editors.push(editor);
    return editor;
}

function createCustomEditor() {
    const editor = createEditor();
    const {schema} = editor.view.state;
    const rows = [
        ['A', 'B'],
        ['C', 'D'],
    ].map((values) =>
        schema.node(
            'custom_row',
            null,
            values.map((text) => schema.node('custom_cell', null, schema.text(text))),
        ),
    );
    editor.view.dispatch(
        editor.view.state.tr
            .replaceWith(0, editor.doc.content.size, schema.node('custom_table', null, rows))
            .setMeta('addToHistory', false),
    );
    return editor;
}

function selectCells(editor: WysiwygEditor, first: number, last = first) {
    const cells = tableCells(editor);
    editor.view.dispatch(
        editor.view.state.tr.setSelection(
            TableCellSelection.create(editor.doc, cells[first].offset, cells[last].offset),
        ),
    );
}

function tableCells(editor: WysiwygEditor) {
    const table = editor.doc.firstChild;
    assert(table);
    const geometry = getTableGeometry(table);
    assert(geometry);
    return geometry.cellsInRect({top: 0, left: 0, bottom: geometry.height, right: geometry.width});
}

function cellTexts(editor: WysiwygEditor) {
    return tableCells(editor).map((cell) => cell.node.textContent);
}

function pasteCopiedCells(source: WysiwygEditor, target: WysiwygEditor) {
    const data = new DataTransferMock();
    source.view.dispatchEvent(new ClipboardEventMock('copy', {clipboardData: data}));
    target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));
}
