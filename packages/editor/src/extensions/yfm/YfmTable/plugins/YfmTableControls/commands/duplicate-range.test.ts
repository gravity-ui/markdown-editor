import noop from 'es-toolkit/compat/noop';
import {history, undo} from 'prosemirror-history';
import {EditorState, TextSelection} from 'prosemirror-state';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager, WysiwygEditor} from 'src/core';
import {Mermaid} from 'src/extensions/additional/Mermaid';
import {YfmHtmlBlock} from 'src/extensions/additional/YfmHtmlBlock';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {ReactRendererExtension} from 'src/extensions/behavior/ReactRenderer';
import {BoldSpecs} from 'src/extensions/markdown/Bold/BoldSpecs';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {TableDesc} from 'src/table-utils/table-desc';
import {findChildTableCells} from 'src/table-utils/utils';
import {entityIdAttr} from 'src/utils/entity-id';

import {YfmTable} from '../../..';
import {applyCommand} from '../../../../../../../tests/utils';
import {YfmTableNode, YfmTableSpecs} from '../../../YfmTableSpecs';

import {duplicateRange} from './duplicate-range';
import {insertEmptyRow} from './insert-empty-row';

const {markupParser, schema} = new ExtensionsManager({
    extensions: (builder) => {
        builder.use(BaseSchemaSpecs, {}).use(BoldSpecs).use(YfmTableSpecs, {});
        for (const name of Object.values(YfmTableNode)) {
            builder.overrideNodeSpec(name, (spec) => ({
                ...spec,
                attrs: {...spec.attrs, id: {default: null}},
            }));
        }
    },
}).buildDeps();

