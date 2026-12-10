import {redo, undo, undoDepth} from 'prosemirror-history';
import {DOMSerializer, Fragment, type Node, Slice} from 'prosemirror-model';
import {Plugin, TextSelection} from 'prosemirror-state';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {type Extension, WysiwygEditor, type WysiwygEditorOptions, getLoggerFromState} from '#core';
import {MathSpecs} from 'src/extensions/additional/Math/MathSpecs';
import {latexPastePlugin} from 'src/extensions/additional/Math/latex-paste-plugin';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {Clipboard} from 'src/extensions/behavior/Clipboard';
import {DataTransferType} from 'src/extensions/behavior/Clipboard/utils';
import {History} from 'src/extensions/behavior/History';
import {ReactRendererExtension} from 'src/extensions/behavior/ReactRenderer';
import {TableCellSelectionExtension} from 'src/extensions/behavior/TableCellSelection/TableCellSelectionExtension';
import {
    BlockquoteSpecs,
    blockquoteNodeName,
} from 'src/extensions/markdown/Blockquote/BlockquoteSpecs';
import {Bold} from 'src/extensions/markdown/Bold';
import {Code} from 'src/extensions/markdown/Code';
import {CodeBlockSpecs} from 'src/extensions/markdown/CodeBlock/CodeBlockSpecs';
import {ImageSpecs} from 'src/extensions/markdown/Image/ImageSpecs';
import {LinkSpecs} from 'src/extensions/markdown/Link/LinkSpecs';
import {Table, TableNode} from 'src/extensions/markdown/Table';
import {YfmTable, YfmTableNode} from 'src/extensions/yfm/YfmTable';
import {YfmTableSpecs} from 'src/extensions/yfm/YfmTable/YfmTableSpecs';
import {mergeSelectedCells} from 'src/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/merge-selected-cells';
import {splitSelectedCells} from 'src/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/split-selected-cells';
import {TabsNode, YfmTabsSpecs} from 'src/extensions/yfm/YfmTabs/YfmTabsSpecs';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {getTableGeometry} from 'src/table-utils/cell-selection/geometry';
import {TableCellSelection} from 'src/table-utils/cell-selection/selection';

import {dispatchPasteEvent} from '../dispatch-event';
import {ClipboardEventMock, DataTransferMock} from '../event-mock';
import {tableSelectionBuilders} from '../yfm-table-selection';

