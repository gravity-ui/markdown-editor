import type {EventMap} from 'src/bundle/events';
import type {Emitter, Receiver} from 'src/common/utils/event-emitter';

/** @internal */
export interface EditorEventMap extends EventMap {
    rerender: null;
    'rerender-toolbar': null;
    'cm-scroll': {event: Event};
}

/** @internal */
export type ModeEvents = Emitter<EditorEventMap> & Receiver<EditorEventMap>;
