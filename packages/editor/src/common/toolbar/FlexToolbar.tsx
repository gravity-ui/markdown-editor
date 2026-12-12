import {useMemo} from 'react';

import {Ellipsis} from '@gravity-ui/icons';
import {useMeasure} from 'react-use';

import type {Logger} from 'src/common/logger';
import {useLogger} from 'src/common/react-utils/logger-context';

import {useRenderTime} from '../react-utils/hooks';
import {cn} from '../utils/classname';

import {ToolbarContent, type ToolbarProps} from './Toolbar';
import {ToolbarListButton} from './ToolbarListButton';
import {ToolbarProvider} from './context';
import {shrinkToolbarData} from './flexible';
import {ToolbarDataType, type ToolbarItemData} from './types';

import './FlexToolbar.scss';

const b = cn('flex-toolbar');

export type FlexToolbarProps<E> = ToolbarProps<E> & {
    dotsTitle: string | (() => string);
    hiddenActions?: ToolbarItemData<E>[];
    /** Receives render metrics. Defaults to the nearest editor or renderer logger. */
    logger?: Logger.ILogger;
};

export function FlexToolbar<E>({events, focus, onAction, ...props}: FlexToolbarProps<E>) {
    const logger = useLogger(props.logger);
    useRenderTime((time) => {
        logger?.metrics({
            component: 'toolbar',
            event: 'render',
            duration: time,
        });
    });

    const {
        data,
        className,
        hiddenActions,
        disableTooltip,
        disablePreview,
        disableHotkey,
        display = 'shrink',
    } = props;

    const [ref, {width}] = useMeasure<HTMLDivElement>();
    const filteredHiddenActions = useMemo(() => {
        if (!hiddenActions?.length) return undefined;

        const toolbarActionIds = new Set(
            data.flatMap((group) =>
                group.flatMap((item) =>
                    item.type === ToolbarDataType.ListButton
                        ? item.data.map(({id}) => id)
                        : item.id,
                ),
            ),
        );
        const actions = hiddenActions.filter(({id}) => !toolbarActionIds.has(id));
        return actions.length ? actions : undefined;
    }, [data, hiddenActions]);

    const {data: items, dots} = useMemo(() => {
        if (display === 'scroll') {
            return {data, dots: filteredHiddenActions};
        }

        return shrinkToolbarData({
            data,
            availableWidth: width,
            hiddenActions: filteredHiddenActions,
        });
    }, [data, display, filteredHiddenActions, width]);

    return (
        <ToolbarProvider editor={props.editor} events={events} focus={focus} onAction={onAction}>
            <div ref={ref} className={b(null, [className])}>
                <div className={b('container')}>
                    <ToolbarContent {...props} data={items} className={b('bar')} />
                    {dots?.length && (
                        <ToolbarListButton
                            qa="g-md-toolbar-more-action"
                            qaMenu="g-md-toolbar-additional"
                            data={dots}
                            icon={{data: Ellipsis}}
                            title={props.dotsTitle}
                            editor={props.editor}
                            className={b('dots')}
                            alwaysActive={true}
                            disableTooltip={disableTooltip}
                            // FIXME: Overflow items swap the hotkey and preview flags.
                            disableHotkey={disablePreview}
                            disablePreview={disableHotkey}
                        />
                    )}
                </div>
            </div>
        </ToolbarProvider>
    );
}