const editors: WysiwygEditor[] = [];
beforeEach(() => vi.stubGlobal('ClipboardEvent', ClipboardEventMock));
afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy());
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('matrix clipboard integration', () => {
    it.each(['editor', 'html'])(
        'should merge each axis when pasting selected cells from %s',
        (format) => {
            const source = createEditor({initialContent: '#|\n||::{valign="center"} A ||\n|#'});
            selectCells(source, 0);
            const data = copySelection(source);
            const target = createEditor({
                initialContent: '#|\n||::{halign="end" valign="bottom"} X ||\n|#',
            });
            selectCells(target, 0);
            if (format === 'html') {
                dispatchPasteEvent(target.view, {
                    [DataTransferType.Html]: data.getData(DataTransferType.Html),
                });
            } else {
                target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));
            }

            expect(cellTexts(target)).toEqual(['A']);
            expect(tableCells(target)[0].node.attrs).toMatchObject({
                'data-halign': 'end',
                'data-valign': 'center',
            });
        },
    );

    it.each([false, true])(
        'should paste a table at a marked cursor with cell selection enabled=%s',
        (enabled) => {
            const editor = createEditor({
                enabled,
                initialContent: '**beforeafter**',
                extra: (builder) => builder.use(Bold, {}),
            });
            const paragraph = editor.doc.child(0);
            editor.view.dispatch(
                editor.view.state.tr.setSelection(TextSelection.create(editor.doc, 7)),
            );

            dispatchPasteEvent(editor.view, {
                [DataTransferType.Html]: '<table><tr><td>X</td><td>Y</td></tr></table>',
            });

            expect(editor.doc.childCount).toBe(3);
            expect(editor.doc.child(0)).toMatchNode(paragraph.cut(0, 6));
            expect(editor.doc.child(2)).toMatchNode(paragraph.cut(6));
            const table = editor.doc.child(1);
            expect(getTableGeometry(table)).not.toBeNull();
            expect(table.textContent).toBe('XY');
            expect(table.marks).toEqual([]);
            expect(editor.view.state.selection).toBeInstanceOf(
                enabled ? TableCellSelection : TextSelection,
            );
            editor.doc.check();
        },
    );

    it.each([
        {action: 'merge', command: mergeSelectedCells, second: 'B', end: 1},
        {action: 'split', command: splitSelectedCells, second: '>', end: 0},
    ])(
        'should copy the $action result into another YFM table',
        ({action, command, second, end}) => {
            const source = createEditor({
                initialContent: `#|\n||::{bg="blue" align="center"}\nA | ${second} ||\n|#`,
            });
            const target = createEditor({initialContent: '#|\n|| X | Y ||\n|#'});
            selectCells(source, 0, end);
            expect(command(source.view.state, source.view.dispatch)).toBe(true);
            const data = new DataTransferMock();
            source.view.dispatchEvent(new ClipboardEventMock('copy', {clipboardData: data}));
            selectCells(target, 0);
            target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            const {doc, table, body, row, cell, p} = tableSelectionBuilders;
            const attrs = {'data-bg': 'blue', 'data-halign': 'center', 'data-valign': 'center'};
            const expectedRow =
                action === 'merge'
                    ? row(cell({...attrs, colspan: '2'}, p('A'), p('B')))
                    : row(cell(attrs, p('A')), cell(attrs, p()));
            expect(target.doc).toMatchNodeJson(doc(table(body(expectedRow))));
        },
    );

    it.each([
        {
            name: 'a DOM event',
            paste: (editor: WysiwygEditor, html: string) =>
                dispatchPasteEvent(editor.view, {[DataTransferType.Html]: html}),
        },
        {
            name: 'pasteHTML',
            paste: (editor: WysiwygEditor, html: string) => editor.view.pasteHTML(html),
        },
    ])(
        'should paste one HTML cell once through $name and preserve the rest of the selection',
        ({paste}) => {
            const editor = createEditor();
            selectCells(editor, 0, 3);

            paste(editor, '<table><tr><td>X</td></tr></table>');

            expect(cellTexts(editor)).toEqual(['X', 'B', 'C', 'D']);
            expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
            expect(editor.view.state.selection.ranges).toHaveLength(1);
            editor.doc.check();
        },
    );

    const spreadsheetRow = '<table><tr><td colspan="2">X</td><td>Y</td></tr></table>';
    it.each([
        [
            'Google Sheets',
            `<google-sheets-html-origin><style>td{}</style>${spreadsheetRow}</google-sheets-html-origin>`,
        ],
        ['Excel', `<html><head><style>td{}</style></head><body>${spreadsheetRow}</body></html>`],
    ])('should paste one spreadsheet row from %s at its original width', (_name, html) => {
        const editor = createEditor({
            initialContent: '| A | B | C |\n| --- | --- | --- |\n| D | E | F |',
            withYfm: false,
        });
        selectCells(editor, 0);
        dispatchPasteEvent(editor.view, {[DataTransferType.Html]: html});

        expect(cellTexts(editor)).toEqual(['X', '', 'Y', 'D', 'E', 'F']);
    });

    const singleCell = '<table><tr><td>ONE</td></tr></table>';
    it.each([
        ['a plain wrapper', `<div>${singleCell}</div>`],
        ['a styled wrapper', `<div class="table-container">${singleCell}</div>`],
        ['a directional wrapper', `<div dir="ltr">${singleCell}</div>`],
        ['a section', `<section>${singleCell}</section>`],
        ['a closed PM body cell', '<table data-pm-slice="0 0 []"><tr><td>ONE</td></tr></table>'],
    ])('should paste %s without overwriting the row below', (source, html) => {
        const editor = createEditor({
            initialContent: '| x | B |\n| --- | --- |\n| IMPORTANT | D |',
            withYfm: false,
        });
        selectCells(editor, 0);

        if (source === 'a closed PM body cell') editor.view.pasteHTML(html);
        else dispatchPasteEvent(editor.view, {[DataTransferType.Html]: html});

        expect(cellTexts(editor)).toEqual(['ONE', 'B', 'IMPORTANT', 'D']);
        expect(editor.view.state.selection.ranges).toHaveLength(1);
    });

    it('should keep a pasted table inside a YFM tab panel', () => {
        const editor = createEditor({
            initialContent: '',
            withYfm: false,
            extra: (builder) => builder.use(YfmTabsSpecs, {}),
        });

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Html]: `<div class="yfm-tab-panel">${singleCell}</div>`,
        });

        expect(editor.doc.firstChild?.type.name).toBe(TabsNode.TabPanel);
        expect(editor.doc.firstChild?.firstChild?.type.name).toBe(TableNode.Table);
        expect(editor.doc.textContent).toBe('ONE');
    });

    it('should prefer a wrapped HTML table when the parser declines its wrapper', () => {
        const editor = createEditor({
            initialContent: '| x |\n| --- |\n| IMPORTANT |',
            withYfm: false,
            extra: (builder) =>
                builder.use(BlockquoteSpecs).overrideNodeSpec(blockquoteNodeName, (spec) => ({
                    ...spec,
                    parseDOM: [
                        {
                            tag: 'div',
                            getAttrs: (node) => (node.classList.contains('quote') ? null : false),
                        },
                    ],
                })),
        });
        selectCells(editor, 0);

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Html]: `<div dir="ltr">${singleCell}</div>`,
            [DataTransferType.Yfm]: 'OTHER',
        });

        expect(cellTexts(editor)).toEqual(['ONE', 'IMPORTANT']);
    });

    it.each(['html', 'json', 'markup'] as const)(
        'should use the final transformed %s slice exactly once',
        (format) => {
            const transform = vi.fn(
                (_slice: Slice, view: WysiwygEditor['view']) =>
                    new Slice(Fragment.from(view.state.schema.text('filtered')), 0, 0),
            );
            const editor = createEditor({
                extra: (builder) =>
                    builder.addPlugin(() => new Plugin({props: {transformPasted: transform}})),
            });
            selectCells(editor, 0);
            const data = new DataTransferMock();
            if (format === 'json') {
                editor.view.dispatchEvent(new ClipboardEventMock('copy', {clipboardData: data}));
            } else if (format === 'markup') {
                data.setData(DataTransferType.Yfm, '#|\n|| A ||\n|#');
            } else {
                data.setData(DataTransferType.Html, '<table><tr><td>A</td></tr></table>');
            }
            selectCells(editor, 1);
            editor.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            expect(transform).toHaveBeenCalledTimes(1);
            expect(cellTexts(editor)).toEqual(['A', 'filtered', 'C', 'D']);
        },
    );

    it('should respect a plugin that removes a table from a programmatic paste', () => {
        const editor = createEditor({
            extra: (builder) =>
                builder.addPlugin(() => new Plugin({props: {transformPasted: () => Slice.empty}})),
        });
        selectCells(editor, 0);
        editor.view.pasteHTML('<table><tr><td>discarded</td></tr></table>');
        expect(cellTexts(editor)).toEqual(['', 'B', 'C', 'D']);
    });

    it.each([
        '<p>HTML</p><!-- <table> -->',
        `<div class="math-block">${singleCell}</div>`,
        '<p>before</p><table><tr><td>cell</td></tr></table><p>after</p>',
    ])('should prefer editor markup for a fragment without a standalone table: %s', (html) => {
        const editor = createEditor({
            initialContent: '',
            extra: (builder) => builder.use(MathSpecs),
        });
        dispatchPasteEvent(editor.view, {
            [DataTransferType.Html]: html,
            [DataTransferType.Yfm]: 'from markup',
            [DataTransferType.Text]: 'plain text',
        });
        expect(editor.doc.textContent).toBe('from markup');
    });

    it('should keep mixed HTML together when its plain text looks like a pipe table', () => {
        const editor = createEditor({initialContent: ''});
        dispatchPasteEvent(editor.view, {
            [DataTransferType.Html]:
                '<div><p>before</p><table><tr><td>cell</td></tr></table><p>after</p></div>',
            [DataTransferType.Text]: '| H |\n| --- |\n| fallback |',
        });
        expect(editor.doc.textContent).toBe('beforecellafter');
    });

    it.each([false, true])(
        'should paste a markup table into cells only when enabled=%s',
        (enabled) => {
            const pasteFileHandler = vi.fn();
            const editor = createEditor({enabled, pasteFileHandler});
            selectCells(editor, 0, 3);
            const data = new DataTransferMock();
            data.setData(DataTransferType.Yfm, '#|\n|| X ||\n|#');
            const file = new File(['image'], 'example.png', {type: 'image/png'});
            Object.defineProperty(data, 'files', {value: [file]});

            editor.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            expect(cellTexts(editor)).toEqual(enabled ? ['X', 'B', 'C', 'D'] : ['', '', '', 'X']);
            expect(pasteFileHandler).toHaveBeenCalledExactlyOnceWith(file);
            expect(editor.view.state.selection instanceof TableCellSelection).toBe(enabled);
            editor.doc.check();
        },
    );

    it.each([false, true])(
        'should expand Markdown spans when another table rule declines HTML with getAttrs=%s',
        (rejectsHtml) => {
            const editor = createEditor({
                initialContent: '| H1 | H2 | H3 |\n| --- | --- | --- |\n| x | y | z |',
                extra(builder) {
                    for (const name of Object.values(YfmTableNode)) {
                        builder.overrideNodeSpec(name, (spec) => ({
                            ...spec,
                            parseDOM:
                                rejectsHtml && name === YfmTableNode.Table
                                    ? [{tag: 'table', priority: 200, getAttrs: () => false}]
                                    : [{tag: `custom-${name}`}],
                        }));
                    }
                },
            });
            selectCells(editor, 3, 5);

            editor.view.pasteHTML('<table><tr><td colspan="2">A</td><td>B</td></tr></table>');

            expect(cellTexts(editor)).toEqual(['H1', 'H2', 'H3', 'A', '', 'B']);
        },
    );

    it.each(['align="right"', 'data-halign="end"', 'data-halign="end" align="left"'])(
        'should apply first-row %s to Markdown columns',
        (alignment) => {
            const editor = createEditor({initialContent: '', withYfm: false});

            editor.view.pasteHTML(
                `<table><tr><th ${alignment}>A</th><th align="left">B</th></tr>` +
                    '<tr><td align="left">C</td><td align="right">D</td></tr></table>',
            );

            expect(cellTexts(editor)).toEqual(['A', 'B', 'C', 'D']);
            expect(tableCells(editor).map((cell) => cell.node.attrs['cell-align'])).toEqual([
                'right',
                'left',
                'right',
                'left',
            ]);
            expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
            editor.doc.check();
        },
    );

    it('should paste a table section from an extension without a matrix adapter', () => {
        const editor = createEditor({
            initialContent: '',
            withYfm: false,
            extra: (builder) => builder.use(YfmTableSpecs, {}),
        });
        editor.view.pasteHTML('<tbody><tr><td>other</td></tr></tbody>');
        expect(editor.doc.firstChild?.type.name).toBe('yfm_tbody');
        expect(editor.doc.textContent).toBe('other');
    });

    it('should preserve a complete HTML table with specs alone', () => {
        const editor = createEditor({
            initialContent: '',
            withYfm: false,
            extra: (builder) => builder.use(YfmTableSpecs, {}),
        });
        editor.view.pasteHTML('<table><tr><td colspan="2"><p>A</p><p>B</p></td></tr></table>');
        let cell: Node | undefined;
        editor.doc.descendants((node) => {
            if (node.type.name === YfmTableNode.Cell) cell = node;
        });
        expect({table: editor.doc.firstChild?.type.name, cell: cell?.toJSON()}).toMatchObject({
            table: YfmTableNode.Table,
            cell: {attrs: {colspan: '2'}, content: [{type: 'paragraph'}, {type: 'paragraph'}]},
        });
        editor.doc.check();
    });

    it.each(['row', 'table'])(
        'should refuse a malformed Markdown %s produced by a paste transform',
        (kind) => {
            const editor = createEditor({initialContent: '', withYfm: false});
            const {schema} = editor.view.state;
            editor.view.setProps({
                transformPasted(slice) {
                    const row = schema.nodes.tr.create(null, slice.content);
                    const node = kind === 'row' ? row : schema.nodes.table.create(null, row);
                    return new Slice(Fragment.from(node), 0, 0);
                },
            });
            const before = editor.doc;
            editor.view.pasteHTML('<p>broken</p>');
            expect(editor.doc.eq(before)).toBe(true);
        },
    );

    it('should paste a YFM body row into a Markdown-only editor through its HTML fallback', () => {
        const source = createEditor();
        selectCells(source, 0, 1);
        const data = copySelection(source);
        const target = createEditor({
            withYfm: false,
            initialContent: '| H | H |\n| --- | --- |\n| X | Y |',
        });
        selectCells(target, 2);

        target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

        expect(cellTexts(target)).toEqual(['H', 'H', 'A', 'B']);
        expect(target.view.state.selection.ranges).toHaveLength(2);
    });

    it.each(['markdown', 'yfm', 'yfm-specs'])(
        'should paste copied YFM HTML into Markdown with %s extensions',
        (extensions) => {
            const source = createEditor();
            const {schema} = source.view.state;
            const paragraph = (text: string) => schema.node('paragraph', null, schema.text(text));
            const table = schema.node(
                'yfm_table',
                null,
                schema.node(
                    'yfm_tbody',
                    null,
                    schema.node('yfm_tr', null, [
                        schema.node('yfm_td', {colspan: '2'}, [paragraph('A'), paragraph('B')]),
                        schema.node('yfm_td', null, paragraph('C')),
                    ]),
                ),
            );
            source.view.dispatch(
                source.view.state.tr.replaceWith(0, source.doc.content.size, table),
            );
            selectCells(source, 0, 1);
            const data = copySelection(source);
            const target = createEditor({
                initialContent: '| H1 | H2 | H3 |\n| --- | --- | --- |\n| X | Y | Z |',
                withYfm: extensions === 'yfm',
                extra:
                    extensions === 'yfm-specs'
                        ? (builder) => builder.use(YfmTableSpecs, {})
                        : undefined,
            });
            selectCells(target, 3);
            const original = target.doc.child(0);

            dispatchPasteEvent(target.view, {
                [DataTransferType.Html]: data.getData(DataTransferType.Html),
            });

            if (extensions === 'yfm') {
                expect(target.doc.childCount).toBe(2);
                expect(target.doc.firstChild).toMatchNode(original);
                expect(target.doc.child(1).toJSON()).toEqual(table.toJSON());
            } else {
                expect(target.doc.childCount).toBe(1);
                expect(cellTexts(target)).toEqual([
                    'H1',
                    'H2',
                    'H3',
                    ...(extensions === 'markdown' ? ['A B', '', 'C'] : ['A B C', 'Y', 'Z']),
                ]);
            }
            target.doc.check();
        },
    );

    it.each([false, true])(
        'should reject unserializable clipboard JSON with HTML fallback=%s',
        (withHtml) => {
            const source = createEditor({
                initialContent: '#|\n|| [A](https://example.com) ||\n|#',
                extra: (builder) => builder.use(LinkSpecs),
            });
            selectCells(source, 0);
            const data = copySelection(source);
            const payload = JSON.parse(data.getData(DataTransferType.Metadata));
            data.setData(
                DataTransferType.Metadata,
                JSON.stringify(payload, (key, value) => (key === 'href' ? 123 : value)),
            );
            if (!withHtml) data.clearData(DataTransferType.Html);
            const target = createEditor({
                initialContent: '',
                extra: (builder) => builder.use(LinkSpecs),
            });

            target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            expect(target.doc.textContent).toBe(withHtml ? 'A' : '');
            expect(target.getValue()).toBe(withHtml ? source.getValue() : '');
        },
    );

    it.each([
        {background: null, transformed: false},
        {background: 'blue', transformed: false},
        {background: 'blue', transformed: true},
    ])(
        'should paste YFM clipboard JSON over $background with transformed=$transformed',
        ({background, transformed}) => {
            const source = createMetadataEditor('#|\n||::{bg="custom"} A ||\n|#');
            setTableMetadata(source);
            selectCells(source, 0);
            if (transformed)
                source.view.setProps({
                    transformCopied: (slice) =>
                        new Slice(slice.content, slice.openStart, slice.openEnd),
                });
            const metadata = copySelection(source).getData(DataTransferType.Metadata);
            expect(metadata).toContain(transformed ? '"data-bg":null' : '"data-bg":"custom"');

            const target = createMetadataEditor(
                background ? `#|\n||::{bg="${background}"} Old ||\n|#` : '',
            );
            if (background) selectCells(target, 0);
            dispatchPasteEvent(target.view, {[DataTransferType.Metadata]: metadata});

            const {node} = tableCells(target)[0];
            expect(node.attrs).toMatchObject({
                'data-bg': background,
                payload: tableCells(source)[0].node.attrs.payload,
            });
            expect(node.textContent).toBe('A');
        },
    );

    it.each([
        {colspan: 1000, enabled: true},
        {colspan: 1001, enabled: true},
        {colspan: 1500, enabled: true},
        {colspan: 1500, enabled: false},
    ])(
        'should preserve a standalone YFM table with colspan=$colspan and enabled=$enabled',
        ({colspan, enabled}) => {
            const editor = createEditor({initialContent: '', withMarkdown: false, enabled});
            const markup = `#|\n||\n\nA\n\n${'|>'.repeat(colspan - 1)}\n||\n|#\n\n`;

            dispatchPasteEvent(editor.view, {[DataTransferType.Yfm]: markup});

            expect(editor.doc.textContent).toBe('A');
            expect(editor.getValue()).toBe(markup);
            expect(editor.view.state.selection).toBeInstanceOf(
                enabled && colspan === 1000 ? TableCellSelection : TextSelection,
            );
        },
    );

    it.each(['outside a table', 'in selected cells'])(
        'should preserve a nested YFM table with an oversized colspan %s',
        (target) => {
            const inTable = target === 'in selected cells';
            const editor = createEditor({
                initialContent: inTable ? '#|\n|| A | B | Keep ||\n|#' : '',
                withMarkdown: false,
            });
            if (inTable) selectCells(editor, 0);
            const markup = `#|\n|| Outer |\n\n#|\n||::{bg="custom"}\nInner ${'|>'.repeat(1000)} ||\n|#\n\n||\n|#`;

            dispatchPasteEvent(editor.view, {[DataTransferType.Yfm]: markup});

            const {doc, table, body, row, cell, p} = tableSelectionBuilders;
            const inner = table(body(row(cell({colspan: '1001'}, p('Inner')))));
            const cells = [cell(p('Outer')), cell(inner)];
            if (inTable) cells.push(cell(p('Keep')));
            expect(editor.doc).toMatchNodeJson(doc(table(body(row(...cells)))));
            expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
        },
    );

    it('should refuse an oversized YFM colspan when pasting into selected cells', () => {
        const editor = createEditor({withMarkdown: false});
        selectCells(editor, 0, 3);
        const before = editor.view.state;

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Yfm]: `#|\n|| A ${'|>'.repeat(1499)} ||\n|#`,
        });

        expect(editor.doc).toMatchNode(before.doc);
        expect(editor.view.state.selection.eq(before.selection)).toBe(true);
        expect(undoDepth(editor.view.state)).toBe(0);
    });

    it.each([
        {version: 1, tableMatrix: {version: 2}},
        {version: 1, tableMatrix: {version: 1, slice: null, rect: {}}},
        {version: 1, other: {version: 1}},
    ])('should use ordinary paste for unsupported or unrelated metadata: %j', (metadata) => {
        const editor = createEditor();
        selectCells(editor, 0, 3);
        dispatchPasteEvent(editor.view, {
            [DataTransferType.Metadata]: JSON.stringify(metadata),
            [DataTransferType.Text]: 'ordinary text',
        });
        expect(cellTexts(editor)).toEqual(['', '', '', 'ordinary text']);
    });

    it('should keep pasteText and contentHandler.insert on the ordinary path', () => {
        const editor = createEditor();
        selectCells(editor, 0, 3);
        editor.view.pasteText('| X |\n| --- |\n| Y |');
        expect(cellTexts(editor)).toEqual(['', '', '', '| X || --- || Y |']);

        selectCells(editor, 0, 3);
        editor.insert('plain');
        expect(cellTexts(editor)).toEqual(['', '', '', 'plain']);
    });

    it('should preserve the old paste path when the feature is disabled', () => {
        const editor = createEditor({enabled: false});
        selectCells(editor, 0, 3);

        editor.view.pasteHTML('<table><tr><td>X</td></tr></table>');

        expect(cellTexts(editor)).toEqual(['', '', '', 'X']);
    });

    it.each([false, true])(
        'should preserve a standalone one-cell table only when matrix paste is enabled=%s',
        (enabled) => {
            const editor = createEditor({initialContent: '', enabled});

            editor.view.pasteHTML('<table><tr><td>A</td></tr></table>');

            expect(editor.doc.childCount).toBe(1);
            expect(editor.doc.firstChild!.type.name).toBe(enabled ? 'yfm_table' : 'paragraph');
            expect(editor.doc.textContent).toBe('A');
            if (enabled) {
                expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
                expect(editor.view.state.selection.ranges).toHaveLength(1);
            } else {
                expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
            }
        },
    );

    it('should separate paste from input on both sides and send two change notifications', () => {
        const onChange = vi.fn();
        const onDocChange = vi.fn();
        const editor = createEditor({onChange, onDocChange});
        editor.view.dispatch(editor.view.state.tr.insertText('before'));
        const before = editor.doc;
        selectCells(editor, 0);
        onChange.mockClear();
        onDocChange.mockClear();

        editor.view.pasteHTML('<table><tr><td>X</td></tr></table>');

        expect(onChange).toHaveBeenCalledTimes(2);
        expect(onDocChange).toHaveBeenCalledTimes(1);
        const pasted = editor.doc;
        const cell = tableCells(editor)[0];
        editor.view.dispatch(
            editor.view.state.tr
                .setSelection(TextSelection.create(editor.doc, cell.offset + 2))
                .insertText('after'),
        );
        expect(undoDepth(editor.view.state)).toBe(3);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(pasted)).toBe(true);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
        redo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(pasted)).toBe(true);
    });

    it.each([
        {name: 'Markdown', markup: '| A | B |\n| --- | --- |\n| C | D |'},
        {name: 'YFM', markup: '#|\n|| A | B ||\n|| C | D ||\n|#'},
    ])('should grow a $name table in one undo event and select only pasted cells', ({markup}) => {
        const editor = createMetadataEditor(markup);
        setTableMetadata(editor);
        selectCells(editor, 3);
        const before = editor.view.state;

        editor.view.pasteHTML(
            '<table><tr><td>X</td><td>Y</td></tr><tr><td>Z</td><td>W</td></tr></table>',
        );

        const pasted = editor.view.state;
        expect(cellTexts(editor)).toEqual(['A', 'B', '', 'C', 'X', 'Y', '', 'Z', 'W']);
        expect(pasted.selection).toBeInstanceOf(TableCellSelection);
        expect(pasted.selection.ranges).toHaveLength(4);
        expect(undoDepth(pasted)).toBe(undoDepth(before) + 1);
        expect(editor.doc.child(0).attrs).toEqual(before.doc.child(0).attrs);
        expect(undo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(editor.doc.eq(before.doc)).toBe(true);
        expect(editor.view.state.selection.eq(before.selection)).toBe(true);
        expect(redo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(editor.doc.eq(pasted.doc)).toBe(true);
        expect(editor.view.state.selection.eq(pasted.selection)).toBe(true);
        editor.doc.check();
    });

    it.each([false, true])(
        'should merge final parsed source formatting after transform=%s',
        (transform) => {
            const editor = createEditor({initialContent: '#|\n|| A ||\n|#'});
            const cell = tableCells(editor)[0];
            editor.view.dispatch(
                editor.view.state.tr.setNodeMarkup(cell.offset, undefined, {
                    ...cell.node.attrs,
                    'data-cell-align': 'cell-align-bottom-left',
                    'data-bg': 'yellow',
                }),
            );
            selectCells(editor, 0);
            if (transform)
                editor.view.setProps({
                    transformPasted(slice) {
                        const table = slice.content.child(0);
                        const body = table.child(0);
                        const row = body.child(0);
                        const source = row.child(0);
                        const replacement = source.type.create(
                            {...source.attrs, 'data-halign': null, 'data-bg': 'blue'},
                            source.content,
                        );
                        const updatedRow = row.copy(Fragment.from(replacement));
                        const updatedBody = body.copy(Fragment.from(updatedRow));
                        return new Slice(
                            Fragment.from(table.copy(Fragment.from(updatedBody))),
                            0,
                            0,
                        );
                    },
                });

            editor.view.pasteHTML('<table><tr><td style="text-align: right">X</td></tr></table>');

            expect(tableCells(editor)[0].node.attrs).toMatchObject({
                'data-halign': transform ? 'start' : 'end',
                'data-valign': 'bottom',
                'data-bg': transform ? 'blue' : 'yellow',
            });
            expect(cellTexts(editor)).toEqual(['X']);
        },
    );

    it('should keep synchronous normalization in the paste undo event', () => {
        const editor = createEditor({
            extra: (builder) =>
                builder.addPlugin(
                    () =>
                        new Plugin({
                            appendTransaction(transactions, _old, state) {
                                const pasted = transactions.some(
                                    (tr) =>
                                        tr.docChanged &&
                                        tr.getMeta('paste') === true &&
                                        tr.getMeta('uiEvent') === 'paste',
                                );
                                if (!pasted) return null;
                                const cell = getTableGeometry(state.doc.firstChild!)!.cellAt(0, 0)!;
                                return state.tr.insertText('!', cell.offset + 3);
                            },
                        }),
                ),
        });
        selectCells(editor, 0);
        const before = editor.doc;
        editor.view.pasteHTML('<table><tr><td>X</td></tr></table>');
        expect(cellTexts(editor)[0]).toBe('X!');
        expect(undoDepth(editor.view.state)).toBe(1);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
    });

    it.each([
        {name: 'Markdown', markup: '| A | B |\n| --- | --- |\n| C | D |'},
        {name: 'YFM', markup: '#|\n|| A | B ||\n|| C | D ||\n|#'},
    ])('should copy $name metadata and preserve it in its own format', ({markup}) => {
        const source = createMetadataEditor(markup);
        setTableMetadata(source);
        selectCells(source, 0, 3);
        const data = copySelection(source);

        expect(data.getData(DataTransferType.Text)).toBe('A\tB\nC\tD');
        const target = createMetadataEditor('');
        target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));
        expect(target.doc.child(0).toJSON()).toEqual(source.doc.child(0).toJSON());
        target.doc.check();
    });

    it.each([
        {name: 'header-only', first: 0, text: 'AB', transforms: false},
        {name: 'body-only', first: 2, text: 'CD', transforms: false},
        {name: 'header-only with both transforms', first: 0, text: 'AB', transforms: true},
        {name: 'body-only with both transforms', first: 2, text: 'CD', transforms: true},
    ])('should preserve $name Markdown table metadata', ({first, text, transforms}) => {
        const source = createMetadataEditor('| A | B |\n| --- | --- |\n| C | D |');
        setTableMetadata(source);
        selectCells(source, first, first + 1);
        const target = createMetadataEditor('');
        const inputs: Slice[] = [];
        if (transforms) {
            const transform = (slice: Slice, view: WysiwygEditor['view']) => {
                inputs.push(slice);
                return Slice.fromJSON(view.state.schema, slice.toJSON());
            };
            source.view.setProps({transformCopied: transform});
            target.view.setProps({transformPasted: transform});
        }

        target.view.dispatchEvent(
            new ClipboardEventMock('paste', {clipboardData: copySelection(source)}),
        );

        expect(target.doc.child(0).attrs).toEqual(source.doc.child(0).attrs);
        expect(target.doc.child(0).textContent).toBe(text);
        expect(inputs).toHaveLength(transforms ? 2 : 0);
        for (const slice of inputs) {
            expect(slice.openStart).toBe(0);
            expect(slice.openEnd).toBe(0);
            expect(slice.content.childCount).toBe(1);
            expect(slice.content.child(0).type.name).toBe('tbody');
            expect(slice.content.child(0).childCount).toBe(1);
            expect(slice.content.child(0).textContent).toBe(text);
        }
        target.doc.check();
    });

    it('should use current table metadata when a transform reuses a slice', () => {
        const source = createMetadataEditor('| A | B |\n| --- | --- |\n| C | D |');
        const slice = new Slice(Fragment.from(source.doc.child(0).child(1)), 0, 0);
        source.view.setProps({transformCopied: () => slice});

        for (const payload of ['first', 'second']) {
            source.view.dispatch(source.view.state.tr.setNodeMarkup(0, undefined, {payload}));
            selectCells(source, 2, 3);
            const target = createMetadataEditor('');
            target.view.dispatchEvent(
                new ClipboardEventMock('paste', {clipboardData: copySelection(source)}),
            );

            expect(target.doc.child(0).attrs.payload).toBe(payload);
            expect(target.doc.child(0).textContent).toBe('CD');
        }
    });

    it.each([
        {hook: 'transformCopied', payload: 'replacement'},
        {hook: 'transformCopied', payload: null},
        {hook: 'transformPasted', payload: 'replacement'},
        {hook: 'transformPasted', payload: null},
    ] as const)(
        'should prefer full table metadata from $hook with payload=$payload',
        ({hook, payload}) => {
            const source = createMetadataEditor('| A | B |\n| --- | --- |\n| C | D |');
            setTableMetadata(source);
            selectCells(source, 2, 3);
            const target = createMetadataEditor('');
            const editor = hook === 'transformCopied' ? source : target;
            editor.view.setProps({
                [hook]: (_slice: Slice, view: WysiwygEditor['view']) => {
                    const table = source.doc.child(0).toJSON();
                    table.attrs.payload = payload;
                    return new Slice(Fragment.from(view.state.schema.nodeFromJSON(table)), 0, 0);
                },
            });

            target.view.dispatchEvent(
                new ClipboardEventMock('paste', {clipboardData: copySelection(source)}),
            );

            expect(target.doc.child(0).attrs.payload).toBe(payload);
            expect(target.doc.child(0).textContent).toBe('ABCD');
            target.doc.check();
        },
    );

    it.each([
        {
            name: 'Markdown to YFM',
            sourceMarkup: '| A | B |\n| --- | --- |\n| C | D |',
            targetMarkup: '#|\n|| old | old ||\n|| old | old ||\n|#',
        },
        {
            name: 'YFM to Markdown',
            sourceMarkup: '#|\n|| A | B ||\n|| C | D ||\n|#',
            targetMarkup: '| old | old |\n| --- | --- |\n| old | old |',
        },
    ])('should drop unknown table metadata when copying $name', ({sourceMarkup, targetMarkup}) => {
        const source = createMetadataEditor(sourceMarkup);
        setTableMetadata(source);
        selectCells(source, 0, 3);
        const data = copySelection(source);
        const target = createMetadataEditor(targetMarkup);
        const tableType = target.doc.child(0).type;
        selectCells(target, 0);

        target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

        expect(cellTexts(target)).toEqual(['A', 'B', 'C', 'D']);
        expect(target.doc.child(0).type).toBe(tableType);
        target.doc.descendants((node) => {
            if ('payload' in node.attrs) expect(node.attrs.payload).toBeNull();
        });
        target.doc.check();
    });

    it.each([
        {
            name: 'Markdown to Markdown',
            sourceMarkup: '| A | B |\n| --- | --- |\n| C | D |',
            targetMarkup: '| old | old |\n| --- | --- |\n| old | old |',
            invalid: {'cell-align': 'invalid'},
            expected: {'cell-align': 'left', payload: 'source'},
        },
        {
            name: 'YFM to YFM',
            sourceMarkup: '#|\n|| A | B ||\n|| C | D ||\n|#',
            targetMarkup: '#|\n|| old | old ||\n|| old | old ||\n|#',
            invalid: {'data-cell-align': 42, 'data-bg': {color: 'red'}},
            expected: {'data-cell-align': null, 'data-bg': null, payload: 'source'},
        },
        {
            name: 'Markdown to YFM',
            sourceMarkup: '| A | B |\n| --- | --- |\n| C | D |',
            targetMarkup: '#|\n|| old | old ||\n|| old | old ||\n|#',
            invalid: {'cell-align': 'invalid'},
            expected: {'data-halign': 'start', 'data-valign': null, 'data-bg': null, payload: null},
        },
        {
            name: 'YFM to Markdown',
            sourceMarkup: '#|\n|| A | B ||\n|| C | D ||\n|#',
            targetMarkup: '| old | old |\n| --- | --- |\n| old | old |',
            invalid: {'data-cell-align': 42, 'data-bg': {color: 'red'}},
            expected: {'cell-align': 'left', payload: null},
        },
    ])(
        'should normalize malformed formatting when copying $name',
        ({sourceMarkup, targetMarkup, invalid, expected}) => {
            const source = createMetadataEditor(sourceMarkup);
            const cell = tableCells(source)[0];
            source.view.dispatch(
                source.view.state.tr.setNodeMarkup(cell.offset, undefined, {
                    ...cell.node.attrs,
                    ...invalid,
                    payload: 'source',
                }),
            );
            const original = source.doc;
            selectCells(source, 0);
            const data = copySelection(source);

            expect(data.getData(DataTransferType.Text)).toBe('A');
            expect(source.doc.eq(original)).toBe(true);
            const target = createMetadataEditor(targetMarkup);
            const first = tableCells(target)[0];
            if (target.doc.child(0).type.name === TableNode.Table) {
                target.view.dispatch(
                    target.view.state.tr.setNodeMarkup(first.offset, undefined, {
                        ...first.node.attrs,
                        'cell-align': 'invalid-target',
                    }),
                );
            }
            selectCells(target, 0);
            target.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            expect(cellTexts(target)).toEqual(['A', 'old', 'old', 'old']);
            expect(tableCells(target)[0].node.attrs).toMatchObject(expected);
            target.doc.check();
        },
    );

    it.each([
        {
            name: 'Markdown',
            markup: '| A | B |\n| --- | --- |\n| C | D |',
            invalid: {'cell-align': 'invalid'},
        },
        {
            name: 'YFM',
            markup: '#|\n|| A | B ||\n|| C | D ||\n|#',
            invalid: {'data-cell-align': 42, 'data-bg': false},
        },
    ])('should cut a $name row with malformed formatting and undo it', ({markup, invalid}) => {
        const editor = createMetadataEditor(markup);
        const cells = tableCells(editor);
        editor.view.dispatch(
            editor.view.state.tr
                .setNodeMarkup(cells[0].offset, undefined, {...cells[0].node.attrs, ...invalid})
                .setNodeMarkup(cells[2].offset, undefined, {
                    ...cells[2].node.attrs,
                    payload: 'keep',
                }),
        );
        selectCells(editor, 0, 1);
        const before = editor.doc;
        const data = new DataTransferMock();

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(data.getData(DataTransferType.Text)).toBe('A\tB');
        expect(tableCells(editor)[0].node.textContent).toBe('C');
        expect(tableCells(editor)[0].node.attrs.payload).toBe('keep');
        expect(undo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(editor.doc.eq(before)).toBe(true);
    });

    it('should serialize the transformed logical row to every format and cut the original row', () => {
        const editor = createEditor({
            initialContent: '| header |\n| --- |\n| original |\n| keep |',
        });
        const {schema} = editor.view.state;
        const transformed = schema.node(
            'tbody',
            null,
            schema.node('tr', null, schema.node('td', null, schema.text('changed'))),
        );
        const transformCopied = vi.fn(
            (_slice: Slice) => new Slice(Fragment.from(transformed), 0, 0),
        );
        const defaultSerializer = DOMSerializer.fromSchema(schema);
        editor.view.setProps({
            transformCopied,
            clipboardSerializer: new DOMSerializer(
                {
                    ...defaultSerializer.nodes,
                    text: (node) => ['span', {'data-copy': 'yes'}, node.text!],
                },
                defaultSerializer.marks,
            ),
        });
        selectCells(editor, 1);
        const data = new DataTransferMock();

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(transformCopied).toHaveBeenCalledTimes(1);
        const input = transformCopied.mock.calls[0][0];
        expect(input.content.firstChild!.type.name).toBe('tbody');
        expect(input.content.firstChild!.textContent).toBe('original');
        expect(data.getData(DataTransferType.Text)).toBe('changed');
        const html = document.createElement('div');
        html.innerHTML = data.getData(DataTransferType.Html);
        expect(html.querySelectorAll('tr')).toHaveLength(1);
        expect(html.querySelector('td [data-copy]')?.textContent).toBe('changed');
        expect(data.getData(DataTransferType.Yfm)).toContain('changed');
        const payload = JSON.parse(data.getData(DataTransferType.Metadata)).tableMatrix;
        expect(Slice.fromJSON(schema, payload.slice).content.firstChild!.textContent).toBe(
            'changed',
        );
        expect(payload.rect).toEqual({top: 1, left: 0, bottom: 2, right: 1});
        expect(cellTexts(editor)).toEqual(['header', 'keep']);
        undo(editor.view.state, editor.view.dispatch);
        expect(cellTexts(editor)).toEqual(['header', 'original', 'keep']);
    });

    it('should use the table adapter selected by transformCopied', () => {
        const editor = createMetadataEditor('#|\n|| A ||\n|#');
        setTableMetadata(editor);
        const {schema} = editor.view.state;
        const row = schema.node('tr', null, schema.node('td', null, schema.text('changed')));
        const slice = new Slice(Fragment.from(schema.node('tbody', null, row)), 0, 0);
        const clipboardTextSerializer = vi.fn(() => 'CUSTOM TEXT');
        editor.view.setProps({transformCopied: () => slice, clipboardTextSerializer});
        selectCells(editor, 0);
        const data = copySelection(editor);

        const payload = JSON.parse(data.getData(DataTransferType.Metadata)).tableMatrix;
        expect(clipboardTextSerializer).toHaveBeenCalledExactlyOnceWith(slice, editor.view);
        expect(data.getData(DataTransferType.Text)).toBe('CUSTOM TEXT');
        expect(payload.slice.content[0].type).toBe('table');
        expect(payload.slice.content[0].attrs.payload).toBeNull();
        expect(payload.rect).toEqual({top: 1, left: 0, bottom: 2, right: 1});
    });

    it.each(['copy', 'cut'] as const)(
        'should cancel %s when transformCopied returns ordinary content',
        (eventType) => {
            const editor = createEditor({
                initialContent: '| A | header |\n| --- | --- |\n| B | body |',
            });
            const {schema} = editor.view.state;
            const transformCopied = vi.fn((slice: Slice) =>
                slice.content.firstChild?.type === schema.nodes.table
                    ? new Slice(Fragment.from(schema.text('ordinary')), 0, 0)
                    : slice,
            );
            editor.view.setProps({transformCopied});
            selectCells(editor, 0, 2);
            const before = editor.view.state;
            const data = new DataTransferMock();
            data.setData(DataTransferType.Text, 'previous');

            const event = new Event(eventType, {cancelable: true});
            Object.defineProperty(event, 'clipboardData', {value: data});
            editor.view.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(true);
            expect(transformCopied).toHaveBeenCalledTimes(1);
            expect(transformCopied.mock.calls[0][0].content.firstChild!.textContent).toBe('AB');
            expect(data.types).toEqual([DataTransferType.Text]);
            expect(data.getData(DataTransferType.Text)).toBe('previous');
            expect(editor.view.state).toBe(before);
            expect(undoDepth(editor.view.state)).toBe(0);
        },
    );

    it('should prefer the schema text for an inline leaf when copying TSV', () => {
        const editor = createEditor({
            initialContent: '| Leaf |\n| --- |\n| ![fallback](https://example.com) |',
            extra: (builder) =>
                builder.use(ImageSpecs).overrideNodeSpec('image', (spec) => ({
                    ...spec,
                    leafText: () => '@alice',
                })),
        });
        selectCells(editor, 1);
        const data = copySelection(editor);

        expect(data.getData(DataTransferType.Text)).toBe('@alice');
    });

    it('should copy in read-only mode and refuse cut or paste', () => {
        const editor = createEditor();
        selectCells(editor, 0, 1);
        editor.view.setProps({editable: () => false});
        const before = editor.doc;
        const data = copySelection(editor);
        expect(data.getData(DataTransferType.Text)).toBe('A\tB');
        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));
        editor.view.pasteHTML('<table><tr><td>X</td></tr></table>');
        expect(editor.doc.eq(before)).toBe(true);
    });

    it('should cut a row only after copying it and keep cut and paste in separate undo events', () => {
        const editor = createEditor();
        selectCells(editor, 0, 1);
        const before = editor.doc;
        const selection = editor.view.state.selection;
        const data = new DataTransferMock();

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(data.getData(DataTransferType.Text)).toBe('A\tB');
        expect(cellTexts(editor)).toEqual(['C', 'D']);
        const cut = editor.doc;
        editor.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));
        expect(cellTexts(editor)).toEqual(['A', 'B']);
        expect(undoDepth(editor.view.state)).toBe(2);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(cut)).toBe(true);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
        expect(editor.view.state.selection.eq(selection)).toBe(true);
        redo(editor.view.state, editor.view.dispatch);
        redo(editor.view.state, editor.view.dispatch);
        expect(cellTexts(editor)).toEqual(['A', 'B']);
    });

    it.each([
        {kind: 'markdown', initialContent: '| | B |\n| --- | --- |\n| C | D |'},
        {kind: 'yfm', initialContent: '#|\n|| | B ||\n|| C | D ||\n|#'},
    ])('should copy an empty $kind cell on cut without changing the editor', ({initialContent}) => {
        const onChange = vi.fn();
        const onDocChange = vi.fn();
        const editor = createEditor({initialContent, onChange, onDocChange});
        selectCells(editor, 0);
        const before = editor.doc;
        const selection = editor.view.state.selection;
        onChange.mockClear();
        onDocChange.mockClear();
        const data = new DataTransferMock();

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(data.getData(DataTransferType.Metadata)).not.toBe('');
        expect(data.getData(DataTransferType.Html)).toContain('<table');
        expect(editor.doc.eq(before)).toBe(true);
        expect(editor.view.state.selection.eq(selection)).toBe(true);
        expect(undoDepth(editor.view.state)).toBe(0);
        expect(onChange).not.toHaveBeenCalled();
        expect(onDocChange).not.toHaveBeenCalled();
    });

    it.each([
        {kind: 'markdown', initialContent: '| A | | C |\n| --- | --- | --- |\n| D | E | F |'},
        {kind: 'yfm', initialContent: '#|\n|| A | | C ||\n|| D | E | F ||\n|#'},
    ])(
        'should undo and redo a rectangular $kind cut containing empty cells',
        ({initialContent}) => {
            const editor = createEditor({initialContent});
            selectCells(editor, 0, 1);
            const before = editor.doc;
            const selection = editor.view.state.selection;
            const data = new DataTransferMock();

            editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

            expect(data.getData(DataTransferType.Text)).toBe('A\t');
            expect(cellTexts(editor)).toEqual(['', '', 'C', 'D', 'E', 'F']);
            expect(undoDepth(editor.view.state)).toBe(1);
            const cut = editor.doc;
            const cutSelection = editor.view.state.selection;
            undo(editor.view.state, editor.view.dispatch);
            expect(editor.doc.eq(before)).toBe(true);
            expect(editor.view.state.selection.eq(selection)).toBe(true);
            redo(editor.view.state, editor.view.dispatch);
            expect(editor.doc.eq(cut)).toBe(true);
            expect(editor.view.state.selection.eq(cutSelection)).toBe(true);
        },
    );

    it('should move the cursor after cutting the required empty Markdown body row', () => {
        const editor = createEditor({initialContent: '| H |\n| --- |\n| |'});
        selectCells(editor, 1);
        const before = editor.doc;
        const data = new DataTransferMock();

        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(data.getData(DataTransferType.Metadata)).not.toBe('');
        expect(editor.doc.eq(before)).toBe(true);
        expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
        expect(editor.view.state.selection.$from.parentOffset).toBe(0);
        expect(undoDepth(editor.view.state)).toBe(0);
    });

    it.each(['missing', 'throwing'] as const)(
        'should preserve the document when cut clipboard is %s',
        (failure) => {
            const editor = createEditor();
            selectCells(editor, 0, 1);
            const before = editor.doc;
            const data = failure === 'missing' ? null : new DataTransferMock();
            if (data)
                vi.spyOn(data, 'setData').mockImplementation(() => {
                    throw new Error('Clipboard unavailable');
                });

            editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

            expect(editor.doc.eq(before)).toBe(true);
            expect(undoDepth(editor.view.state)).toBe(0);
        },
    );

    it('should retain text-selection copy semantics', () => {
        const editor = createEditor();
        const first = tableCells(editor)[0];
        editor.view.dispatch(
            editor.view.state.tr.setSelection(
                TextSelection.create(editor.doc, first.offset + 2, first.offset + 3),
            ),
        );
        const data = copySelection(editor);

        expect(data.getData(DataTransferType.Text)).toBe('A');
        expect(data.getData(DataTransferType.Metadata)).toBe('');
    });

    it.each([
        [DataTransferType.Text, '| X |\n| --- |\n| Y |'],
        [DataTransferType.Yfm, '#|\n|| X ||\n|| Y ||\n|#'],
    ] as const)('should report the %s format when pasting a table into cells', (format, text) => {
        const editor = createEditor();
        selectCells(editor, 0, 3);
        const dispatch = vi.spyOn(editor.view, 'dispatch');

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Text]: '| Fallback |\n| --- |',
            [format]: text,
        });

        expect(cellTexts(editor)).toEqual(['X', 'B', 'Y', 'D']);
        const changes = dispatch.mock.calls.filter(([tr]) => tr.docChanged);
        expect(changes.map(([tr]) => tr.getMeta('metrics'))).toEqual([
            {type: 'paste', meta: {clipboardDataFormat: format}},
        ]);
    });

    it.each(['| `A` | B |\n| --- | --- |\n| C | `D` |', '#|\n|| `A` | B ||\n|| C | `D` ||\n|#'])(
        'should handle a matrix before code and LaTeX paste handlers: %s',
        (initialContent) => {
            const editor = createEditor({
                initialContent,
                extra: (builder) =>
                    builder
                        .use(Code, {})
                        .use(MathSpecs)
                        .addPlugin(latexPastePlugin, builder.Priority.VeryHigh),
            });
            selectCells(editor, 0, 3);

            dispatchPasteEvent(editor.view, {
                [DataTransferType.Html]: '<table><tr><td>X</td></tr></table>',
                [DataTransferType.Text]: 'x^2',
                [DataTransferType.VSCodeData]: JSON.stringify({mode: 'latex'}),
            });

            expect(cellTexts(editor)).toEqual(['X', 'B', 'C', 'D']);
        },
    );

    it.each([
        '| `old` | keep |\n| --- | --- |\n| C | D |',
        '#|\n|| `old` | keep ||\n|| C | D ||\n|#',
    ])(
        'should paste text inside inline code without replacing table cells: %s',
        (initialContent) => {
            const editor = createEditor({
                initialContent,
                extra: (builder) => builder.use(Code, {}),
            });
            const cell = tableCells(editor)[0];
            const from = cell.offset + (cell.node.inlineContent ? 2 : 3);
            editor.view.dispatch(
                editor.view.state.tr.setSelection(TextSelection.create(editor.doc, from)),
            );

            dispatchPasteEvent(editor.view, {
                [DataTransferType.Html]: '<table><tr><td>X</td><td>Y</td></tr></table>',
                [DataTransferType.Text]: '| X | Y |\n| --- | --- |',
            });

            expect(cellTexts(editor)).toEqual(['o| X | Y |↵| --- | --- |ld', 'keep', 'C', 'D']);
            expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
            expect(
                editor.view.state.selection.$from.marks().some((mark) => mark.type.spec.code),
            ).toBe(true);
        },
    );

    it('should paste a markup matrix before the code handler for selected cells', () => {
        const editor = createEditor({
            initialContent: '| `A` | `B` |\n| --- | --- |\n| C | D |',
            extra: (builder) => builder.use(Code, {}),
        });
        selectCells(editor, 0, 1);
        const markup = '#|\n|| X | Y ||\n|#';

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Yfm]: markup,
            [DataTransferType.Text]: markup,
        });

        expect(cellTexts(editor)).toEqual(['X', 'Y', 'C', 'D']);
        expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
        editor.doc.check();
    });

    it.each(['```text\nold\n```', '`old`'])(
        'should keep ordinary code paste outside tables in %s',
        (initialContent) => {
            const editor = createEditor({
                initialContent,
                extra: (builder) => builder.use(Code, {}).use(CodeBlockSpecs, {}),
            });
            editor.view.dispatch(
                editor.view.state.tr.setSelection(TextSelection.create(editor.doc, 2)),
            );

            dispatchPasteEvent(editor.view, {
                [DataTransferType.Html]: '<table><tr><td>rich</td></tr></table>',
                [DataTransferType.Text]: 'X',
            });

            expect(editor.doc.childCount).toBe(1);
            expect(editor.doc.textContent).toBe('oXld');
        },
    );

    it.each([
        {text: 'x^2', expected: 'x^2'},
        {text: '\n  \n', expected: ''},
    ])('should replace all selected cells with ordinary LaTeX: $text', ({text, expected}) => {
        const editor = createEditor({
            extra: (builder) =>
                builder.use(MathSpecs).addPlugin(latexPastePlugin, builder.Priority.VeryHigh),
        });
        selectCells(editor, 0, 3);

        dispatchPasteEvent(editor.view, {
            [DataTransferType.Text]: text,
            [DataTransferType.VSCodeData]: JSON.stringify({mode: 'latex'}),
        });

        expect(cellTexts(editor)).toEqual(['', '', '', expected]);
        const headCell = tableCells(editor)[3].node;
        expect(headCell.firstChild!.type.name).toBe(expected ? 'math_display' : 'paragraph');
        editor.doc.check();
    });

    it.each([false, true])(
        'should upload a clipboard file only when no HTML table is pasted (table: %s)',
        (withMatrix) => {
            const pasteFileHandler = vi.fn();
            const editor = createEditor({pasteFileHandler});
            selectCells(editor, 0, 3);
            const data = new DataTransferMock();
            const file = new File(['image'], 'example.png', {type: 'image/png'});
            Object.defineProperty(data, 'files', {value: [file]});
            if (withMatrix) {
                data.setData(DataTransferType.Html, '<table><tr><td>X</td></tr></table>');
                data.setData(DataTransferType.Text, 'X');
            }

            editor.view.dispatchEvent(new ClipboardEventMock('paste', {clipboardData: data}));

            expect(pasteFileHandler.mock.calls).toEqual(withMatrix ? [] : [[file]]);
            expect(cellTexts(editor)).toEqual(
                withMatrix ? ['X', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D'],
            );
        },
    );

    it('should log a failed table update and paste the source after the table', () => {
        const editor = createEditor();
        selectCells(editor, 0);
        const table = editor.doc.child(0);
        const error = new Error('Cannot update table');
        const onError = vi.fn();
        getLoggerFromState(editor.view.state).on('error', onError);
        const adapter = table.type.spec.tableMatrix;
        assert(adapter);
        vi.spyOn(adapter, 'buildTable').mockImplementationOnce(() => {
            throw error;
        });

        dispatchPasteEvent(editor.view, {[DataTransferType.Yfm]: '#|\n|| X ||\n|#'});

        expect(onError).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({error, event: 'paste-into-table'}),
        );
        expect(editor.doc.child(0)).toBe(table);
        expect(editor.doc.child(1).type).toBe(table.type);
        expect(editor.doc.child(1).textContent).toBe('X');
    });

    it('should refuse matrix copy and cut when its adapter is absent', () => {
        const editor = createEditor({
            extra: (builder) =>
                builder.overrideNodeSpec('yfm_table', (spec) => ({
                    ...spec,
                    tableMatrix: undefined,
                })),
        });
        selectCells(editor, 0, 1);
        const before = editor.doc;
        const data = new DataTransferMock();
        data.setData(DataTransferType.Text, 'keep clipboard');

        editor.view.dispatchEvent(new ClipboardEventMock('copy', {clipboardData: data}));
        editor.view.dispatchEvent(new ClipboardEventMock('cut', {clipboardData: data}));

        expect(data.getData(DataTransferType.Text)).toBe('keep clipboard');
        expect(editor.doc.eq(before)).toBe(true);
    });
});

