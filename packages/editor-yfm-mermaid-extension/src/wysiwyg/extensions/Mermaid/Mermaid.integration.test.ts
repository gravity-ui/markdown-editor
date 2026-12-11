// @vitest-environment jsdom
import {duplicateRange} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/duplicate-range.js';
import {entityIdAttr} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import {
    TableCellSelection,
    getTableGeometry,
} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/table/cell-selection/index.js';
import {findChildTableCells} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/table/utils.js';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {
    ReactRenderStorage,
    ReactRendererExtension,
    Table,
    YfmTable,
} from '@gravity-ui/markdown-editor/extensions';
import {type Node, Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {EditorState, type Selection, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {assert, describe, expect, it, onTestFinished, vi} from 'vitest';

import {Mermaid} from './Mermaid';

const {schema, markupParser, plugins, nodeViews, rawActions} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(Table)
            .use(YfmTable, {controls: false})
            .use(Mermaid, {loadRuntimeScript: () => {}}),
}).build();

const markdownTable = '| one | two |\n| --- | --- |\n| a | b |';

describe('Mermaid integration', () => {
    it.each([
        ['Markdown', markdownTable],
        ['YFM', '#|\n|| one | two ||\n|#'],
        ['empty YFM', '#|\n|| | ||\n|#'],
    ])('should disable diagram insertion for selected cells in a %s table', (_name, markup) => {
        const view = createView(markup);
        const geometry = getTableGeometry(view.state.doc.child(0));
        const first = geometry?.cellAt(0, 0);
        const second = geometry?.cellAt(0, 1);
        assert.isOk(first);
        assert.isOk(second);
        for (const last of [first, second]) {
            expectInsertionDisabled(
                view,
                TableCellSelection.create(view.state.doc, first.offset, last.offset),
            );
        }
    });

    it('should disable diagram insertion for selected text', () => {
        const view = createView('word');
        expectInsertionDisabled(view, TextSelection.create(view.state.doc, 1, 5));
    });

    it('should disable diagram insertion inside a box that only allows line nodes', () => {
        const restricted = new Schema({
            nodes: schema.spec.nodes.append({
                box: {group: 'block', content: 'line+', isolating: true, toDOM: () => ['div', 0]},
                line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
            }),
            marks: schema.spec.marks,
        });
        const line = restricted.node('line', null, restricted.text('ab'));
        const doc = restricted.node('doc', null, restricted.node('box', null, line));
        expectInsertionDisabled(createView(doc), TextSelection.create(doc, 3));
    });

    it('should disable diagram insertion at a cursor in an inline-only table cell', () => {
        const view = createView(markdownTable);
        expectInsertionDisabled(view, TextSelection.atStart(view.state.doc));
    });

    it('should give the copied diagram a new entity ID when duplicating a YFM table row', () => {
        const view = createView('#|\n||\n```mermaid\ngraph TD\n```\n||\n|#');
        const ids = () =>
            findChildTableCells(view.state.doc).map(({node}) => node.child(0).attrs[entityIdAttr]);
        const [original] = ids();
        expect(original).toEqual(expect.any(String));

        duplicateRange({tablePos: 0, type: 'row', rangeIdx: 0})(view.state, view.dispatch);

        const [source, copy] = ids();
        expect(source).toBe(original);
        expect(copy).toEqual(expect.any(String));
        expect(copy).not.toBe(source);
    });
});

function createView(content: string | Node) {
    const doc = typeof content === 'string' ? markupParser.parse(content) : content;
    const state = EditorState.create({doc, plugins});
    const view = new EditorView(null, {state, nodeViews});
    onTestFinished(() => view.destroy());
    return view;
}

function expectInsertionDisabled(view: EditorView, selection: Selection) {
    view.dispatch(view.state.tr.setSelection(selection));
    const dispatch = vi.fn();
    const action = rawActions.createMermaid;
    expect(action.isEnable(view.state, undefined, view)).toBe(false);
    action.run(view.state, dispatch, view);
    expect(dispatch).not.toHaveBeenCalled();
}
