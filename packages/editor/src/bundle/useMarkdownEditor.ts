import {useMemo} from 'react';

import {DualModeEvents} from './DualModeEvents';
import {EditorImpl} from './Editor';
import type {MarkdownEditorInstance} from './editor-public-types';
import {useMarkupCore} from './markup/useMarkupCore';
import {createRuntimeWithEvents} from './shared/createEditorRuntime';
import {useEditorLifecycle} from './shared/useEditorLifecycle';
import type {MarkdownEditorOptions} from './types';
import {useWysiwygCore} from './wysiwyg/useWysiwygCore';

export type UseMarkdownEditorProps = MarkdownEditorOptions;

export function useMarkdownEditor(
    props: UseMarkdownEditorProps,
    deps: React.DependencyList = [],
): MarkdownEditorInstance {
    const {options, events, getInitialMarkup, markupState} = useMemo(
        () => createRuntimeWithEvents(DualModeEvents, props),
        deps,
    );
    const wysiwyg = useWysiwygCore(options, events.wysiwyg.core, getInitialMarkup);
    const markup = useMarkupCore(options, events.markup.core, getInitialMarkup);
    const editor = useMemo(
        () => new EditorImpl(options, {events, markupState, wysiwyg, markup}),
        [options, events, markupState, wysiwyg, markup],
    );

    useEditorLifecycle(editor);
    return editor;
}
