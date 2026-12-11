import {ErrorBoundary} from 'react-error-boundary';

import type {Logger} from 'src/common/logger';

import {useLogger} from './logger-context';

type ErrorLoggerBoundaryProps = {
    children?: React.ReactNode;
    /** Receives caught errors. Defaults to the nearest editor or renderer logger. */
    logger?: Logger.ILogger;
};

export const ErrorLoggerBoundary: React.FC<ErrorLoggerBoundaryProps> = (props) => {
    const logger = useLogger(props.logger);
    return (
        <ErrorBoundary onError={(error) => logger?.error(error)} fallbackRender={() => null}>
            {props.children}
        </ErrorBoundary>
    );
};
