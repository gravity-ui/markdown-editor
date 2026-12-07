import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';

import {useEditorHandle} from '../../../src/hooks/useEditorHandle';

export function TabFocusModeEditor({mode, markup}: {mode: MarkdownEditorMode; markup: string}) {
    const editor = useMarkdownEditor({
        initial: {mode, markup, tabFocusMode: 'focus', toolbarVisible: false},
        experimental: {tabFocusMode: true},
    });
    useEditorHandle(editor);

    return (
        <div style={{width: 850}}>
            <button>Before editor</button>
            <MarkdownEditorView
                editor={editor}
                qa="demo-md-editor"
                settingsVisible={false}
                stickyToolbar={false}
            />
            <button>After editor</button>
        </div>
    );
}