function createEditor({
    enabled = true,
    withYfm = true,
    withMarkdown = true,
    extra,
    pasteFileHandler,
    ...options
}: Pick<WysiwygEditorOptions, 'onChange' | 'onDocChange' | 'initialContent'> & {
    enabled?: boolean;
    withYfm?: boolean;
    withMarkdown?: boolean;
    extra?: Extension;
    pasteFileHandler?: (file: File) => void;
} = {}) {
    const editor = new WysiwygEditor({
        initialContent: '#|\n|| A | B ||\n|| C | D ||\n|#',
        ...options,
        extensions: (builder) => {
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Clipboard, {pasteFileHandler})
                .use(History, {});
            if (withMarkdown) builder.use(Table);
            if (withYfm) builder.use(YfmTable, {controls: false});
            if (enabled) builder.use(TableCellSelectionExtension);
            extra?.(builder);
        },
    });
    editors.push(editor);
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

function cellTexts(editor: WysiwygEditor) {
    return tableCells(editor).map((cell) => cell.node.textContent);
}

function tableCells(editor: WysiwygEditor) {
    const geometry = getTableGeometry(editor.doc.firstChild!)!;
    return geometry.cellsInRect({top: 0, left: 0, bottom: geometry.height, right: geometry.width});
}

function createMetadataEditor(initialContent: string) {
    return createEditor({
        initialContent,
        extra(builder) {
            for (const name of [...Object.values(TableNode), ...Object.values(YfmTableNode)]) {
                builder.overrideNodeSpec(name, (spec) => ({
                    ...spec,
                    attrs: {...spec.attrs, payload: {default: null}},
                }));
            }
        },
    });
}

function copySelection(editor: WysiwygEditor) {
    const data = new DataTransferMock();
    editor.view.dispatchEvent(new ClipboardEventMock('copy', {clipboardData: data}));
    return data;
}

function setTableMetadata(editor: WysiwygEditor) {
    const tr = editor.view.state.tr;
    editor.doc.descendants((node, pos) => {
        if ('payload' in node.attrs)
            tr.setNodeMarkup(pos, undefined, {...node.attrs, payload: `${node.type.name}:${pos}`});
    });
    editor.view.dispatch(tr);
}
