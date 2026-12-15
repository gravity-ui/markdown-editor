import type {EditorState} from 'prosemirror-state';

import type {Logger} from 'src/common/logger';

import {Facet} from '../../utils/facet';

/** @internal */
export const LoggerFacet = Facet.define<Logger.ILogger, Logger.ILogger>({
    combine: (value) => value[0],
    static: true,
});

export const getLoggerFromState = (state: EditorState): Logger.ILogger =>
    LoggerFacet.getState(state)!;
