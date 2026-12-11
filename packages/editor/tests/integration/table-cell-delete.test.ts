import {history, redo, undo, undoDepth} from 'prosemirror-history';
import {Fragment} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {afterEach, assert, describe, expect, it} from 'vitest';

import {type Extension, ExtensionsManager} from '#core';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {TableCellSelectionExtension} from 'src/wysiwyg/extensions/behavior/TableCellSelection';
import {ImageSpecs} from 'src/wysiwyg/extensions/markdown/Image/ImageSpecs';
import {Lists} from 'src/wysiwyg/extensions/markdown/Lists';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {YfmTableAttr, YfmTableNode} from 'src/wysiwyg/extensions/yfm/YfmTable/YfmTableSpecs/const';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';

const markdown = '| H | X |\n| --- | --- |\n| A | B |\n| C | D |';
const yfm = '#|\n|| H | X ||\n|| A | B ||\n|| C | D ||\n|#';

const views: EditorView[] = [];
afterEach(() => views.splice(0).forEach((view) => view.destroy()));

describe('Selected cell deletion', () => {
    it.each([
        {name: 'header', from: 0, to: 0, key: 'Delete', ctrlKey: false},
        {
            name: 'header with a body row',
            from: 0,
            to: 1,
            key: 'Backspace',
            ctrlKey: true,
        },
        {name: 'all body rows', from: 1, to: 2, key: 'Delete', ctrlKey: true},
        {
            name: 'only body row',
            markup: '| H | X |\n| --- | --- |\n| A | B |',
            from: 1,
            to: 1,
            key: 'Backspace',
            ctrlKey: false,
        },
    ])(
        'should clear but keep the Markdown $name',
        ({markup: source = markdown, from, to, key, ctrlKey}) => {
            const view = createView(source);
            selectCells(view, [from, 0], [to, 1]);
            pressKey(view, key, {ctrlKey});
            const cleared = view.state;
            expect(cleared.selection).toBeInstanceOf(TableCellSelection);
            expect(undoDepth(cleared)).toBe(1);

            pressKey(view, key, {ctrlKey});
            expect(view.state.doc.eq(cleared.doc)).toBe(true);
            expect(view.state.selection.eq(cleared.selection)).toBe(true);
            expect(undoDepth(view.state)).toBe(1);
        },
    );

    it.each([
        {key: 'Backspace', ctrlKey: false},
        {key: 'Delete', ctrlKey: false},
        {key: 'Backspace', ctrlKey: true},
        {key: 'Delete', ctrlKey: true},
    ])(
        'should remove an initially empty Markdown table with $key (Ctrl: $ctrlKey)',
        ({key, ctrlKey}) => {
            const view = createView('| | |\n| --- | --- |\n| | |');
            selectCells(view, [0, 0], [1, 1]);
            pressKey(view, key, {ctrlKey});
            expect(view.state.doc.child(0).type.name).toBe('paragraph');
            expect(undoDepth(view.state)).toBe(1);
        },
    );

    it.each([
        {
            name: 'Markdown body row',
            markup: markdown,
            from: [1, 0],
            to: [1, 1],
            text: 'HXCD',
            width: 2,
            height: 2,
        },
        {
            name: 'Markdown column',
            markup: markdown,
            from: [0, 0],
            to: [2, 0],
            text: 'XBD',
            width: 1,
            height: 3,
        },
        {
            name: 'YFM header',
            markup: yfm,
            from: [0, 0],
            to: [0, 1],
            text: 'ABCD',
            width: 2,
            height: 2,
            headers: 0,
        },
        {
            name: 'YFM body',
            markup: yfm,
            from: [1, 0],
            to: [2, 1],
            text: 'HX',
            width: 2,
            height: 1,
            headers: 1,
        },
        {
            name: 'YFM column',
            markup: yfm,
            from: [0, 1],
            to: [2, 1],
            text: 'HAC',
            width: 1,
            height: 3,
            headers: 1,
        },
    ] as const)(
        'should clear then remove the $name',
        ({markup, from, to, text, width, height, ...attrs}) => {
            const view = createView(markup);
            if ('headers' in attrs)
                view.dispatch(view.state.tr.setNodeAttribute(0, YfmTableAttr.HeaderRows, 1));
            selectCells(view, from, to);
            pressKey(view);
            pressKey(view, 'Backspace', {repeat: true});

            const table = view.state.doc.child(0);
            expect(table.textContent).toBe(text);
            expect(getTableGeometry(table)).toMatchObject({width, height});
            if ('headers' in attrs)
                expect(table.attrs[YfmTableAttr.HeaderRows]).toBe(attrs.headers);
            expect(view.state.selection).toBeInstanceOf(TextSelection);
        },
    );

    it.each([
        {name: 'Markdown', markup: markdown},
        {name: 'YFM', markup: yfm},
    ])('should only clear an inner selection in $name', ({markup}) => {
        const view = createView(markup);
        selectCells(view, [1, 0]);
        pressKey(view);
        const cleared = view.state;
        expect(cleared.doc.textContent).toBe('HXBCD');
        pressKey(view);
        expect(view.state.doc.eq(cleared.doc)).toBe(true);
        expect(view.state.selection.eq(cleared.selection)).toBe(true);
        expect(undoDepth(view.state)).toBe(1);
    });

    it.each(['missing', 'rejecting'] as const)(
        'should only clear cells with a %s adapter',
        (adapter) => {
            const view = createView(yfm, (builder) => {
                builder.overrideNodeSpec(YfmTableNode.Table, (spec) => {
                    assert(spec.tableMatrix);
                    return {
                        ...spec,
                        tableMatrix:
                            adapter === 'missing'
                                ? undefined
                                : {...spec.tableMatrix, buildTable: () => null},
                    };
                });
            });
            selectCells(view, [1, 0], [1, 1]);
            pressKey(view);
            const cleared = view.state;
            expect(cleared.doc.textContent).toBe('HXCD');
            pressKey(view);
            expect(view.state.doc.eq(cleared.doc)).toBe(true);
            expect(view.state.selection.eq(cleared.selection)).toBe(true);
        },
    );

    it('should preserve metadata and merged cells through clearing and row removal', () => {
        const view = createView(yfm, (builder) => {
            for (const name of Object.values(YfmTableNode)) {
                builder.overrideNodeSpec(name, (spec) => ({
                    ...spec,
                    attrs: {...spec.attrs, payload: {default: null}},
                }));
            }
        });
        const {schema} = view.state;
        const cell = schema.node(
            'yfm_td',
            {colspan: 2, 'data-bg': 'yellow', payload: 'cell'},
            schema.node('paragraph', null, schema.text('merged')),
        );
        const row = schema.node('yfm_tr', {payload: 'row'}, cell);
        const kept = view.state.doc.child(0).child(0).child(1);
        const table = schema.node(
            'yfm_table',
            {payload: 'table'},
            schema.node('yfm_tbody', {payload: 'body'}, [row, kept]),
        );
        view.dispatch(
            view.state.tr
                .replaceWith(0, view.state.doc.content.size, table)
                .setMeta('addToHistory', false),
        );
        selectCells(view, [0, 0]);
        pressKey(view);
        const cleared = view.state.doc.child(0);
        expect(cleared.child(0).child(0).attrs).toEqual(row.attrs);
        expect(cleared.child(0).child(0).child(0).attrs).toEqual(cell.attrs);
        expect(getTableGeometry(cleared)).toMatchObject({width: 2, height: 2});

        pressKey(view);
        const result = view.state.doc.child(0);
        expect(result.attrs).toEqual(table.attrs);
        expect(result.child(0).attrs).toEqual(table.child(0).attrs);
        expect(result.child(0).childCount).toBe(1);
        expect(result.child(0).child(0).eq(kept)).toBe(true);
    });

    it.each([false, true])('should leave a read-only table unchanged when empty=%s', (empty) => {
        const view = createView(empty ? '#|\n|| | ||\n|#' : yfm);
        selectCells(view, [0, 0], [0, 1]);
        view.setProps({editable: () => false});
        const before = view.state;
        view.someProp('handleKeyDown', (handler) =>
            handler(view, new KeyboardEvent('keydown', {key: 'Backspace'})),
        );
        expect(view.state).toBe(before);
    });

    it.each([
        {
            name: 'spaces',
            content: [{type: 'paragraph', content: [{type: 'text', text: ' '}]}],
        },
        {
            name: 'two empty paragraphs',
            content: [{type: 'paragraph'}, {type: 'paragraph'}],
        },
        {
            name: 'an empty list',
            content: [
                {
                    type: 'bullet_list',
                    content: [{type: 'list_item', content: [{type: 'paragraph'}]}],
                },
            ],
        },
        {
            name: 'an image',
            content: [{type: 'paragraph', content: [{type: 'image', attrs: {src: 'image.png'}}]}],
        },
    ])('should clear $name before deleting a single-cell table', ({content}) => {
        const view = createView('#|\n|| A ||\n|#');
        selectCells(view, [0, 0]);
        const {schema, selection, tr} = view.state;
        view.dispatch(
            tr
                .replaceWith(selection.from, selection.to, Fragment.fromJSON(schema, content))
                .setMeta('addToHistory', false),
        );
        pressKey(view);
        expect(view.state.doc.child(0).type.name).toBe('yfm_table');
        expect(view.state.doc.textContent).toBe('');
        expect(view.state.selection).toBeInstanceOf(TableCellSelection);
        pressKey(view);
        expect(view.state.doc.child(0).type.name).toBe('paragraph');
    });

    it('should clear then remove a whole table with separate undo steps', () => {
        const view = createView('#|\n|| A | ||\n|| | D ||\n|#');
        selectCells(view, [0, 0], [1, 1]);
        const before = view.state;

        pressKey(view);
        const cleared = view.state;
        expect(cleared.doc.textContent).toBe('');
        expect(cleared.selection).toBeInstanceOf(TableCellSelection);
        expect(undoDepth(cleared)).toBe(1);

        pressKey(view);
        expect(view.state.doc.child(0).type.name).toBe('paragraph');
        expect(view.state.selection).toBeInstanceOf(TextSelection);
        expect(undoDepth(view.state)).toBe(2);
        expect(undo(view.state, view.dispatch)).toBe(true);
        expect(view.state.doc.eq(cleared.doc)).toBe(true);
        expect(view.state.selection.eq(cleared.selection)).toBe(true);
        expect(undo(view.state, view.dispatch)).toBe(true);
        expect(view.state.doc.eq(before.doc)).toBe(true);
        expect(view.state.selection.eq(before.selection)).toBe(true);
        expect(redo(view.state, view.dispatch)).toBe(true);
        expect(redo(view.state, view.dispatch)).toBe(true);
        expect(view.state.doc.child(0).type.name).toBe('paragraph');
    });
});

