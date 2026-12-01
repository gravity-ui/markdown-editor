import {useEffect} from 'react';

import {
    MarkdownMarkupEditorView,
    type MarkdownMarkupEditorViewProps,
    type RenderPreviewParams,
    useMarkdownMarkupEditor,
} from '@gravity-ui/markdown-editor';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';
import {SplitModePreviewLazy} from '../../../components/SplitModePreviewLazy';

type MarkupOnlyProps = Pick<
    MarkdownMarkupEditorViewProps,
    'enableSubmitInPreview' | 'hidePreviewAfterSubmit'
> & {
    mobile?: boolean;
    initialMarkup?: string;
    splitModeEnabled?: boolean;
    viewWidth?: React.CSSProperties['width'];
    onSubmit?: (markup: string) => void;
};

export function MarkupOnly({
    mobile = false,
    initialMarkup = '## Markup editor\n\nEdit this text, then open the preview.',
    splitModeEnabled = false,
    viewWidth,
    onSubmit,
    enableSubmitInPreview,
    hidePreviewAfterSubmit,
}: MarkupOnlyProps) {
    const editor = useMarkdownMarkupEditor(
        {
            initial: {markup: initialMarkup, splitModeEnabled},
            markupConfig: {renderPreview, splitMode: 'horizontal', parseHtmlOnPaste: true},
            mobile,
        },
        [mobile, initialMarkup, splitModeEnabled],
    );

    useEffect(() => {
        if (!onSubmit) return undefined;
        const submit = () => onSubmit(editor.getValue());
        editor.on('submit', submit);
        return () => editor.off('submit', submit);
    }, [editor, onSubmit]);

    return (
        <PlaygroundLayout
            editor={editor}
            viewWidth={viewWidth}
            view={({className}) => (
                <MarkdownMarkupEditorView
                    editor={editor}
                    qa="demo-md-editor"
                    className={className}
                    autofocus
                    stickyToolbar
                    enableSubmitInPreview={enableSubmitInPreview}
                    hidePreviewAfterSubmit={hidePreviewAfterSubmit}
                />
            )}
        />
    );
}

function renderPreview({getValue, md, directiveSyntax}: RenderPreviewParams) {
    return (
        <SplitModePreviewLazy
            getValue={getValue}
            allowHTML={md.html}
            breaks={md.breaks}
            linkify={md.linkify}
            linkifyTlds={md.linkifyTlds}
            pluginsOptions={{directiveSyntax}}
            needToSanitizeHtml
        />
    );
}
