import {Logger2, globalLogger} from 'src/logger';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {DirectiveSyntaxContext} from 'src/utils/directive';
import {SafeEventEmitter} from 'src/utils/event-emitter';
import {TabFocusModeState} from 'src/utils/tab-focus-mode';

import type {MarkdownEditorOptions} from '../types';

import type {EditorEventMap} from './events';
import type {EditorMarkupState, ModeCoreOptions} from './types';

/** @internal */
export function createEditorRuntime(props: MarkdownEditorOptions) {
    const logger = props.logger ?? new Logger2();
    const runtimeEvents = new SafeEventEmitter<EditorEventMap>({
        onError: (error) => {
            logger.error(error);
            globalLogger.error(error);
        },
    });
    const tabFocus =
        props.experimental?.tabFocusMode === true
            ? new TabFocusModeState(props.initial?.tabFocusMode, () => {
                  runtimeEvents.emit('change-tab-focus-mode', null);
                  runtimeEvents.emit('rerender', null);
              })
            : undefined;
    const options = {
        ...props,
        logger,
        preset: props.preset ?? 'full',
        renderStorage: new ReactRenderStorage(),
        directiveSyntax: new DirectiveSyntaxContext(props.experimental?.directiveSyntax),
        tabFocusMode: tabFocus,
    } satisfies ModeCoreOptions;
    const markupState: EditorMarkupState = {markup: props.initial?.markup ?? ''};
    return {
        options,
        markupState,
        getInitialMarkup: () => markupState.markup,
        events: runtimeEvents,
    };
}
