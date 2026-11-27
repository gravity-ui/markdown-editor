import {type DependencyList, useMemo} from 'react';

import type {EditorEventMap} from 'src/bundle/shared/events';
import {useEditorLifecycle} from 'src/bundle/shared/useEditorLifecycle';
import {WysiwygEditorBinding} from 'src/bundle/wysiwyg/binding';
import type {
    MarkdownWysiwygEditorInstance,
    MarkdownWysiwygEditorOptions,
} from 'src/bundle/wysiwyg/public/types';
import type {WysiwygCoreOptions} from 'src/bundle/wysiwyg/types';
import {useWysiwygCore} from 'src/bundle/wysiwyg/useWysiwygCore';
import {Logger2, globalLogger} from 'src/logger';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {DirectiveSyntaxContext} from 'src/utils/directive';
import {SafeEventEmitter} from 'src/utils/event-emitter';

export function useMarkdownWysiwygEditor(
    options: MarkdownWysiwygEditorOptions,
    deps: DependencyList = [],
): MarkdownWysiwygEditorInstance {
    // The caller controls when options are captured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const captured = useMemo(() => captureOptions(options), deps);
    const core = useWysiwygCore(captured.options, captured.events, captured.getInitialMarkup);
    const owner = useMemo(
        () =>
            new WysiwygEditorBinding(
                captured.options,
                captured.events,
                core,
                captured.toolbarVisible,
            ),
        [captured, core],
    );

    useEditorLifecycle(owner);
    return owner.api;
}

function captureOptions(options: MarkdownWysiwygEditorOptions) {
    const logger = options.logger ?? new Logger2();
    const markup = options.initial?.markup ?? '';
    const coreOptions: WysiwygCoreOptions = {
        ...options,
        logger,
        preset: options.preset ?? 'full',
        renderStorage: new ReactRenderStorage(),
        directiveSyntax: new DirectiveSyntaxContext(options.experimental?.directiveSyntax),
    };
    return {
        options: coreOptions,
        toolbarVisible: options.initial?.toolbarVisible ?? true,
        getInitialMarkup: () => markup,
        events: new SafeEventEmitter<EditorEventMap>({
            onError: (error) => {
                logger.error(error);
                globalLogger.error(error);
            },
        }),
    };
}
