import {type PropsWithChildren, createContext, createElement, useContext, useMemo} from 'react';

import noop from 'es-toolkit/compat/noop';

import type {Receiver} from 'src/common/utils/event-emitter';

export type ToolbarEvents = {
    update: null;
};

export type ToolbarActionAttrs = Record<string, unknown>;

export type ToolbarProviderProps<E> = {
    editor: E;
    events: Receiver<ToolbarEvents>;
    focus(): void;
    onAction?(id: string, attrs?: ToolbarActionAttrs): void;
};

export type ToolbarContextValue<E> = Required<ToolbarProviderProps<E>>;

const ToolbarContext = createContext<ToolbarContextValue<unknown> | undefined>(undefined);

export function ToolbarProvider({
    editor,
    events,
    focus,
    onAction = noop,
    children,
}: PropsWithChildren<ToolbarProviderProps<unknown>>) {
    const value = useMemo(
        () => ({editor, events, focus, onAction}),
        [editor, events, focus, onAction],
    );
    return createElement(ToolbarContext.Provider, {value}, children);
}

/** Returns the context of the nearest Toolbar or FlexToolbar. */
export function useToolbarContext<E = unknown>(): ToolbarContextValue<E> {
    const value = useContext(ToolbarContext);
    if (!value) {
        throw new Error('useToolbarContext must be used within Toolbar or FlexToolbar');
    }
    return value as ToolbarContextValue<E>;
}
