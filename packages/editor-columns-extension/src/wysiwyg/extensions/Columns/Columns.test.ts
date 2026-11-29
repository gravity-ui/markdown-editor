// @vitest-environment jsdom
import {EditorState as MarkupEditorState} from '@gravity-ui/markdown-editor/cm/state';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {history, undo} from '@gravity-ui/markdown-editor/pm/history';
import {type Command, EditorState, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {afterEach, describe, expect, it} from 'vitest';

import {insertColumns as insertColumnsMarkup} from '../../../markup/commands/insertColumns';

import {ColumnsSpecs, columnsItemNodeName, columnsNodeName} from './ColumnsSpecs';
import {
    clearColumn,
    insertColumn,
    insertColumns,
    removeColumn,
    setColumnsCount,
    setColumnsWidths,
} from './commands';
import {columnsWidthsPlugin} from './plugins/ColumnsWidthsPlugin';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(ColumnsSpecs),
}).buildDeps();

const column = (attrs: string, text: string) => `:::columns-item${attrs}\n\n${text}\n\n:::`;
const section = (attrs: string, ...columns: string[]) =>
    [`:::columns${attrs}`, ...columns, ':::'].join('\n\n');

let view: EditorView | undefined;
afterEach(() => {
    view?.destroy();
    view = undefined;
});

function createView(markup: string) {
    view = new EditorView(document.createElement('div'), {
        state: EditorState.create({
            schema,
            doc: markupParser.parse(markup),
            plugins: [history(), columnsWidthsPlugin()],
        }),
    });
    return view;
}

function run(editor: EditorView, command: Command) {
    return command(editor.state, editor.dispatch, editor);
}

const widths = (editor: EditorView) =>
    editor.state.doc.firstChild?.children.map((item) => item.attrs.width);

/** The position of the column at `index` in the first section. */
function columnPos(editor: EditorView, index: number) {
    let pos = 1;
    for (let i = 0; i < index; i++) pos += editor.state.doc.firstChild!.child(i).nodeSize;
    return pos;
}

describe('Columns extension', () => {
    it('should round trip a section with widths and fills', () => {
        const markup = section(
            '{bg-color="blue-light"}',
            column('{width="8" bg-color="green-medium" valign="middle"}', 'Wide'),
            column('{width="4"}', 'Narrow'),
        );
        const doc = markupParser.parse(markup);
        expect(doc.firstChild?.type.name).toBe(columnsNodeName);
        expect(doc.firstChild?.attrs).toEqual({'bg-color': 'blue-light'});
        expect(doc.firstChild?.firstChild?.attrs).toEqual({
            width: 8,
            'bg-color': 'green-medium',
            valign: 'middle',
        });
        expect(serializer.serialize(doc)).toBe(markup);
    });

    it('should omit even widths', () => {
        const markup = section('', column('', 'A'), column('', 'B'));
        expect(serializer.serialize(markupParser.parse(markup))).toBe(markup);
    });

    it('should insert a section with even columns and undo the insertion', () => {
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertColumns(3))).toBe(true);
        expect(widths(editor)).toEqual([4, 4, 4]);
        expect(editor.state.selection.$from.node(2).type.name).toBe(columnsItemNodeName);
        expect(editor.state.selection.$from.index(1)).toBe(0);
        expect(undo(editor.state, editor.dispatch)).toBe(true);
        expect(editor.state.doc.firstChild?.type.name).toBe('paragraph');
    });

    it.each([0, 6])('should not insert a section of %i columns', (count) => {
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertColumns(count))).toBe(false);
    });

    it('should not insert a section inside a column', () => {
        const editor = createView(section('', column('', 'A')));
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3)));
        expect(run(editor, insertColumns(2))).toBe(false);
    });

    it('should change the number of columns and keep the remaining content', () => {
        const editor = createView(
            section('', column('{width="8"}', 'A'), column('{width="4"}', 'B')),
        );
        expect(run(editor, setColumnsCount(0, 3))).toBe(true);
        expect(widths(editor)).toEqual([4, 4, 4]);
        expect(run(editor, setColumnsCount(0, 1))).toBe(true);
        expect(widths(editor)).toEqual([12]);
        expect(editor.state.doc.firstChild?.textContent).toBe('A');
    });

    it('should add a column after the selected one and move the cursor into it', () => {
        const editor = createView(section('', column('', 'A'), column('', 'B')));
        expect(run(editor, insertColumn(columnPos(editor, 0), 'after'))).toBe(true);
        expect(widths(editor)).toEqual([4, 4, 4]);
        expect(editor.state.selection.$from.index(1)).toBe(1);
        expect(editor.state.doc.firstChild?.child(1).textContent).toBe('');
    });

    it('should not add a sixth column', () => {
        const editor = createView(
            section('', ...['A', 'B', 'C', 'D', 'E'].map((text) => column('', text))),
        );
        expect(run(editor, insertColumn(columnPos(editor, 0), 'before'))).toBe(false);
    });

    it('should remove a column and keep the last one', () => {
        const editor = createView(
            section('', column('{width="8"}', 'A'), column('{width="4"}', 'B')),
        );
        expect(run(editor, removeColumn(columnPos(editor, 1)))).toBe(true);
        expect(widths(editor)).toEqual([12]);
        expect(editor.state.selection.$from.index(1)).toBe(0);
        expect(run(editor, removeColumn(columnPos(editor, 0)))).toBe(false);
    });

    it('should clear a column', () => {
        const editor = createView(section('', column('', 'A\n\nB'), column('', 'C')));
        expect(run(editor, clearColumn(columnPos(editor, 0)))).toBe(true);
        expect(editor.state.doc.firstChild?.child(0).textContent).toBe('');
        expect(editor.state.doc.firstChild?.child(0).childCount).toBe(1);
    });

    it('should set widths that fill the grid', () => {
        const editor = createView(section('', column('', 'A'), column('', 'B')));
        expect(run(editor, setColumnsWidths(0, [9, 3]))).toBe(true);
        expect(widths(editor)).toEqual([9, 3]);
    });

    it('should split the grid evenly when the widths do not fill it', () => {
        const editor = createView(
            section('', column('{width="8"}', 'A'), column('{width="4"}', 'B')),
        );
        editor.dispatch(editor.state.tr.setNodeAttribute(columnPos(editor, 0), 'width', 9));
        expect(widths(editor)).toEqual([6, 6]);
    });

    it('should insert the same section in both editor modes', () => {
        const state = MarkupEditorState.create();
        let markup = '';
        insertColumnsMarkup(2)({
            state,
            dispatch: (tr) => {
                markup = tr.state.doc.toString();
            },
        });
        const doc = markupParser.parse(markup);
        expect(doc.firstChild?.type.name).toBe(columnsNodeName);
        expect(doc.firstChild?.childCount).toBe(2);
        expect(doc.firstChild?.children.map((item) => item.attrs.width)).toEqual([6, 6]);
    });
});
