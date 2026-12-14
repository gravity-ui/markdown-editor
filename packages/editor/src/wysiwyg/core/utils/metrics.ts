import type {Transaction} from 'prosemirror-state';

import type {Logger} from 'src/common/logger';

const METRICS_KEY = 'metrics';

export const trackTransactionMetrics = (
    tr: Transaction,
    type: string,
    meta?: Record<string, any>,
) => {
    tr.setMeta(METRICS_KEY, {type, meta});

    return tr;
};

export const logTransactionMetrics = (tr: Transaction, logger: Logger.ILogger) => {
    const metrics = tr.getMeta(METRICS_KEY);
    if (metrics) {
        logger.metrics({
            component: 'transaction',
            event: metrics.type,
            duration: Date.now() - tr.time,
            meta: metrics.meta,
        });
    }
};
