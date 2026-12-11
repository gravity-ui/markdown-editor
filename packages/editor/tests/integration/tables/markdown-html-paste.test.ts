import type {Slice} from 'prosemirror-model';
import {EditorState, Plugin} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {YfmTable, YfmTableNode} from 'src/wysiwyg/extensions/yfm/YfmTable';

import {ClipboardEventMock} from '../../event-mock';

describe('Markdown and YFM table HTML paste', () => {
    it('should let the YFM table extension parse standard HTML tables', () => {
        let received: Slice | undefined;
        const {schema, plugins} = new ExtensionsManager({
            extensions: (builder) => {
                builder.context.set('tableCellSelection', true);
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(Table)
                    .use(YfmTable, {controls: false})
                    .addPlugin(
                        () =>
                            new Plugin({
                                props: {
                                    handlePaste(_view, _event, slice) {
                                        received = slice;
                                        return true;
                                    },
                                },
                            }),
                    );
            },
        }).build();
        const view = new EditorView(null, {state: EditorState.create({schema, plugins})});
        try {
            view.pasteHTML(
                '<table><tr><td>A</td><td>B</td></tr></table>',
                new ClipboardEventMock('paste'),
            );

            expect(received?.content.firstChild?.type.name).toBe(YfmTableNode.Table);
        } finally {
            view.destroy();
        }
    });
});
