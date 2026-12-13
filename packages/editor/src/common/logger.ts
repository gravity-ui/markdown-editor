import {type Listener, type Receiver, SafeEventEmitter} from './utils/event-emitter';

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace Logger {
    export type LogData = {
        msg: string;
        [key: string]: unknown;
    };
    export type WarnData = LogData;
    export type ErrorData = {
        error: any;
        [key: string]: unknown;
    };
    export type EventData = {
        event: string;
        [key: string]: unknown;
    };
    export type ActionData = {
        action: string;
        source: string;
        [key: string]: any;
    };
    export type MetricsData = {
        component: string;
        event: string;
        duration?: number;
        meta?: Record<string, any>;
        [key: string]: any;
    };

    export type ReceiverDataMap = {
        log: LogData;
        warn: WarnData;
        error: ErrorData;
        event: EventData;
        action: ActionData;
        metrics: MetricsData;
    };

    export interface LogReceiver extends Receiver<ReceiverDataMap> {}

    export interface LogEmitter {
        /** Log a regular message */
        log(msg: string, ...data: object[]): void;
        /** Log a warning message */
        warn(msg: string, ...data: object[]): void;
        /** Log an error. Strings are converted to Error objects. */
        error(err: unknown, ...data: object[]): void;
        /** Log an event triggered in editor. For example, changing mode, pasting, or otherwise */
        event(data: EventData): void;
        /** Log the action called in editor and its source (from toolbar, or hotkeys, etc.) */
        action(data: ActionData): void;
        /** Log metric data, such as parsing or execution time */
        metrics(data: MetricsData): void;
    }

    export interface ILogger extends LogEmitter, LogReceiver {
        /** Create nested logger with bound parameters */
        nested(params: object): ILogger;
    }
}

export class Logger implements Logger.ILogger {
    readonly #emitter = new SafeEventEmitter<Logger.ReceiverDataMap>();

    log(msg: string, ...data: object[]): void {
        const obj: object = Object.assign({}, ...data);
        const logData = Object.assign(obj, {msg});
        this.#emitter.emit('log', logData);
    }

    warn(msg: string, ...data: object[]): void {
        const obj: object = Object.assign({}, ...data);
        const warnData = Object.assign(obj, {msg});
        this.#emitter.emit('warn', warnData);
    }

    error(err: unknown, ...data: object[]): void {
        const error = typeof err === 'string' ? Error(err) : err;
        const obj: object = Object.assign({}, ...data);
        const errorData = Object.assign(obj, {error});
        this.#emitter.emit('error', errorData);
    }

    action(data: Logger.ActionData): void {
        this.#emitter.emit('action', data);
    }

    metrics(data: Logger.MetricsData): void {
        this.#emitter.emit('metrics', data);
    }

    event(data: Logger.EventData): void {
        this.#emitter.emit('event', data);
    }

    nested(params: object): Logger.ILogger {
        const self = this;
        const paramsKey = Symbol();

        const logger: Logger.ILogger & {[paramsKey]: object} = {
            [paramsKey]: params,
            log(msg, ...data) {
                if (self.#emitter.countOf('log')) self.log(msg, this[paramsKey], ...data);
            },
            warn(msg, ...data) {
                if (self.#emitter.countOf('warn')) self.warn(msg, this[paramsKey], ...data);
            },
            error(err, ...data) {
                if (self.#emitter.countOf('error')) self.error(err, this[paramsKey], ...data);
            },
            action(data) {
                if (self.#emitter.countOf('action')) self.action({...this[paramsKey], ...data});
            },
            metrics(data) {
                if (self.#emitter.countOf('metrics')) self.metrics({...this[paramsKey], ...data});
            },
            event(data) {
                if (self.#emitter.countOf('event')) self.event({...this[paramsKey], ...data});
            },
            nested(nestedParams) {
                return {
                    ...this,
                    [paramsKey]: {
                        ...this[paramsKey],
                        ...nestedParams,
                    },
                };
            },
            on: self.on.bind(self),
            off: self.off.bind(self),
        };

        return logger;
    }

    on<K extends keyof Logger.ReceiverDataMap>(
        type: K,
        listener: Listener<Logger.ReceiverDataMap[K]>,
    ): void {
        this.#emitter.on(type, listener);
    }

    off<K extends keyof Logger.ReceiverDataMap>(
        type: K,
        listener: Listener<Logger.ReceiverDataMap[K]>,
    ): void {
        this.#emitter.off(type, listener);
    }
}
