import {MarkdownWysiwygEditorView, useMarkdownWysiwygEditor} from '@gravity-ui/markdown-editor';

import {TabFocusModeLayout} from './utils/TabFocusModeLayout';

export {WysiwygOnly} from '../../src/stories/examples/wysiwyg-only/WysiwygOnly';

export function WysiwygOnlyTabFocus({markup}: {markup: string}) {
    const editor = useMarkdownWysiwygEditor({
        initial: {markup, toolbarVisible: false},
        experimental: {tabFocusMode: true},
    });

    return (
        <TabFocusModeLayout editor={editor}>
            <MarkdownWysiwygEditorView
                editor={editor}
                qa="demo-md-editor"
                settingsVisible={false}
                stickyToolbar={false}
            />
        </TabFocusModeLayout>
    );
}
