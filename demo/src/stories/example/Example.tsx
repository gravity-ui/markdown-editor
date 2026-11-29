import {useCallback} from 'react';

import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    type RenderPreview,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';
import {ToolbarName, commonmark} from '@gravity-ui/markdown-editor/toolbars';
import {Example, toolbarExampleItem} from '@gravity-ui/markdown-editor-example-extension';
import {examplePlugin} from '@gravity-ui/markdown-plugin-example';

import {PlaygroundLayout} from '../../components/PlaygroundLayout';
import {SplitModePreviewLazy} from '../../components/SplitModePreviewLazy';

import '@gravity-ui/markdown-editor-example-extension/styles.css';
import '@gravity-ui/markdown-plugin-example/styles.css';

const previewPlugins = [examplePlugin];

const toolbars = {
    items: {...commonmark.items, example: toolbarExampleItem},
    orders: {
        ...commonmark.orders,
        [ToolbarName.markupMain]: [...commonmark.orders[ToolbarName.markupMain], ['example']],
        [ToolbarName.wysiwygMain]: [...commonmark.orders[ToolbarName.wysiwygMain], ['example']],
        [ToolbarName.markupHidden]: [],
        [ToolbarName.wysiwygHidden]: [],
    },
};

export function ExampleDemo({
    initial,
    mode = 'wysiwyg',
    width,
}: {
    initial: string;
    mode?: MarkdownEditorMode;
    width?: number;
}) {
    const renderPreview = useCallback<RenderPreview>(
        ({getValue}) => (
            <SplitModePreviewLazy
                getValue={getValue}
                extraPlugins={previewPlugins}
                needToSanitizeHtml
            />
        ),
        [],
    );
    const editor = useMarkdownEditor({
        initial: {markup: initial, mode, toolbarVisible: true},
        wysiwygConfig: {extensions: (builder) => builder.use(Example, {insertKey: 'Mod-Alt-e'})},
        markupConfig: {renderPreview},
    });

    return (
        <PlaygroundLayout
            editor={editor}
            viewWidth={width}
            view={({className}) => (
                <MarkdownEditorView
                    qa="demo-md-editor"
                    className={className}
                    editor={editor}
                    toolbarsPreset={toolbars}
                    stickyToolbar={false}
                />
            )}
        />
    );
}
