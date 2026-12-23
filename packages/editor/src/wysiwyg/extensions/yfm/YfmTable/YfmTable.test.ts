import yfmTable from '@diplodoc/transform/plugins/table';
import MarkdownIt from 'markdown-it';
import {DOMSerializer} from 'prosemirror-model';
import {EditorState} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import dd from 'ts-dedent';
import {describe, expect, it} from 'vitest';

import {ReactRenderStorage} from 'src/common/react-renderer';

import {dispatchPasteEvent} from '../../../../../tests/dispatch-event';
import {parseDOM} from '../../../../../tests/parse-dom';
import {createMarkupChecker} from '../../../../../tests/sameMarkup';
import {ExtensionsManager, WysiwygEditor} from '../../../core';
import {appendColumn, appendRow} from '../../../utils/table';
import {TableDesc} from '../../../utils/table/table-desc';
import {BaseNode, BaseSchemaSpecs} from '../../base/specs';
import {ReactRendererExtension} from '../../behavior/ReactRenderer';
import {BlockquoteSpecs, blockquoteNodeName} from '../../markdown/Blockquote/BlockquoteSpecs';
import {CodeSpecs} from '../../markdown/Code/CodeSpecs';

import {YfmTableNode, YfmTableSpecs} from './YfmTableSpecs';
import {YfmTableAttr} from './const';
import {fixPastedTableBodies, unpackSingleCellTable} from './paste';

import {YfmTable} from './index';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(BlockquoteSpecs).use(YfmTableSpecs, {}),
}).build();

const {doc, p, bq, table, tbody, tr, td} = builders<
    'doc' | 'p' | 'bq' | 'table' | 'tbody' | 'tr' | 'td'
>(schema, {
    doc: {nodeType: BaseNode.Doc},
    p: {nodeType: BaseNode.Paragraph},
    bq: {nodeType: blockquoteNodeName},
    table: {nodeType: YfmTableNode.Table},
    tbody: {nodeType: YfmTableNode.Body},
    tr: {nodeType: YfmTableNode.Row},
    td: {nodeType: YfmTableNode.Cell},
});

const {parse, same} = createMarkupChecker({parser, serializer});

