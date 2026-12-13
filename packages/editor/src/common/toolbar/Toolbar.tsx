import {Fragment} from 'react';

import {cn} from '../utils/classname';

import {ToolbarButtonGroup} from './ToolbarGroup';
import {ToolbarProvider, type ToolbarProviderProps} from './context';
import type {ToolbarBaseProps, ToolbarData, ToolbarDisplay} from './types';

import './Toolbar.scss';

const b = cn('toolbar');

export type {ToolbarData};

export type ToolbarOptions = {
    disableTooltip?: boolean;
    disablePreview?: boolean;
    disableHotkey?: boolean;
};

type ToolbarContentProps<E> = ToolbarBaseProps<E> &
    ToolbarOptions & {
        data: ToolbarData<E>;
        display?: ToolbarDisplay;
    };

export type ToolbarProps<E> = ToolbarContentProps<E> & ToolbarProviderProps<E>;

/** Memoize this component to reduce parent-driven renders. */
export function Toolbar<E>({events, focus, onAction, ...props}: ToolbarProps<E>) {
    return (
        <ToolbarProvider editor={props.editor} events={events} focus={focus} onAction={onAction}>
            <ToolbarContent {...props} />
        </ToolbarProvider>
    );
}

export function ToolbarContent<E>({
    editor,
    data,
    className,
    display,
    qa,
    disableHotkey,
    disablePreview,
    disableTooltip,
}: ToolbarContentProps<E>) {
    return (
        <div className={b({display}, [className])} data-qa={qa}>
            {data.map<React.ReactNode>((group, index) => {
                const isLastGroup = index === data.length - 1;

                return (
                    <Fragment key={index}>
                        <ToolbarButtonGroup
                            data={group}
                            editor={editor}
                            className={b('group')}
                            disableHotkey={disableHotkey}
                            disablePreview={disablePreview}
                            disableTooltip={disableTooltip}
                        />
                        {isLastGroup || <div className={b('group-separator')} />}
                    </Fragment>
                );
            })}
        </div>
    );
}