describe('duplicateRange', () => {
    it('should duplicate the last body row without changing the header or surrounding content', () => {
        const doc = markupParser.parse(
            'before\n\n#|\n|:{header-rows="1"}\n|| H ||\n|| B ||\n|#\n\nafter',
        );
        const state = EditorState.create({doc});
        const {tr} = applyCommand(
            state,
            duplicateRange({tablePos: doc.child(0).nodeSize, type: 'row', rangeIdx: 1}),
        );

        expect(tr.doc).toMatchNode(
            markupParser.parse(
                'before\n\n#|\n|:{header-rows="1"}\n|| H ||\n|| B ||\n|| B ||\n|#\n\nafter',
            ),
        );
        expect(tr.selection.$from.parent.textContent).toBe('B');
        expect(tr.selection).toBeInstanceOf(TextSelection);
        expect(tr.selection.$from.index(2)).toBe(2);
        expect(tr.selection.$from.parentOffset).toBe(0);
    });

    it.each(['row', 'column'] as const)(
        'should preserve metadata and nested content when duplicating a %s',
        (type) => {
            const paragraph = markupParser.parse('**bold**').child(0);
            const cell = schema.nodes.yfm_td.create(
                {
                    id: 'cell',
                    'data-bg': 'yellow',
                    'data-cell-align': 'cell-align-center',
                    'data-halign': 'end',
                    'data-valign': 'bottom',
                },
                [paragraph, markupParser.parse('#|\n|| nested ||\n|#').child(0)],
            );
            const row = schema.nodes.yfm_tr.create({id: 'row'}, cell);
            const body = schema.nodes.yfm_tbody.create({id: 'body'}, row);
            const table = schema.nodes.yfm_table.create({id: 'table'}, body);
            const state = EditorState.create({doc: schema.nodes.doc.create(null, table)});
            const command = duplicateRange({tablePos: 0, type, rangeIdx: 0});

            expect(command(state)).toBe(true);
            const {tr} = applyCommand(state, command);
            const result = tr.doc.child(0);
            expect(result.attrs).toEqual(table.attrs);
            expect(result.child(0).attrs).toEqual(body.attrs);
            result.child(0).forEach((actualRow) => {
                expect(actualRow.attrs).toEqual(row.attrs);
                actualRow.forEach((actualCell) => expect(actualCell).toMatchNode(cell));
            });
            expect(TableDesc.create(result)).toMatchObject(
                type === 'row' ? {rows: 2, cols: 1} : {rows: 1, cols: 2},
            );
            expect(() => tr.doc.check()).not.toThrow();
        },
    );

    it('should give copied Mermaid and HTML blocks their own entity IDs', () => {
        const editor = new WysiwygEditor({
            initialContent: '#|\n||\n```mermaid\ngraph TD\n```\n\n::: html\n<p>A</p>\n:::\n||\n|#',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(YfmTable, {})
                    .use(Mermaid, {loadRuntimeScript: noop})
                    .use(YfmHtmlBlock, {}),
        });
        try {
            const cellIds = () =>
                findChildTableCells(editor.doc).map(({node}) =>
                    node.content.content.map((block) => block.attrs[entityIdAttr]),
                );
            const [original] = cellIds();
            const {view} = editor;
            duplicateRange({tablePos: 0, type: 'row', rangeIdx: 0})(view.state, view.dispatch);
            const [source, copy] = cellIds();

            expect(source).toEqual(original);
            expect(copy).toEqual([expect.any(String), expect.any(String)]);
            expect(new Set([...source, ...copy]).size).toBe(4);
        } finally {
            editor.destroy();
        }
    });

    it('should undo duplication separately from inserting the source row', () => {
        const state = EditorState.create({
            doc: markupParser.parse('#|\n|| A ||\n|#'),
            plugins: [history()],
        });
        const inserted = state.apply(
            applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: 1})).tr,
        );
        const copied = inserted.apply(
            applyCommand(inserted, duplicateRange({tablePos: 0, type: 'row', rangeIdx: 1})).tr,
        );

        expect(applyCommand(copied, undo).tr.doc).toMatchNode(inserted.doc);
    });

    it('should duplicate header rows with fully covered rows and keep the remaining body', () => {
        const doc = markupParser.parse(
            '#|\n|:{header-rows="2"}\n|| A | B ||\n|| ^ | ^ ||\n|| C | D ||\n|#',
        );
        const state = EditorState.create({doc});
        const {res, tr} = applyCommand(
            state,
            duplicateRange({tablePos: 0, type: 'row', rangeIdx: 0}),
        );

        expect(res).toBe(true);
        expect(tr.doc).toMatchNode(
            markupParser.parse(
                '#|\n|:{header-rows="4"}\n|| A | B ||\n|| ^ | ^ ||\n|| A | B ||\n|| ^ | ^ ||\n|| C | D ||\n|#',
            ),
        );
    });

    it.each([
        {
            name: 'bottom rowspan boundary',
            type: 'row',
            rangeIdx: 0,
            markup: '#|\n|| A | B ||\n|| C | ^ ||\n|#',
        },
        {
            name: 'top rowspan boundary',
            type: 'row',
            rangeIdx: 1,
            markup: '#|\n|| A | B ||\n|| C | ^ ||\n|#',
        },
        {
            name: 'right colspan boundary',
            type: 'column',
            rangeIdx: 0,
            markup: '#|\n|| A | B ||\n|| C | > ||\n|#',
        },
        {
            name: 'left colspan boundary',
            type: 'column',
            rangeIdx: 1,
            markup: '#|\n|| A | B ||\n|| C | > ||\n|#',
        },
        {
            name: 'header and body boundary',
            type: 'row',
            rangeIdx: 0,
            markup: '#|\n|:{header-rows="1"}\n|| A | B ||\n|| ^ | C ||\n|#',
        },
    ] as const)(
        'should reject a range across the $name without changing the document',
        ({type, rangeIdx, markup}) => {
            const state = EditorState.create({doc: markupParser.parse(markup)});
            const command = duplicateRange({tablePos: 0, type, rangeIdx});

            expect(applyCommand(state, command)).toEqual({res: false, tr: undefined});
        },
    );

    it.each([
        {
            name: 'partly covered row',
            source: '#|\n|| A | > | B ||\n|| C | D | E ||\n|| ^ | F | G ||\n|#',
            expected:
                '#|\n|| A | > | A | > | B ||\n|| C | D | C | D | E ||\n|| ^ | F | ^ | F | G ||\n|#',
        },
        {
            name: 'fully covered range',
            source: '#|\n|| A | > | B ||\n|| ^ | ^ | C ||\n|| D | E | F ||\n|#',
            expected:
                '#|\n|| A | > | A | > | B ||\n|| ^ | ^ | ^ | ^ | C ||\n|| D | E | D | E | F ||\n|#',
        },
    ])('should duplicate merged columns with a $name', ({source, expected}) => {
        const doc = markupParser.parse(source);
        const state = EditorState.create({doc});
        const {res, tr} = applyCommand(
            state,
            duplicateRange({tablePos: 0, type: 'column', rangeIdx: 0}),
        );

        expect(res).toBe(true);
        expect(tr.doc).toMatchNode(markupParser.parse(expected));
        expect(tr.selection.$from.parent.textContent).toBe('A');
        expect(tr.selection.$from.index(3)).toBe(1);
    });
});
