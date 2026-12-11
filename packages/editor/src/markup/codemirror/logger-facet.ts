import {Facet} from '@codemirror/state';

import type {Logger} from '../../logger';

export const LoggerFacet = Facet.define<Logger.ILogger, Logger.ILogger>({
    combine: (value) => value[0],
    static: true,
});
