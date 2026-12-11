import {memo, useEffect} from 'react';

import {useUpdate} from 'react-use';

import type {Logger} from 'src/common/logger';
import {LoggerProvider, useLogger} from 'src/common/react-utils/logger-context';

import type {RenderStorage, RenderStorageItem} from './types';

export type RendererProps = {
    storage: RenderStorage<React.ReactNode>;
    /** Provides the logger for rendered items. Defaults to the nearest editor or renderer logger. */
    logger?: Logger.ILogger;
};

export const Renderer = memo<RendererProps>(({storage, logger}) => {
    const itemLogger = useLogger(logger);
    const update = useUpdate();
    useEffect(() => {
        storage.on('update', update);
        // Include items created after render but before the subscription was installed.
        update();
        return () => {
            storage.off('update', update);
        };
    }, [storage, update]);

    return (
        <LoggerProvider value={itemLogger}>
            {storage.getItems().map((item) => (
                <ItemRenderer key={item.id} item={item} />
            ))}
        </LoggerProvider>
    );
});
Renderer.displayName = 'ReactRenderer';

type ItemRendererProps = {
    item: RenderStorageItem<React.ReactNode>;
};

const ItemRenderer = memo<ItemRendererProps>(({item}) => {
    const update = useUpdate();
    useEffect(() => {
        item.on('rerender', update);
        return () => {
            item.off('rerender', update);
        };
    }, [item, update]);
    return <>{item.render()}</>;
});
ItemRenderer.displayName = 'ReactItemRenderer';
