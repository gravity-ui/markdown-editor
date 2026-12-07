import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';

import {TabFocusModeLayout} from '../utils/TabFocusModeLayout';

export function TabFocusModeEditor({mode, markup}: {mode: MarkdownEditorMode; markup: string}) {
    const editor = useMarkdownEditor({
        initial: {mode, markup, tabFocusMode: 'focus', toolbarVisible: false},
        experimental: {tabFocusMode: true},
    });

    return (
        <TabFocusModeLayout editor={editor}>
            <MarkdownEditorView
                editor={editor}
                qa="demo-md-editor"
                settingsVisible={false}
                stickyToolbar={false}
            />
        </TabFocusModeLayout>
    );
}
