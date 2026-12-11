import {EditorState, type Selection, TextSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it, vi} from 'vitest';

import {type ActionSpec, ExtensionsManager} from 'src/wysiwyg/core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {GapCursorSelection} from 'src/wysiwyg/extensions/behavior/Cursor/GapCursorSelection';
import {ImageSpecs} from 'src/wysiwyg/extensions/markdown/Image/ImageSpecs';
import {addImage} from 'src/wysiwyg/extensions/markdown/Image/actions';
import {LinkSpecs, linkType} from 'src/wysiwyg/extensions/markdown/Link/LinkSpecs';
import {linkCommand} from 'src/wysiwyg/extensions/markdown/Link/actions/linkActions';
import {linkActionSpec2} from 'src/wysiwyg/extensions/markdown/Link/actions/linkEnhanceActions';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {createTableAction} from 'src/wysiwyg/extensions/markdown/Table/actions/tableActions';
import {addImageWidget} from 'src/wysiwyg/extensions/yfm/ImgSize/ImageWidget/actions';
import {addImage as addSizedImage} from 'src/wysiwyg/extensions/yfm/ImgSize/actions';
import {VideoSpecs} from 'src/wysiwyg/extensions/yfm/Video/VideoSpecs';
import {addVideo} from 'src/wysiwyg/extensions/yfm/Video/actions';
import {YfmFileSpecs} from 'src/wysiwyg/extensions/yfm/YfmFile/YfmFileSpecs';
import {addFileWidget} from 'src/wysiwyg/extensions/yfm/YfmFile/YfmFileWidget/actions';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {createYfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable/actions';
import {createYfmTabs} from 'src/wysiwyg/extensions/yfm/YfmTabs/actions';
import {TableCellSelection, getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection';

const deps = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(Table)
            .use(YfmTable, {})
            .use(ImageSpecs)
            .use(VideoSpecs, {})
            .use(YfmFileSpecs)
            .use(LinkSpecs),
}).buildDeps();
const cursorActions: [string, ActionSpec, Record<string, unknown>?][] = [
    ['image', addImage(deps.schema), {src: 'image.png'}],
    ['sized image', addSizedImage(deps.schema), {src: 'image.png'}],
    ['image widget', addImageWidget(deps, {needToSetDimensionsForUploadedImages: false})],
    ['file widget', addFileWidget(deps)],
    ['video', addVideo, {service: 'youtube', url: 'https://www.youtube.com/watch?v=some-video'}],
];
const actions: typeof cursorActions = [
    ...cursorActions,
    ['link', linkCommand(linkType(deps.schema), deps), {href: 'https://example.com'}],
    ['addLink', linkActionSpec2(deps)],
    ['Markdown table', createTableAction(deps)],
    ['YFM table', createYfmTable],
    ['tabs', createYfmTabs],
];

describe.each([
    {name: 'Markdown', markup: '| one | two |\n| --- | --- |\n| a | b |', actions},
    {name: 'YFM', markup: '#|\n|| one | two ||\n|#', actions},
    {
        name: 'linked YFM',
        markup: '#|\n|| [one](https://example.com) | [two](https://example.com) ||\n|#',
        actions: actions.filter(([name]) => name === 'link' || name === 'addLink'),
    },
    {name: 'empty YFM', markup: '#|\n|| | ||\n|#', actions},
])('Actions with $name cell selection', ({markup, actions: cases}) => {
    it.each(cases)(
        'should disable %s and ignore direct execution',
        (_actionName, action, attrs) => {
            const doc = deps.markupParser.parse(markup);
            const geometry = getTableGeometry(doc.firstChild!)!;
            for (const head of [geometry.cellAt(0, 0)!, geometry.cellAt(0, 1)!]) {
                const selection = TableCellSelection.create(
                    doc,
                    geometry.cellAt(0, 0)!.offset,
                    head.offset,
                );
                expectInsertionDisabled(action, selection, attrs);
            }
        },
    );
});

describe('Insertion action selection compatibility', () => {
    it.each(cursorActions)(
        'should disable %s and ignore direct execution with selected text',
        (_name, action, attrs) => {
            const doc = deps.markupParser.parse('word');
            expectInsertionDisabled(action, TextSelection.create(doc, 1, 5), attrs);
        },
    );

    it('should preserve table insertion at a gap cursor', () => {
        const doc = deps.markupParser.parse('word');
        let state = EditorState.create({doc, selection: new GapCursorSelection(doc.resolve(0))});
        expect(createYfmTable.isEnable(state)).toBe(true);
        createYfmTable.run(state, (tr) => {
            state = state.apply(tr);
        });
        expect(state.doc.firstChild?.type.name).toBe('yfm_table');
        expect(state.doc.textContent).toBe('word');
        state.doc.check();
    });
});

function expectInsertionDisabled(
    action: ActionSpec,
    selection: Selection,
    attrs?: Record<string, unknown>,
) {
    const state = EditorState.create({doc: selection.$from.doc, selection});
    const view = new EditorView(null, {state});
    const dispatch = vi.spyOn(view, 'dispatch');
    try {
        expect(action.isEnable(state, undefined, view)).toBe(false);
        action.run(state, dispatch, view, attrs);
        expect(dispatch).not.toHaveBeenCalled();
    } finally {
        view.destroy();
    }
}
