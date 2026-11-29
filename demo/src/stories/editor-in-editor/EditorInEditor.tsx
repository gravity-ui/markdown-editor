import {SquareArticle} from '@gravity-ui/icons';
import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    ToolbarDataType,
    type ToolbarsPreset,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';
import {ToolbarName, commonmark} from '@gravity-ui/markdown-editor/toolbars';

import {PlaygroundLayout} from '../../components/PlaygroundLayout';

import {insertEditorBlock} from './EditorInEditorExtension/markup/commands/insertEditorBlock';
import {EditorInEditor as extension} from './EditorInEditorExtension/wysiwyg/EditorInEditor';

const toolbars = {
    items: {
        ...commonmark.items,
        nestedEditor: {
            view: {
                type: ToolbarDataType.SingleButton,
                title: 'Insert nested editor',
                icon: {data: SquareArticle},
            },
            markup: {
                exec: (editor) => insertEditorBlock(editor.cm),
                isEnable: () => true,
                isActive: () => false,
            },
        },
    },
    orders: {
        ...commonmark.orders,
        [ToolbarName.markupMain]: [...commonmark.orders[ToolbarName.markupMain], ['nestedEditor']],
        [ToolbarName.markupHidden]: [],
        [ToolbarName.wysiwygHidden]: [],
    },
} satisfies ToolbarsPreset;

export function EditorInEditor({
    initial,
    mode = 'wysiwyg',
}: {
    initial: string;
    mode?: MarkdownEditorMode;
}) {
    const editor = useMarkdownEditor(
        {
            md: {
                html: false,
                linkify: true,
                breaks: true,
            },
            initial: {
                mode,
                markup: initial,
                toolbarVisible: true,
            },
            wysiwygConfig: {
                extensions: (builder) => builder.use(extension),
            },
        },
        [initial, mode],
    );

    return (
        <PlaygroundLayout
            editor={editor}
            title="Editor In Editor Playground"
            view={({className}) => (
                <MarkdownEditorView
                    toolbarsPreset={toolbars}
                    stickyToolbar
                    settingsVisible
                    editor={editor}
                    className={className}
                />
            )}
        />
    );
}
