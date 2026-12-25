import {useEffect, useMemo, useRef, useState} from 'react';

import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    type MarkupString,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';
import {SplitModePreviewLazy} from '../../../components/SplitModePreviewLazy';

import {ExtensionForm} from './ExtensionForm';
import {type DynamicExtension, checkExtension, loadExtension} from './loadExtension';
import {markup} from './markup';

type Session = {
    markup: MarkupString;
    mode: MarkdownEditorMode;
    extension?: DynamicExtension;
};

// The default pattern without `:::`: a directive stays intact while its extension is not connected.
const escapeConfig = {startOfLineEscape: /^(?:[#\-*+>]|:(?!::))/};

type DynamicExtensionsExampleProps = {
    initial?: MarkupString;
    mode?: MarkdownEditorMode;
};

export function DynamicExtensionsExample({
    initial = markup,
    mode = 'wysiwyg',
}: DynamicExtensionsExampleProps) {
    const [session, setSession] = useState<Session>({markup: initial, mode});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<Error>();
    const changedRef = useRef(false);
    const {extension} = session;

    const previewPlugins = useMemo(
        () => extension && [{id: 'dynamic-extension', plugin: extension.plugin}],
        [extension],
    );

    const editor = useMarkdownEditor(
        {
            initial: {markup: session.markup, mode: session.mode},
            markupConfig: {
                splitMode: 'horizontal',
                renderPreview: ({getValue}) => (
                    <SplitModePreviewLazy getValue={getValue} extraPlugins={previewPlugins} />
                ),
            },
            wysiwygConfig: {escapeConfig, extensions: extension?.wysiwyg},
        },
        [session],
    );

    useEffect(() => {
        changedRef.current = false;
        const handleChange = () => {
            changedRef.current = true;
        };
        editor.on('change', handleChange);
        return () => {
            editor.off('change', handleChange);
        };
    }, [editor]);

    // WYSIWYG reformats Markdown, so an unchanged document keeps its source.
    const getMarkup = () => (changedRef.current ? editor.getValue() : session.markup);

    const reopen = (nextExtension?: DynamicExtension) => {
        setError(undefined);
        setSession({markup: getMarkup(), mode: editor.currentMode, extension: nextExtension});
    };

    const handleConnect = async (form: FormData) => {
        setLoading(true);
        try {
            const nextExtension = await loadExtension(form);
            checkExtension(nextExtension, getMarkup());
            reopen(nextExtension);
        } catch (cause) {
            setError(cause as Error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <PlaygroundLayout
            title="Dynamic extensions example"
            editor={editor}
            actions={() => (
                <ExtensionForm
                    connected={Boolean(extension)}
                    loading={loading}
                    error={error}
                    onConnect={handleConnect}
                    onDisconnect={() => reopen()}
                />
            )}
            view={({className}) => (
                <MarkdownEditorView stickyToolbar settings editor={editor} className={className} />
            )}
        />
    );
}