describe('YfmTable extension', () => {
    it('should render the alignment attribute on a cell spanning two rows', () => {
        const editor = new WysiwygEditor({
            initialContent:
                '#|\n||::{align="bottom-right" halign="end" valign="top"} A | B ||\n|| ^ | C ||\n|#',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(YfmTable, {}),
        });
        try {
            const cell = editor.dom.querySelector('td[rowspan="2"]');
            expect(cell?.hasAttribute('data-cell-align')).toBe(false);
            expect(cell?.getAttribute('data-halign')).toBe('end');
            expect(cell?.getAttribute('data-valign')).toBe('top');
        } finally {
            editor.destroy();
        }
    });

    it('should parse yfm-table', () => {
        const markup = `
#|
||

Text 1

|

Text 2

||
||

Text 3

|

Text 4

||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(td(p('Text 1')), td(p('Text 2'))),
                        tr(td(p('Text 3')), td(p('Text 4'))),
                    ),
                ),
            ),
        );
    });

    it.each([
        {options: {}, count: 2},
        {options: {table_ignoreSplittersInInlineCode: false}, count: 3},
    ])(
        'should parse inline code with a pipe into $count cells for $options',
        ({options, count}) => {
            const {markupParser} = new ExtensionsManager({
                extensions: (builder) =>
                    builder.use(BaseSchemaSpecs, {}).use(CodeSpecs).use(YfmTableSpecs, options),
            }).buildDeps();
            const tableDoc = markupParser.parse('#|\n|| A | `B|C` ||\n|#');

            expect(tableDoc.child(0).child(0).child(0).childCount).toBe(count);
        },
    );

    it('should parse nested yfm-table', () => {
        const markup = `
#|
||

#|
||

nested table

||
|#

||
|#

`.trimStart();

        same(markup, doc(table(tbody(tr(td(table(tbody(tr(td(p('nested table')))))))))));
    });

    it('should parse yfm-table under blockquoute', () => {
        const markup = `
> 
> #|
> ||
> 
> Text 1
>
> |
> 
> Text 2
>
> ||
> ||
> 
> Text 3
>
> |
> 
> Text 4
>
> ||
> |#
> 
`.trimStart();

        same(
            markup,
            doc(
                bq(
                    table(
                        tbody(
                            tr(td(p('Text 1')), td(p('Text 2'))),
                            tr(td(p('Text 3')), td(p('Text 4'))),
                        ),
                    ),
                ),
            ),
        );
    });

    it('should parse table from html', () => {
        parseDOM(
            schema,
            '<table><tbody><tr><td>content in cell</td></tr></tbody></table>',
            doc(table(tbody(tr(td(p('content in cell')))))),
        );
    });

    it('should read an old cell alignment and a native background from HTML', () => {
        expectPastedCell('cell-align="cell-align-bottom-right" data-bg="blue"', {
            [YfmTableAttr.CellHAlign]: 'end',
            [YfmTableAttr.CellVAlign]: 'bottom',
            [YfmTableAttr.CellBg]: 'blue',
        });
    });

    it.each([
        ['data-bg="red-light" style="background-color:blue"', 'red-light'],
        ['data-bg="unknown" bgcolor="blue" style="background-color:#f00"', 'red'],
        ['bgcolor="#008000"', 'green'],
        ['style="background-color:rgb(128, 128, 128)"', 'grey'],
        ['bgcolor="gray"', 'grey'],
        ['bgcolor="red" style="background-color:orange"', null],
        ['style="background-color:rgba(255, 0, 0, 0.5)"', null],
    ])('should import the supported cell background for %s', (attrs, background) => {
        expectPastedCell(attrs, {[YfmTableAttr.CellBg]: background});
    });

    it('should infer leading header rows and include each HTML row group', () => {
        parseDOM(
            schema,
            '<table><tbody><tr><th>A</th></tr></tbody><tbody><tr><td>B</td></tr></tbody><tfoot><tr><th>C</th></tr></tfoot></table>',
            doc(
                table(
                    {[YfmTableAttr.HeaderRows]: 1},
                    tbody(tr(td(p('A'))), tr(td(p('B'))), tr(td(p('C')))),
                ),
            ),
        );
    });

    it.each([
        ['valign="bottom"', null, 'bottom'],
        ['style="vertical-align: middle"', null, 'center'],
        ['align="right" valign="middle"', 'end', 'center'],
        ['align="justify"', null, null],
        ['align="center"', 'center', null],
        ['data-cell-align="two classes"', null, null],
        ['data-cell-align="cell-align-center" style="text-align:right"', 'center', 'center'],
        ['align="left" valign="bottom" style="text-align: end; vertical-align: top"', 'end', 'top'],
        ['data-halign="start" style="text-align: right"', 'start', null],
        ['data-halign="center" data-valign="top"', 'center', 'top'],
        ['class="cell-align-center" data-halign="end"', 'end', 'center'],
        ['class="cell-align-top-left" style="text-align:right"', 'end', 'top'],
        ['data-halign="" data-valign="invalid" align="right" valign="bottom"', 'end', 'bottom'],
        ['cell-align=" CELL-ALIGN-TOP-RIGHT "', 'end', 'top'],
        ['data-cell-align="cell-align-center" data-valign="bottom"', 'center', 'bottom'],
        ['cell-align="cell-align-middle-right"', null, null],
    ] as const)(
        'should read the horizontal and vertical HTML axes from %s',
        (attrs, halign, valign) => {
            expectPastedCell(attrs, {
                [YfmTableAttr.CellHAlign]: halign,
                [YfmTableAttr.CellVAlign]: valign,
            });
        },
    );

    it.each([
        ['0', 0],
        ['9', 2],
    ] as const)(
        'should apply the explicit header count %s within the table height',
        (value, expected) => {
            parseDOM(
                schema,
                `<table data-header-rows="${value}"><thead><tr><td>A</td></tr></thead><tbody><tr><td>B</td></tr></tbody></table>`,
                doc(
                    table(
                        {[YfmTableAttr.HeaderRows]: expected},
                        tbody(tr(td(p('A'))), tr(td(p('B')))),
                    ),
                ),
            );
        },
    );

    it.each([
        ['1001', '1000'],
        ['0', '1'],
    ])('should normalize HTML colspan="%s" to %s', (value, expected) => {
        expectPastedCell(`colspan="${value}"`, {[YfmTableAttr.Colspan]: expected});
    });

    it.each(['0', '5'])('should limit rowspan="%s" to the remaining header rows', (span) => {
        parseDOM(
            schema,
            `<table><thead>
                <tr><th>X</th><th>Y</th></tr>
                <tr><th rowspan="${span}">A</th><th>B</th></tr>
                <tr><th>C</th></tr>
            </thead><tbody><tr><td>D</td><td>E</td></tr></tbody></table>`,
            doc(
                table(
                    {[YfmTableAttr.HeaderRows]: 3},
                    tbody(
                        tr(td(p('X')), td(p('Y'))),
                        tr(td({[YfmTableAttr.Rowspan]: '2'}, p('A')), td(p('B'))),
                        tr(td(p('C'))),
                        tr(td(p('D')), td(p('E'))),
                    ),
                ),
            ),
        );
    });

    it('should preserve spans and native cell attributes in a nested HTML table', () => {
        const attrs = {
            [YfmTableAttr.Colspan]: '2',
            [YfmTableAttr.Rowspan]: '2',
            [YfmTableAttr.CellBg]: 'red',
            [YfmTableAttr.CellHAlign]: 'end',
            [YfmTableAttr.CellVAlign]: 'bottom',
        };
        parseDOM(
            schema,
            '<table><tr><td><table><tr><td colspan="2" rowspan="2" data-bg="red" data-cell-align="cell-align-bottom-right">A</td></tr><tr></tr></table></td></tr></table>',
            doc(table(tbody(tr(td(table(tbody(tr(td(attrs, p('A'))), tr()))))))),
        );
    });

    it('should keep pasted header and body rows in their respective tables', () => {
        const view = new EditorView(null, {
            state: EditorState.create({schema}),
            transformPasted: (slice) => fixPastedTableBodies(slice, schema),
        });
        const first =
            '<table><thead><tr><th>A</th></tr><tr><th>B</th></tr></thead><tbody><tr><td>C</td></tr></tbody></table>';
        const second =
            '<table><thead><tr><th>D</th></tr></thead><tbody><tr><td>E</td></tr></tbody></table>';

        try {
            dispatchPasteEvent(view, {'text/html': first + second, 'text/plain': 'A B C D E'});
            expect(view.state.doc.toJSON()).toEqual(
                doc(
                    table(
                        {[YfmTableAttr.HeaderRows]: 2},
                        tbody(tr(td(p('A'))), tr(td(p('B'))), tr(td(p('C')))),
                    ),
                    table({[YfmTableAttr.HeaderRows]: 1}, tbody(tr(td(p('D'))), tr(td(p('E'))))),
                ).toJSON(),
            );
        } finally {
            view.destroy();
        }
    });

    it('should count only header rows belonging to the current table', () => {
        parseDOM(
            schema,
            '<table><tbody><tr><td><p>A</p><table><thead><tr><th>B</th></tr></thead><tbody><tr><td>C</td></tr></tbody></table></td></tr></tbody></table>',
            doc(
                table(
                    tbody(
                        tr(
                            td(
                                p('A'),
                                table(
                                    {[YfmTableAttr.HeaderRows]: 1},
                                    tbody(tr(td(p('B'))), tr(td(p('C')))),
                                ),
                            ),
                        ),
                    ),
                ),
            ),
        );
    });

    it('should parse table from broken html', () => {
        const text = 'content in thead content in tbody';
        const html =
            '<thead><tr><th>content in thead</th></tr></thead><tbody><tr><td>content in tbody</td></tr></tbody>';
        const view = new EditorView(null, {
            state: EditorState.create({schema}),
            transformPasted: (slice) => fixPastedTableBodies(slice, schema),
        });
        dispatchPasteEvent(view, {'text/html': html, 'text/plain': text});
        expect(view.state.doc).toMatchNode(
            doc(table(tbody(tr(td(p('content in thead'))), tr(td(p('content in tbody')))))),
        );
    });

    it('should transform pasted table into slice with content from single cell', () => {
        const text = 'content from cell';
        const html = '<table><tbody><tr><td>content from cell</td></tr></tbody></table>';
        const view = new EditorView(null, {
            state: EditorState.create({schema}),
            transformPasted: (slice) => unpackSingleCellTable(slice),
        });
        dispatchPasteEvent(view, {'text/html': html, 'text/plain': text});
        expect(view.state.doc).toMatchNode(doc(p('content from cell')));
    });

    it('should parse table with rowspan and colspan', () => {
        const markup = `
#|
||

1-2-3-5

|>|>|

4

||
||

^|^|^|

8

||
||

^|^|^|

12

||
||

13

|

14

|

15

|

16

||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(
                            td(
                                {
                                    [YfmTableAttr.Colspan]: '3',
                                    [YfmTableAttr.Rowspan]: '3',
                                },
                                p('1-2-3-5'),
                            ),
                            td(p('4')),
                        ),
                        tr(td(p('8'))),
                        tr(td(p('12'))),
                        tr(td(p('13')), td(p('14')), td(p('15')), td(p('16'))),
                    ),
                ),
            ),
        );
    });

    it.each([
        {
            name: 'consecutive covered rows with colspan',
            markup: dd`
                    #|
                    || A | > ||
                    || ^ | ^ ||
                    || ^ | ^ ||
                    |#
                `,
            expected: table(
                tbody(
                    tr(td({[YfmTableAttr.Rowspan]: '3', [YfmTableAttr.Colspan]: '2'}, p('A'))),
                    tr(),
                    tr(),
                ),
            ),
            rows: 3,
            cols: 2,
        },
        {
            name: 'a covered header row between staggered rowspans',
            markup: dd`
                    #|
                    |:{header-rows="3"}
                    || A | B ||
                    || ^ | C ||
                    || ^ | ^ ||
                    || D | ^ ||
                    |#
                `,
            expected: table(
                {[YfmTableAttr.HeaderRows]: 3},
                tbody(
                    tr(td({[YfmTableAttr.Rowspan]: '3'}, p('A')), td(p('B'))),
                    tr(td({[YfmTableAttr.Rowspan]: '3'}, p('C'))),
                    tr(),
                    tr(td(p('D'))),
                ),
            ),
            rows: 4,
            cols: 2,
        },
    ])('should preserve $name through markdown round-trip', ({markup, expected, rows, cols}) => {
        const parsed = parser.parse(markup);

        expect(parsed).toMatchNode(doc(expected));
        expect(() => parsed.check()).not.toThrow();
        expect(TableDesc.create(parsed.child(0))).toMatchObject({rows, cols});
        expect(parser.parse(serializer.serialize(parsed))).toMatchNode(parsed);
    });

    it.each([
        {name: 'no rows', body: tbody()},
        {name: 'no cells', body: tbody(tr())},
    ])('should reject a table with $name in structural commands', ({body}) => {
        const document = doc(table(body));
        const state = EditorState.create({schema, doc: document});

        expect(TableDesc.create(document.child(0))).toBeNull();
        expect(appendRow(state, undefined, undefined, {tablePos: 0})).toBe(false);
        expect(appendColumn(state, undefined, undefined, {tablePos: 0})).toBe(false);
    });

    it('should parse and serialize table with multiple rowspans', () => {
        const markup = `
#|
||

1-5-9

|

2

|

3

|

4

||
||

^|

6-10-14

|

7

|

8

||
||

^|^|

11-15-19

|

12

||
||

13

|^|^|

16-20

||
||

17

|

18

|^|^
||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(
                            td({[YfmTableAttr.Rowspan]: '3'}, p('1-5-9')),
                            td(p('2')),
                            td(p('3')),
                            td(p('4')),
                        ),
                        tr(td({[YfmTableAttr.Rowspan]: '3'}, p('6-10-14')), td(p('7')), td(p('8'))),
                        tr(td({[YfmTableAttr.Rowspan]: '3'}, p('11-15-19')), td(p('12'))),
                        tr(td(p('13')), td({[YfmTableAttr.Rowspan]: '2'}, p('16-20'))),
                        tr(td(p('17')), td(p('18'))),
                    ),
                ),
            ),
        );
    });

    it('should parse and serialize table with multiple colspans', () => {
        const markup = `
#|
||

1-2-3

|>|>|

4

|

5

||
||

6

|

7-8-9

|>|>|

10

||
||

11

|

12

|

13-14-15

|>|>
||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(td({[YfmTableAttr.Colspan]: '3'}, p('1-2-3')), td(p('4')), td(p('5'))),
                        tr(td(p('6')), td({[YfmTableAttr.Colspan]: '3'}, p('7-8-9')), td(p('10'))),
                        tr(
                            td(p('11')),
                            td(p('12')),
                            td({[YfmTableAttr.Colspan]: '3'}, p('13-14-15')),
                        ),
                    ),
                ),
            ),
        );
    });

    it('should parse and serialize table with multiple colspans in one row', () => {
        const markup = `
#|
||

1-2

|>|

3

|

4-5

|>
||
||

6

|

7

|

8

|

9

|

10

||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(
                            td({[YfmTableAttr.Colspan]: '2'}, p('1-2')),
                            td(p('3')),
                            td({[YfmTableAttr.Colspan]: '2'}, p('4-5')),
                        ),
                        tr(td(p('6')), td(p('7')), td(p('8')), td(p('9')), td(p('10'))),
                    ),
                ),
            ),
        );
    });

    it('should parse and serialize table with multiple rowspans in one column', () => {
        const markup = `
#|
||

1-3

|

2

||
||

^|

4

||
||

5

|

6

||
||

7-9

|

8

||
||

^|

10

||
|#

`.trimStart();

        same(
            markup,
            doc(
                table(
                    tbody(
                        tr(td({[YfmTableAttr.Rowspan]: '2'}, p('1-3')), td(p('2'))),
                        tr(td(p('4'))),
                        tr(td(p('5')), td(p('6'))),
                        tr(td({[YfmTableAttr.Rowspan]: '2'}, p('7-9')), td(p('8'))),
                        tr(td(p('10'))),
                    ),
                ),
            ),
        );
    });

    it('should parse table with header-rows attribute', () => {
        const markup = dd`
            #|
            |:{header-rows="1"}
            ||

            Header 1

            |

            Header 2

            ||
            ||

            Cell 1

            |

            Cell 2

            ||
            |#


            `;

        same(
            markup,
            doc(
                table(
                    {[YfmTableAttr.HeaderRows]: 1},
                    tbody(
                        tr(td(p('Header 1')), td(p('Header 2'))),
                        tr(td(p('Cell 1')), td(p('Cell 2'))),
                    ),
                ),
            ),
        );
    });

    it('should parse table with header-rows="2"', () => {
        const markup = dd`
            #|
            |:{header-rows="2"}
            ||

            H1

            |

            H2

            ||
            ||

            H3

            |

            H4

            ||
            ||

            Cell 1

            |

            Cell 2

            ||
            |#


            `;

        same(
            markup,
            doc(
                table(
                    {[YfmTableAttr.HeaderRows]: 2},
                    tbody(
                        tr(td(p('H1')), td(p('H2'))),
                        tr(td(p('H3')), td(p('H4'))),
                        tr(td(p('Cell 1')), td(p('Cell 2'))),
                    ),
                ),
            ),
        );
    });

    it.each(['halign="start"', 'valign="bottom"', 'halign="end" valign="center"'])(
        'should preserve %s through two Markdown saves',
        (attrs) => {
            const markup = `#|\n||::{${attrs}}\n\nCell\n\n||\n|#\n\n`;
            const saved = serializer.serialize(parser.parse(markup));
            expect(saved).toBe(markup);
            expect(serializer.serialize(parser.parse(saved))).toBe(markup);
        },
    );

    it.each([
        ['align="top-left"', 'start', 'top'],
        ['align="top-center"', 'center', 'top'],
        ['align="top-right"', 'end', 'top'],
        ['align="center"', 'center', 'center'],
        ['align="middle-left"', 'start', 'center'],
        ['align="middle-center"', 'center', 'center'],
        ['align="middle-right"', 'end', 'center'],
        ['align="bottom-left"', 'start', 'bottom'],
        ['align="bottom-center"', 'center', 'bottom'],
        ['align="bottom-right"', 'end', 'bottom'],
        ['align="top-right" valign="bottom"', 'end', 'bottom'],
        ['align="bottom-left" halign="end"', 'end', 'bottom'],
    ])('should migrate %s to independent axes on save', (attrs, halign, valign) => {
        const input = `#|\n||::{${attrs}}\n\nCell\n\n||\n|#\n\n`;
        const expected = input.replace(attrs, `halign="${halign}" valign="${valign}"`);
        const saved = serializer.serialize(parser.parse(input));
        expect(saved).toBe(expected);
        expect(serializer.serialize(parser.parse(saved))).toBe(saved);
    });

    it('should keep a supported alignment class when the Markdown align value is unknown', () => {
        const input = '#|\n||::{align="unknown"} Cell {.cell-align-top-right} ||\n|#';
        const expected = parser.parse('#|\n||::{halign="end" valign="top"} Cell ||\n|#');
        expect(parser.parse(input)).toMatchNodeJson(expected);
    });

    it('should ignore an unknown cell alignment in Markdown', () => {
        const input = '#|\n||::{align="middle-justify"} Cell ||\n|#';
        const expected = parser.parse('#|\n|| Cell ||\n|#');
        expect(parser.parse(input)).toMatchNodeJson(expected);
    });

    it('should render and save a cell from legacy JSON with the new axes', () => {
        const cell = schema.nodeFromJSON({
            type: YfmTableNode.Cell,
            attrs: {'data-cell-align': 'cell-align-bottom-right'},
            content: [p('Cell').toJSON()],
        });
        const element = DOMSerializer.fromSchema(schema).serializeNode(cell) as HTMLElement;
        expect(element.getAttribute('data-halign')).toBe('end');
        expect(element.getAttribute('data-valign')).toBe('bottom');
        expect(element.hasAttribute('data-cell-align')).toBe(false);

        const saved = serializer.serialize(doc(table(tbody(tr(cell)))));
        expect(saved).toBe('#|\n||::{halign="end" valign="bottom"}\n\nCell\n\n||\n|#\n\n');
    });

    it('should serialize alignment and background in the same cell attributes', () => {
        const tableDoc = doc(
            table(
                tbody(
                    tr(
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'info',
                                [YfmTableAttr.CellHAlign]: 'center',
                                [YfmTableAttr.CellVAlign]: 'center',
                            },
                            p('First'),
                        ),
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'warning',
                                [YfmTableAttr.CellHAlign]: 'end',
                                [YfmTableAttr.CellVAlign]: 'bottom',
                            },
                            p('Second'),
                        ),
                    ),
                ),
            ),
        );
        const expected = dd`
            #|
            ||::{bg="info" halign="center" valign="center"}

            First

            |::{bg="warning" halign="end" valign="bottom"}

            Second

            ||
            |#


            `;

        same(expected, tableDoc);
    });

    it('should place cell attributes after a leading rowspan marker', () => {
        const tableDoc = doc(
            table(
                tbody(
                    tr(td({[YfmTableAttr.Rowspan]: '2'}, p('First')), td(p('Other'))),
                    tr(
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'warning',
                                [YfmTableAttr.CellHAlign]: 'end',
                                [YfmTableAttr.CellVAlign]: 'bottom',
                            },
                            p('Second'),
                        ),
                    ),
                ),
            ),
        );
        const expected = dd`
            #|
            ||

            First

            |

            Other

            ||
            ||

            ^|::{bg="warning" halign="end" valign="bottom"}

            Second

            ||
            |#


            `;

        same(expected, tableDoc);
    });

    it.each([
        {
            name: 'a blockquote',
            content: bq(p('Cell')),
            expectedMarkup: dd`
                #|
                ||::{halign="center" valign="center"}

                > Cell

                ||
                |#


                `,
        },
        {
            name: 'a nested table',
            content: table(tbody(tr(td(p('Cell'))))),
            expectedMarkup: dd`
                #|
                ||::{halign="center" valign="center"}

                #|
                ||

                Cell

                ||
                |#

                ||
                |#


                `,
        },
    ])(
        'should serialize and parse alignment in cells containing $name',
        ({content, expectedMarkup}) => {
            const expectedDoc = doc(
                table(
                    tbody(
                        tr(
                            td(
                                {
                                    [YfmTableAttr.CellHAlign]: 'center',
                                    [YfmTableAttr.CellVAlign]: 'center',
                                },
                                content,
                            ),
                        ),
                    ),
                ),
            );

            same(expectedMarkup, expectedDoc);
        },
    );

    it.each([false, true])(
        'should serialize edited aligned cells as cell attributes (preserveEmptyRows=%s)',
        (preserveEmptyRows) => {
            const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
                extensions: (builder) =>
                    builder.use(BaseSchemaSpecs, {preserveEmptyRows}).use(YfmTableSpecs, {}),
            }).buildDeps();
            const markup = dd`
            #|
            ||
            Cell 1
            {.cell-align-center}
            | Cell 2 ||
            || ^ | Cell 10000000000 {.cell-align-center} ||
            |#
        `;
            const state = EditorState.create({doc: tableParser.parse(markup)});
            const transaction = state.tr;
            state.doc.descendants((node, pos) => {
                if (node.text === 'Cell 10000000000') {
                    transaction.insertText('0', pos + node.nodeSize);
                }
            });
            const expectedDoc = doc(
                table(
                    tbody(
                        tr(
                            td(
                                {
                                    [YfmTableAttr.Rowspan]: '2',
                                    [YfmTableAttr.CellHAlign]: 'center',
                                    [YfmTableAttr.CellVAlign]: 'center',
                                },
                                p('Cell 1'),
                            ),
                            td(p('Cell 2')),
                        ),
                        tr(
                            td(
                                {
                                    [YfmTableAttr.CellHAlign]: 'center',
                                    [YfmTableAttr.CellVAlign]: 'center',
                                },
                                p('Cell 100000000000'),
                            ),
                        ),
                    ),
                ),
            );
            const expectedMarkup = dd`
                #|
                ||::{halign="center" valign="center"}

                Cell 1

                |

                Cell 2

                ||
                ||

                ^|::{halign="center" valign="center"}

                Cell 100000000000

                ||
                |#


                `;
            const editedDoc = state.apply(transaction).doc;

            expect(editedDoc).toMatchNodeJson(expectedDoc);
            expect(tableSerializer.serialize(editedDoc)).toBe(expectedMarkup);
            expect(tableParser.parse(expectedMarkup)).toMatchNodeJson(expectedDoc);
        },
    );

    it.each([false, true])(
        'should serialize and parse an empty paragraph in an aligned cell (blockquote=%s)',
        (blockquote) => {
            const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
                extensions: (builder) =>
                    builder
                        .use(BaseSchemaSpecs, {preserveEmptyRows: true})
                        .use(BlockquoteSpecs)
                        .use(YfmTableSpecs, {}),
            }).buildDeps();
            const markup = dd`
            #|
            ||
            Cell

            &nbsp; {.cell-align-center}
            ||
            |#
        `;
            const tableNode = table(
                tbody(
                    tr(
                        td(
                            {
                                [YfmTableAttr.CellHAlign]: 'center',
                                [YfmTableAttr.CellVAlign]: 'center',
                            },
                            p('Cell'),
                            p('\u00a0'),
                        ),
                    ),
                ),
            );
            const expectedDoc = doc(blockquote ? bq(tableNode) : tableNode);
            const expectedMarkup = blockquote
                ? dd`
                    >\u0020
                    > #|
                    > ||::{halign="center" valign="center"}
                    >\u0020
                    > Cell
                    >
                    > &nbsp;
                    >\u0020
                    > ||
                    > |#
                    >\u0020

                    `
                : dd`
                    #|
                    ||::{halign="center" valign="center"}

                    Cell

                    &nbsp;

                    ||
                    |#


                    `;

            expect(
                tableParser.parse(blockquote ? markup.replace(/^/gm, '> ') : markup),
            ).toMatchNodeJson(expectedDoc);
            expect(tableSerializer.serialize(expectedDoc)).toBe(expectedMarkup);
            expect(tableParser.parse(expectedMarkup)).toMatchNodeJson(expectedDoc);
        },
    );

    it('should read a legacy alignment between other token classes', () => {
        const tokens = new MarkdownIt().use(yfmTable, {}).parse('#|\n|| A ||\n|#', {});
        const cell = tokens.find((token) => token.type === 'yfm_td_open');
        cell?.attrSet('class', 'first\tcell-align-bottom-right\nlast');

        expect(serializer.serialize(parser.parse(tokens))).toContain(
            '::{halign="end" valign="bottom"}',
        );
    });

    it('should read a legacy alignment on a separate line', () => {
        const markup = `
#|
||

cell11

{.cell-align-bottom-right}
||
|#

`.trimStart();

        parse(
            markup,
            doc(
                table(
                    tbody(
                        tr(
                            td(
                                {
                                    [YfmTableAttr.CellHAlign]: 'end',
                                    [YfmTableAttr.CellVAlign]: 'bottom',
                                },
                                p('cell11'),
                                p(''),
                            ),
                        ),
                    ),
                ),
            ),
        );
    });

    describe('cell-bg serialization', () => {
        it('should escape quotes and backslashes in the first cell background', () => {
            const bg = String.raw`custom\name"blue`;
            const escaped = String.raw`custom\\name\"blue`;
            same(
                `#|\n||::{bg="${escaped}"}\n\ncell11\n\n||\n|#\n\n`,
                doc(table(tbody(tr(td({[YfmTableAttr.CellBg]: bg}, p('cell11')))))),
            );
        });

        it('should serialize cell-bg on non-first cell (same line as |)', () => {
            const markup = dd`
                #|
                ||

                cell11

                |::{bg="warning"}

                cell12

                ||
                |#

                
                `.trimStart();

            same(
                markup,
                doc(
                    table(
                        tbody(
                            tr(
                                td(p('cell11')),
                                td({[YfmTableAttr.CellBg]: 'warning'}, p('cell12')),
                            ),
                        ),
                    ),
                ),
            );
        });

        it('should serialize cell-bg on multiple cells', () => {
            const markup = dd`
                #|
                ||::{bg="info"}

                cell11

                |::{bg="danger"}

                cell12

                ||
                |#

                
                `.trimStart();

            same(
                markup,
                doc(
                    table(
                        tbody(
                            tr(
                                td({[YfmTableAttr.CellBg]: 'info'}, p('cell11')),
                                td({[YfmTableAttr.CellBg]: 'danger'}, p('cell12')),
                            ),
                        ),
                    ),
                ),
            );
        });
    });
});

function expectPastedCell(
    htmlAttrs: string,
    expectedAttrs: Partial<Record<YfmTableAttr, string | null>>,
) {
    parseDOM(
        schema,
        `<table><tr><td ${htmlAttrs}>A</td></tr></table>`,
        doc(table(tbody(tr(td(expectedAttrs, p('A')))))),
    );
}
