import {memo} from 'react';

import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';

import {markup} from './markup';

export type YfmTableDnDDemoProps = {
    lineNumbersByDefault: boolean;
};

export const CodeBlockDemo = memo<YfmTableDnDDemoProps>(function YfmTableDnDDemo({
    lineNumbersByDefault,
}) {
    const editor = useMarkdownEditor(
        {
            initial: {
                mode: 'wysiwyg',
                markup,
            },
            wysiwygConfig: {
                extensionOptions: {
                    codeBlock: {
                        lineNumbersByDefault,
                    },
                },
            },
        },
        [lineNumbersByDefault],
    );

    return (
        <PlaygroundLayout
            editor={editor}
            view={({className}) => (
                <MarkdownEditorView
                    autofocus
                    stickyToolbar
                    settings
                    editor={editor}
                    className={className}
                />
            )}
        />
    );
});
