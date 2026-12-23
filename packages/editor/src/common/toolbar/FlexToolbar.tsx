import {useMemo} from 'react';

import {Ellipsis} from '@gravity-ui/icons';
import {useMobile} from '@gravity-ui/uikit';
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

export function FlexToolbar<E>(props: FlexToolbarProps<E>) {
    const {editor, events, focus, onAction, data, className, hiddenActions, dotsTitle, qa} = props;
    const logger = useLogger(props.logger);
    useRenderTime((time) => {
        logger?.metrics({
            component: 'toolbar',
            event: 'render',
            duration: time,
        });
    });

    const mobile = useMobile();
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
        return hiddenActions.filter(({id}) => !toolbarActionIds.has(id));
    }, [data, hiddenActions]);

    const {data: items, dots} = useMemo(
        () =>
            mobile
                ? {data, dots: filteredHiddenActions}
                : shrinkToolbarData({
                      data,
                      availableWidth: width,
                      hiddenActions: filteredHiddenActions,
                  }),
        [data, filteredHiddenActions, mobile, width],
    );

    return (
        <ToolbarProvider editor={editor} events={events} focus={focus} onAction={onAction}>
            <div ref={ref} className={b(null, [className])}>
                <div className={b('container')}>
                    <ToolbarContent
                        qa={qa}
                        data={items}
                        editor={editor}
                        className={b('bar')}
                        display={mobile ? 'scroll' : 'shrink'}
                    />
                    {dots && dots.length > 0 && (
                        <ToolbarListButton
                            qa="g-md-toolbar-more-action"
                            qaMenu="g-md-toolbar-additional"
                            data={dots}
                            icon={{data: Ellipsis}}
                            title={dotsTitle}
                            editor={editor}
                            className={b('dots')}
                            alwaysActive
                        />
                    )}
                </div>
            </div>
        </ToolbarProvider>
    );
}
