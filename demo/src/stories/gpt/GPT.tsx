import {memo, useState} from 'react';

import {
    MarkdownEditorView,
    type ToolbarsPreset,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';
import {
    ActionName as Action,
    ToolbarName as Toolbar,
    full,
} from '@gravity-ui/markdown-editor/toolbars';
import {
    type GptWidgetOptions,
    gptExtension,
    gptItemMarkup,
    gptItemView,
    gptItemWysiwyg,
    mGptExtension,
} from '@gravity-ui/markdown-editor-gpt-extension';

import {PlaygroundLayout, type PlaygroundLayoutProps} from '../../components/PlaygroundLayout';
import {useEditorHandle} from '../../hooks/useEditorHandle';
import {useLogs} from '../../hooks/useLogs';

import {initialMdContent} from './content';
import {gptWidgetProps} from './gptWidgetOptions';

const toolbarsPreset: ToolbarsPreset = {
    items: {
        ...full.items,
        [Action.gpt]: {view: gptItemView, wysiwyg: gptItemWysiwyg, markup: gptItemMarkup},
    },
    orders: {
        ...full.orders,
        [Toolbar.wysiwygMain]: [[Action.gpt], ...full.orders[Toolbar.wysiwygMain]],
        [Toolbar.markupMain]: [[Action.gpt], ...full.orders[Toolbar.markupMain]],
        [Toolbar.wysiwygSelection]: [[Action.gpt], ...full.orders[Toolbar.wysiwygSelection]],
        [Toolbar.wysiwygSlash]: [[Action.gpt, ...full.orders[Toolbar.wysiwygSlash].flat()]],
    },
};

const compactPreset: ToolbarsPreset = {
    items: toolbarsPreset.items,
    orders: {
        [Toolbar.wysiwygMain]: [[Action.gpt]],
        [Toolbar.markupMain]: [[Action.gpt]],
    },
};

function EditorOnlyLayout({editor, view}: PlaygroundLayoutProps) {
    useEditorHandle(editor);
    return <>{view({})}</>;
}

type Props = {
    initialMarkup?: string;
    options?: GptWidgetOptions;
    compact?: boolean;
};

export const GPT = memo(({initialMarkup = initialMdContent, options, compact = false}: Props) => {
    const [showedAlertGpt, setShowedAlertGpt] = useState(true);

    const gptExtensionProps =
        options ??
        gptWidgetProps({
            showedGptAlert: Boolean(showedAlertGpt),
            onCloseGptAlert: () => {
                setShowedAlertGpt(false);
            },
        });

    const markupExtension = mGptExtension(gptExtensionProps);

    const editor = useMarkdownEditor({
        initial: {markup: initialMarkup},
        markupConfig: {extensions: markupExtension},
        wysiwygConfig: {
            extensions: (builder) => builder.use(gptExtension, gptExtensionProps),
        },
    });

    useLogs(editor.logger);

    const Layout = compact ? EditorOnlyLayout : PlaygroundLayout;
    return (
        <Layout
            editor={editor}
            view={({className}) => (
                <MarkdownEditorView
                    autofocus={!compact}
                    stickyToolbar={!compact}
                    settingsVisible={compact ? undefined : true}
                    editor={editor}
                    className={className}
                    toolbarsPreset={compact ? compactPreset : toolbarsPreset}
                />
            )}
        />
    );
});

GPT.displayName = 'GPT';
