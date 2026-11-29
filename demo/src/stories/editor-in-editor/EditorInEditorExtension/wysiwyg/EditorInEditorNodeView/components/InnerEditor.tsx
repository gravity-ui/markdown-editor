import {useEffect} from 'react';

import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

export function InnerEditor({
    initial,
    onChange,
}: {
    initial: string;
    onChange: (value: string) => void;
}) {
    const editor = useMarkdownEditor({
        md: {linkify: true, breaks: true, html: false},
        initial: {markup: initial, mode: 'wysiwyg', toolbarVisible: true},
    });
    useEffect(() => {
        const change = () => onChange(editor.getValue());
        editor.on('change', change);
        return () => {
            editor.off('change', change);
        };
    }, [editor, onChange]);
    return <MarkdownEditorView editor={editor} settingsVisible={false} stickyToolbar={false} />;
}
