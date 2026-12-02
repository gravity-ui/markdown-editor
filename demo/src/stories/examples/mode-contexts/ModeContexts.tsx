import {useState} from 'react';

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
import {Button, ClipboardIcon, type CopyToClipboardStatus} from '@gravity-ui/uikit';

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
    const [status, setStatus] = useState<CopyToClipboardStatus>('pending');
    if (!editor) return null;

    return (
        <Button
            view="flat"
            aria-label="Copy markup source"
            title={status === 'error' ? 'Could not copy markup source' : 'Copy markup source'}
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(editor.getValue());
                    setStatus('success');
                } catch {
                    setStatus('error');
                }
            }}
        >
            <Button.Icon>
                <ClipboardIcon status={status} />
            </Button.Icon>
        </Button>
    );
}
