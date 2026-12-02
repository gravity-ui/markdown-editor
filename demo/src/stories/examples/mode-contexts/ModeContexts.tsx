import {
    MarkdownEditorView,
    MarkdownMarkupEditorView,
    ToolbarDataType,
    type ToolbarsPreset,
    useMarkdownEditor,
    useMarkdownMarkupEditor,
    useMarkdownMarkupEditorContext,
} from '@gravity-ui/markdown-editor';
import {ToolbarName} from '@gravity-ui/markdown-editor/toolbars';
import {ClipboardButton} from '@gravity-ui/uikit';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';

const initial = {markup: 'Meeting notes'};
const copyMarkup = {component: CopyMarkupSource, width: 28};
const toolbarsPreset: ToolbarsPreset = {
    items: {
        copyMarkup: {
            view: {type: ToolbarDataType.ReactComponent},
            markup: copyMarkup,
            wysiwyg: copyMarkup,
        },
    },
    orders: {
        [ToolbarName.markupMain]: [['copyMarkup']],
        [ToolbarName.wysiwygMain]: [['copyMarkup']],
    },
};
const viewProps = {qa: 'demo-md-editor', stickyToolbar: true, toolbarsPreset};

export function MarkupOnlyExample() {
    const editor = useMarkdownMarkupEditor({initial});

    return (
        <PlaygroundLayout
            editor={editor}
            view={({className}) => (
                <MarkdownMarkupEditorView {...viewProps} editor={editor} className={className} />
            )}
        />
    );
}

export function DualModeExample() {
    const editor = useMarkdownEditor({initial});

    return (
        <PlaygroundLayout
            editor={editor}
            view={({className}) => (
                <MarkdownEditorView {...viewProps} editor={editor} className={className} />
            )}
        />
    );
}

function CopyMarkupSource() {
    const editor = useMarkdownMarkupEditorContext();
    return (
        editor && <ClipboardButton text={editor.getValue} tooltipInitialText="Copy markup source" />
    );
}
