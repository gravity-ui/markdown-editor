import type {EditorEventMap} from 'src/common/editor/events';
import type {EditorMarkupState} from 'src/common/editor/types';
import {Logger} from 'src/common/logger';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {DirectiveSyntaxContext} from 'src/common/utils/directive';
import {SafeEventEmitter} from 'src/common/utils/event-emitter';
import {TabFocusModeState} from 'src/common/utils/tab-focus-mode';

import type {EditorOptions} from './Editor';
import type {MarkdownEditorOptions} from './types';

/** @internal */
export function createEditorRuntime(props: MarkdownEditorOptions) {
    const logger = props.logger ?? new Logger();
    const runtimeEvents = new SafeEventEmitter<EditorEventMap>({
        onError: (error) => logger.error(error),
    });
    const tabFocus =
        props.experimental?.tabFocusMode === true
            ? new TabFocusModeState(props.initial?.tabFocusMode, () => {
                  runtimeEvents.emit('change-tab-focus-mode', null);
                  runtimeEvents.emit('rerender', null);
              })
            : undefined;
    const options: EditorOptions = {
        ...props,
        logger,
        preset: props.preset ?? 'full',
        renderStorage: new ReactRenderStorage(),
        directiveSyntax: new DirectiveSyntaxContext(props.experimental?.directiveSyntax),
        tabFocusMode: tabFocus,
    };
    const markupState: EditorMarkupState = {markup: props.initial?.markup ?? ''};
    return {
        options,
        markupState,
        getInitialMarkup: () => markupState.markup,
        events: runtimeEvents,
    };
}
