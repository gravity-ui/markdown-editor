import {createContext, useContext} from 'react';

import type {Logger} from 'src/common/logger';

const LoggerContext = createContext<Logger.ILogger | undefined>(undefined);

/** @internal */
export const LoggerProvider = LoggerContext.Provider;

/** @internal */
export function useLogger(logger?: Logger.ILogger) {
    const context = useContext(LoggerContext);
    return logger ?? context;
}
