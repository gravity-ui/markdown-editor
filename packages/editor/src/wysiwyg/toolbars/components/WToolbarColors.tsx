import {useEffect, useState} from 'react';

import isEqual from 'es-toolkit/compat/isEqual';

import type {ActionStorage} from '#core';
import {type ToolbarContextValue, useToolbarContext} from 'src/common/toolbar';
import {ToolbarColors, type ToolbarColorsProps} from 'src/common/toolbars/components/ToolbarColors';

export type WToolbarColorsProps = Pick<ToolbarColorsProps, 'className' | 'disablePortal'>;

export const WToolbarColors: React.FC<WToolbarColorsProps> = ({disablePortal, className}) => {
    const {editor, events} = useToolbarContext<ActionStorage>();
    const action = editor.actions.colorify;
    const {active, enabled, currentColor} = useColorsState(action, events);

    return (
        <ToolbarColors
            active={active}
            enable={enabled}
            currentColor={currentColor}
            exec={(color) => {
                action.run({color: color === currentColor ? '' : color});
            }}
            disablePortal={disablePortal}
            className={className}
            withDefault
        />
    );
};

type ColorsState = {
    active: boolean;
    enabled: boolean;
    currentColor: string | null | undefined;
};

function useColorsState(
    action: ActionStorage['actions']['colorify'],
    events: ToolbarContextValue<ActionStorage>['events'],
): ColorsState {
    const [state, setState] = useState<ColorsState>({
        active: false,
        enabled: true,
        currentColor: '',
    });

    useEffect(() => {
        const onUpdate = () => {
            const newState = {
                active: action.isActive(),
                enabled: action.isEnable(),
                currentColor: action.meta(),
            };

            setState((currentState) => (isEqual(currentState, newState) ? currentState : newState));
        };

        onUpdate();

        events.on('update', onUpdate);

        return () => {
            events.off('update', onUpdate);
        };
    }, [action, events]);

    return state;
}
