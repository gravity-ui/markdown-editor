import {Logger2} from 'src/logger';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {DirectiveSyntaxContext} from 'src/utils/directive';
import {TabFocusModeState} from 'src/utils/tab-focus-mode';

import type {MarkdownEditorOptions} from '../types';

import {EditorEvents} from './events';
import type {EditorMarkupState, ModeCoreOptions} from './types';

/** @internal */
export function createEditorRuntime(props: MarkdownEditorOptions) {
    return createRuntimeWithEvents(EditorEvents, props);
}

/** @internal */
export function createRuntimeWithEvents<T extends EditorEvents>(
    Events: new (logger: Logger2.ILogger) => T,
    props: MarkdownEditorOptions,
) {
    const logger = props.logger ?? new Logger2();
    const runtimeEvents = new Events(logger);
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
