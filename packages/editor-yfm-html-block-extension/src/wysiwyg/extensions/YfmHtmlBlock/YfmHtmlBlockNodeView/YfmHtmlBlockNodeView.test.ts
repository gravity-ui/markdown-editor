// @vitest-environment jsdom
import {
    BaseSchemaSpecs,
    ExtensionsManager,
    ReactRenderStorage,
    ReactRendererExtension,
    YfmTableSpecs,
    entityIdAttr,
    findChildTableCells,
} from '@gravity-ui/markdown-editor';
import {duplicateRange} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/duplicate-range.js';
import {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {describe, expect, it} from 'vitest';

import {YfmHtmlBlock} from '../YfmHtmlBlock';

const {markupParser, plugins, nodeViews} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(YfmTableSpecs, {})
            .use(YfmHtmlBlock, {}),
}).build();

describe('YfmHtmlBlock node view', () => {
    it('should give copied HTML blocks their own entity IDs', () => {
        const doc = markupParser.parse('#|\n||\n::: html\n<p>A</p>\n:::\n||\n|#');
        const view = new EditorView(null, {state: EditorState.create({doc, plugins}), nodeViews});
        try {
            const cellIds = () =>
                findChildTableCells(view.state.doc).map(({node}) =>
                    node.content.content.map((block) => block.attrs[entityIdAttr]),
                );
            const [original] = cellIds();
            duplicateRange({tablePos: 0, type: 'row', rangeIdx: 0})(view.state, view.dispatch);
            const [source, copy] = cellIds();

            expect(source).toEqual(original);
            expect(copy).toEqual([expect.any(String)]);
            expect(new Set([...source, ...copy]).size).toBe(2);
        } finally {
            view.destroy();
        }
    });
});