function createView(markup: string, extra?: Extension) {
    const {markupParser, plugins} = new ExtensionsManager({
        extensions: (builder) => {
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(ImageSpecs)
                .use(Lists, {})
                .use(Table)
                .use(YfmTable, {controls: false})
                .use(TableCellSelectionExtension);
            extra?.(builder);
        },
    }).build();
    const view = new EditorView(null, {
        state: EditorState.create({
            doc: markupParser.parse(markup),
            plugins: [...plugins, history()],
        }),
    });
    views.push(view);
    return view;
}

function selectCells(view: EditorView, from: readonly [number, number], to = from) {
    const geometry = getTableGeometry(view.state.doc.child(0));
    assert(geometry);
    const anchor = geometry.cellAt(...from);
    const head = geometry.cellAt(...to);
    assert(anchor && head);
    view.dispatch(
        view.state.tr.setSelection(
            TableCellSelection.create(view.state.doc, anchor.offset, head.offset),
        ),
    );
}

function pressKey(view: EditorView, key = 'Backspace', options: KeyboardEventInit = {}) {
    expect(
        view.someProp('handleKeyDown', (handler) =>
            handler(view, new KeyboardEvent('keydown', {key, ...options})),
        ),
    ).toBe(true);
    view.state.doc.check();
}
