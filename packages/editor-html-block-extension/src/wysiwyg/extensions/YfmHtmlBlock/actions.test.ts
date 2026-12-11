// @vitest-environment jsdom
import {Table, TableCellSelection, getTableGeometry} from '@gravity-ui/markdown-editor';
import {type ExtensionAuto, ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {EditorState, type Selection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {assert, expect, it, vi} from 'vitest';

import {YfmHtmlBlockSpecs} from './YfmHtmlBlockSpecs';
import {addYfmHtmlBlock} from './actions';

const RestrictedTitle: ExtensionAuto = (builder) => {
    builder
        .addNodeSpec('title', () => ({
            group: 'block',
            content: 'text*',
            isolating: true,
            toDOM: () => ['h2', 0],
        }))
        .addMarkdownTokenParserSpec('title', () => ({type: 'block', name: 'title'}))
        .addNodeSerializerSpec('title', () => () => {});
};

const {markupParser, schema} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Table).use(YfmHtmlBlockSpecs, {}).use(RestrictedTitle),
}).buildDeps();

it('should disable insertion when table cells are selected', () => {
    const doc = markupParser.parse('| One | Two |\n| --- | --- |\n| A | B |');
    const table = doc.firstChild;
    assert(table);
    const geometry = getTableGeometry(table);
    assert(geometry);
    const anchor = geometry.cellAt(0, 0);
    const head = geometry.cellAt(0, 1);
    assert(anchor && head);

    expectInsertionDisabled(TableCellSelection.create(doc, anchor.offset, head.offset));
});

it('should disable insertion when text is selected', () => {
    const doc = markupParser.parse('word');

    expectInsertionDisabled(TextSelection.create(doc, 1, 5));
});

it('should disable insertion inside a restricted text block', () => {
    const doc = schema.nodes.doc.create(
        null,
        schema.nodes.title.create(null, schema.text('Title')),
    );

    expectInsertionDisabled(TextSelection.create(doc, 2));
});

function expectInsertionDisabled(selection: Selection) {
    const state = EditorState.create({doc: selection.$from.doc, selection});
    const view = new EditorView(null, {state});
    const dispatch = vi.fn();

    try {
        expect(addYfmHtmlBlock.isEnable(state, undefined, view)).toBe(false);
        addYfmHtmlBlock.run(state, dispatch, view);
        expect(dispatch).not.toHaveBeenCalled();
    } finally {
        view.destroy();
    }
}
