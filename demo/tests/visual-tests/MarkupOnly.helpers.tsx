import {MarkdownMarkupEditorView, useMarkdownMarkupEditor} from '@gravity-ui/markdown-editor';

import {TabFocusModeLayout} from './utils/TabFocusModeLayout';

export {MarkupOnly} from '../../src/stories/examples/markup-only/MarkupOnly';

export function MarkupOnlyTabFocus({markup}: {markup: string}) {
    const editor = useMarkdownMarkupEditor({
        initial: {markup, toolbarVisible: false},
        experimental: {tabFocusMode: true},
    });

    return (
        <TabFocusModeLayout editor={editor}>
            <MarkdownMarkupEditorView
                editor={editor}
                qa="demo-md-editor"
                settingsVisible={false}
                stickyToolbar={false}
            />
        </TabFocusModeLayout>
    );
}
