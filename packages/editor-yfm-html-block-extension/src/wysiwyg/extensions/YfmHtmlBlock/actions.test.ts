// @vitest-environment jsdom
import type {NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {EditorState, type Selection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type ExtensionAuto,
    ExtensionsManager,
    bindActions,
} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {Table, YfmTable} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {TableCellSelection, getTableGeometry} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {assert, describe, expect, it, vi} from 'vitest';

import {YfmHtmlBlock} from './YfmHtmlBlock';

const restrictedNodes: Record<string, NodeSpec> = {
    title: {group: 'block', content: 'text*', isolating: true, toDOM: () => ['h2', 0]},
    box: {group: 'block', content: 'line+', isolating: true, toDOM: () => ['div', 0]},
    line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
};

const Restricted: ExtensionAuto = (builder) => {
    for (const [name, spec] of Object.entries(restrictedNodes)) {
        builder
            .addNodeSpec(name, () => spec)
            .addMarkdownTokenParserSpec(name, () => ({type: 'block', name}))
            .addNodeSerializerSpec(name, () => () => {});
    }
};

const {markupParser, schema, rawActions} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(Table)
            .use(YfmTable, {controls: false})
            .use(YfmHtmlBlock, {})
            .use(Restricted),
}).build();

describe.each([
    {name: 'Markdown', markup: '| One | Two |\n| --- | --- |\n| A | B |'},
    {name: 'YFM', markup: '#|\n|| One | Two ||\n|#'},
    {name: 'empty YFM', markup: '#|\n|| | ||\n|#'},
])('$name table', ({markup}) => {
    it.each([
        {selection: 'one cell', headColumn: 0},
        {selection: 'two cells', headColumn: 1},
    ])('should disable insertion when the selection covers $selection', ({headColumn}) => {
        const doc = markupParser.parse(markup);
        const geometry = getTableGeometry(doc.child(0));
        assert(geometry);
        const anchor = geometry.cellAt(0, 0);
        const head = geometry.cellAt(0, headColumn);
        assert(anchor && head);

        expectInsertionDisabled(TableCellSelection.create(doc, anchor.offset, head.offset));
    });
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

it('should disable insertion inside a box that only allows line nodes', () => {
    const line = schema.nodes.line.create(null, schema.text('Line'));
    const doc = schema.nodes.doc.create(null, schema.nodes.box.create(null, line));

    expectInsertionDisabled(TextSelection.create(doc, 3));
});

function expectInsertionDisabled(selection: Selection) {
    const state = EditorState.create({doc: selection.$from.doc, selection});
    const view = new EditorView(null, {state});
    const dispatch = vi.spyOn(view, 'dispatch');

    try {
        const action = bindActions(rawActions)(view).createYfmHtmlBlock;
        expect(action.isEnable()).toBe(false);
        action.run({});
        expect(dispatch).not.toHaveBeenCalled();
    } finally {
        view.destroy();
    }
}
