import {Logger2, globalLogger} from 'src/logger';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {DirectiveSyntaxContext} from 'src/utils/directive';
import {SafeEventEmitter} from 'src/utils/event-emitter';

import type {MarkdownEditorOptions} from '../types';

import type {EditorEventMap} from './events';

/** @internal */
export function captureStandaloneOptions<
    T extends Pick<MarkdownEditorOptions, 'preset' | 'logger' | 'initial' | 'experimental'>,
>(options: T) {
    const logger = options.logger ?? new Logger2();
    const markup = options.initial?.markup ?? '';
    return {
        options: {
            ...options,
            logger,
            preset: options.preset ?? 'full',
            renderStorage: new ReactRenderStorage(),
            directiveSyntax: new DirectiveSyntaxContext(options.experimental?.directiveSyntax),
        },
        getInitialMarkup: () => markup,
        events: new SafeEventEmitter<EditorEventMap>({
            onError: (error) => {
                logger.error(error);
                globalLogger.error(error);
            },
        }),
    };
}
