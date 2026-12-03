import {type Logger2, globalLogger} from 'src/logger';
import {type Emitter, type Receiver, SafeEventEmitter} from 'src/utils/event-emitter';

import type {EventMap} from '../events';

/** @internal */
export interface EditorEventMap extends EventMap {
    rerender: null;
    'rerender-toolbar': null;
    'cm-scroll': {event: Event};
}

/** @internal */
export type ModeEvents = Emitter<EditorEventMap> & Receiver<EditorEventMap>;

/** @internal */
export class EditorEvents extends SafeEventEmitter<EditorEventMap> {
    constructor(logger: Logger2.ILogger) {
        super({
            onError: (error) => {
                logger.error(error);
                globalLogger.error(error);
            },
        });
    }
}
