import {useCallback, useEffect, useState} from 'react';

import isEqual from 'es-toolkit/compat/isEqual';

import {useToolbarContext} from './context';
import type {ToolbarItemData} from './types';

export type UseActionStateReturn = {
    active: boolean;
    enabled: boolean;
};

export type ToolbarAction<E> = Pick<ToolbarItemData<E>, 'isActive' | 'isEnable'>;

export function useActionState<E>(
    editor: E,
    {isActive, isEnable}: ToolbarAction<E>,
): UseActionStateReturn {
    const subscribe = useToolbarSubscribe();

    const [state, setState] = useState<UseActionStateReturn>({
        active: false,
        enabled: true,
    });
    useEffect(() => {
        const onUpdate = () => {
            const active = isActive(editor);
            const enabled = isEnable(editor);
            setState((previous) =>
                previous.active === active && previous.enabled === enabled
                    ? previous
                    : {active, enabled},
            );
        };

        onUpdate();
        return subscribe(onUpdate);
    }, [editor, isActive, isEnable, subscribe]);

    return state;
}

export function useActionsState<E>(editor: E, actions: ToolbarAction<E>[]): UseActionStateReturn[] {
    const subscribe = useToolbarSubscribe();

    const [state, setState] = useState<UseActionStateReturn[]>(() =>
        actions.map(() => ({
            active: false,
            enabled: true,
        })),
    );
    useEffect(() => {
        const onUpdate = () => {
            const newState = actions.map(({isActive, isEnable}) => ({
                active: isActive(editor),
                enabled: isEnable(editor),
            }));
            setState((previous) => (isEqual(previous, newState) ? previous : newState));
        };

        onUpdate();
        return subscribe(onUpdate);
    }, [actions, editor, subscribe]);

    return state.length === actions.length
        ? state
        : actions.map(() => ({active: false, enabled: true}));
}

export function useToolbarSubscribe() {
    const {events} = useToolbarContext();
    return useCallback(
        (update: () => void) => {
            events.on('update', update);
            return () => events.off('update', update);
        },
        [events],
    );
}
