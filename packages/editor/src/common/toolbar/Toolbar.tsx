import {Fragment} from 'react';

import {useMobile} from '@gravity-ui/uikit';

import {cn} from '../utils/classname';

import {ToolbarButtonGroup} from './ToolbarGroup';
import {ToolbarProvider, type ToolbarProviderProps} from './context';
import type {ToolbarBaseProps, ToolbarData} from './types';

import './Toolbar.scss';

const b = cn('toolbar');

export type {ToolbarData};

type ToolbarContentProps<E> = ToolbarBaseProps<E> & {
    data: ToolbarData<E>;
};

export type ToolbarProps<E> = ToolbarContentProps<E> & ToolbarProviderProps<E>;

/** Memoize this component to reduce parent-driven renders. */
export function Toolbar<E>({events, focus, onAction, ...props}: ToolbarProps<E>) {
    const mobile = useMobile();
    return (
        <ToolbarProvider editor={props.editor} events={events} focus={focus} onAction={onAction}>
            <ToolbarContent {...props} display={mobile ? 'scroll' : undefined} />
        </ToolbarProvider>
    );
}

export function ToolbarContent<E>(props: ToolbarContentProps<E> & {display?: 'scroll' | 'shrink'}) {
    const {editor, data, className, qa, display} = props;
    return (
        <div className={b({display}, [className])} data-qa={qa}>
            {data.map((group, index) => (
                <Fragment key={index}>
                    {index > 0 && <div className={b('group-separator')} />}
                    <ToolbarButtonGroup data={group} editor={editor} className={b('group')} />
                </Fragment>
            ))}
        </div>
    );
}
