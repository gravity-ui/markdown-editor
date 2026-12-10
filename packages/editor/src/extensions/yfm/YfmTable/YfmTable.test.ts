import {EditorState} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import dd from 'ts-dedent';
import {describe, expect, it} from 'vitest';

import {dispatchPasteEvent} from '../../../../tests/dispatch-event';
import {parseDOM} from '../../../../tests/parse-dom';
import {createMarkupChecker} from '../../../../tests/sameMarkup';
import {ExtensionsManager, WysiwygEditor} from '../../../core';
import {ReactRenderStorage} from '../../../modules/react-renderer';
import {appendColumn, appendRow} from '../../../table-utils';
import {TableDesc} from '../../../table-utils/table-desc';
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

const {same} = createMarkupChecker({parser, serializer});

describe('YfmTable extension', () => {
    it('should render the alignment attribute on a cell spanning two rows', () => {
        const editor = new WysiwygEditor({
            initialContent: '#|\n||::{align="bottom-right"} A | B ||\n|| ^ | C ||\n|#',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(YfmTable, {}),
        });
        try {
            const cell = editor.dom.querySelector('td[rowspan="2"]');
            expect(cell?.getAttribute('data-cell-align')).toBe('cell-align-bottom-right');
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

    it.each([
        ['align="right" bgcolor="red"', 'cell-align-top-right', 'red'],
        ['style="text-align:center;vertical-align:bottom;background-color:red"', null, 'red'],
        [
            'cell-align="cell-align-bottom-right" data-bg="blue-100"',
            'cell-align-bottom-right',
            null,
        ],
    ])('should parse external HTML cell attributes %s', (attrs, align, background) => {
        expectPastedCell(attrs, {
            [YfmTableAttr.CellAlign]: align,
            [YfmTableAttr.CellBg]: background,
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
        ['valign="bottom"', 'cell-align-bottom-left'],
        ['style="vertical-align: middle"', 'cell-align-center'],
        ['align="center" valign="middle"', 'cell-align-center'],
        ['align="right" valign="middle"', null],
        ['align="justify"', null],
        ['data-cell-align="two classes"', null],
        [
            'align="left" valign="bottom" style="text-align: right; vertical-align: top"',
            'cell-align-top-right',
        ],
        ['data-cell-align="cell-align-center" style="text-align: right"', 'cell-align-center'],
    ])('should map HTML alignment %s to a supported YFM value', (attrs, align) => {
        expectPastedCell(attrs, {[YfmTableAttr.CellAlign]: align});
    });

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
            [YfmTableAttr.CellAlign]: 'cell-align-bottom-right',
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

    it.each([
        ['cell-align-top-left', 'top-left'],
        ['cell-align-top-center', 'top-center'],
        ['cell-align-top-right', 'top-right'],
        ['cell-align-center', 'center'],
        ['cell-align-bottom-left', 'bottom-left'],
        ['cell-align-bottom-center', 'bottom-center'],
        ['cell-align-bottom-right', 'bottom-right'],
    ])('should serialize %s as a cell attribute when enabled', (cellAlign, align) => {
        const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(YfmTableSpecs, {newCellAlignSyntax: true}),
        }).buildDeps();
        const tableDoc = doc(
            table(tbody(tr(td({[YfmTableAttr.CellAlign]: cellAlign}, p('Cell'))))),
        );
        const expected = `#|\n||::{align="${align}"}\n\nCell\n\n||\n|#\n\n`;

        expect(tableSerializer.serialize(tableDoc)).toBe(expected);
        expect(tableParser.parse(expected)).toMatchNodeJson(tableDoc);
    });

    it.each([{}, {newCellAlignSyntax: false}])(
        'should keep legacy alignment serialization with options %j',
        (options) => {
            const {serializer: tableSerializer} = new ExtensionsManager({
                extensions: (builder) =>
                    builder.use(BaseSchemaSpecs, {}).use(YfmTableSpecs, options),
            }).buildDeps();
            const tableDoc = doc(
                table(tbody(tr(td({[YfmTableAttr.CellAlign]: 'cell-align-center'}, p('Cell'))))),
            );
            const expected = '#|\n||\n\nCell\n\n{.cell-align-center}\n||\n|#\n\n';

            expect(tableSerializer.serialize(tableDoc)).toBe(expected);
        },
    );

    it('should serialize alignment and background in the same cell attributes', () => {
        const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(YfmTableSpecs, {newCellAlignSyntax: true}),
        }).buildDeps();
        const tableDoc = doc(
            table(
                tbody(
                    tr(
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'info',
                                [YfmTableAttr.CellAlign]: 'cell-align-center',
                            },
                            p('First'),
                        ),
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'warning',
                                [YfmTableAttr.CellAlign]: 'cell-align-bottom-right',
                            },
                            p('Second'),
                        ),
                    ),
                ),
            ),
        );
        const expected = dd`
            #|
            ||::{bg="info" align="center"}

            First

            |::{bg="warning" align="bottom-right"}

            Second

            ||
            |#


            `;

        expect(tableSerializer.serialize(tableDoc)).toBe(expected);
        expect(tableParser.parse(expected)).toMatchNodeJson(tableDoc);
    });

    it('should place cell attributes after a leading rowspan marker', () => {
        const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(YfmTableSpecs, {newCellAlignSyntax: true}),
        }).buildDeps();
        const tableDoc = doc(
            table(
                tbody(
                    tr(td({[YfmTableAttr.Rowspan]: '2'}, p('First')), td(p('Other'))),
                    tr(
                        td(
                            {
                                [YfmTableAttr.CellBg]: 'warning',
                                [YfmTableAttr.CellAlign]: 'cell-align-bottom-right',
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

            ^|::{bg="warning" align="bottom-right"}

            Second

            ||
            |#


            `;

        expect(tableSerializer.serialize(tableDoc)).toBe(expected);
        expect(tableParser.parse(expected)).toMatchNodeJson(tableDoc);
    });

    it.each([
        {
            name: 'a blockquote',
            content: bq(p('Cell')),
            expectedMarkup: dd`
                #|
                ||::{align="center"}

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
                ||::{align="center"}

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
            const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
                extensions: (builder) =>
                    builder
                        .use(BaseSchemaSpecs, {})
                        .use(BlockquoteSpecs)
                        .use(YfmTableSpecs, {newCellAlignSyntax: true}),
            }).buildDeps();
            const expectedDoc = doc(
                table(tbody(tr(td({[YfmTableAttr.CellAlign]: 'cell-align-center'}, content)))),
            );

            expect(tableSerializer.serialize(expectedDoc)).toBe(expectedMarkup);
            expect(tableParser.parse(expectedMarkup)).toMatchNodeJson(expectedDoc);
        },
    );

    it.each([false, true])(
        'should serialize edited aligned cells as cell attributes (preserveEmptyRows=%s)',
        (preserveEmptyRows) => {
            const {markupParser: tableParser, serializer: tableSerializer} = new ExtensionsManager({
                extensions: (builder) =>
                    builder
                        .use(BaseSchemaSpecs, {preserveEmptyRows})
                        .use(YfmTableSpecs, {newCellAlignSyntax: true}),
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
                                    [YfmTableAttr.CellAlign]: 'cell-align-center',
                                },
                                p('Cell 1'),
                            ),
                            td(p('Cell 2')),
                        ),
                        tr(
                            td(
                                {[YfmTableAttr.CellAlign]: 'cell-align-center'},
                                p('Cell 100000000000'),
                            ),
                        ),
                    ),
                ),
            );
            const expectedMarkup = dd`
                #|
                ||::{align="center"}

                Cell 1

                |

                Cell 2

                ||
                ||

                ^|::{align="center"}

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
                        .use(YfmTableSpecs, {newCellAlignSyntax: true}),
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
                    tr(td({[YfmTableAttr.CellAlign]: 'cell-align-center'}, p('Cell'), p('\u00a0'))),
                ),
            );
            const expectedDoc = doc(blockquote ? bq(tableNode) : tableNode);
            const expectedMarkup = blockquote
                ? dd`
                    >\u0020
                    > #|
                    > ||::{align="center"}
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
                    ||::{align="center"}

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

    it('should preserve cell-align', () => {
        const markup = `
#|
||

cell11

{.cell-align-bottom-right}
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
                                {[YfmTableAttr.CellAlign]: 'cell-align-bottom-right'},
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
