import {useCallback, useSyncExternalStore} from 'react';

import {useToolbarContext} from 'src/common/toolbar';
import {i18n} from 'src/i18n/menubar';
import type {WToolbarBaseProps} from 'src/wysiwyg/toolbars/types';

import {wHeadingListConfig} from '../w-heading-config';

import {ToolbarSelect, type ToolbarSelectProps} from './ToolbarSelect';

export type WToolbarTextSelectProps = WToolbarBaseProps & Pick<ToolbarSelectProps, 'disablePortal'>;

export const WToolbarTextSelect: React.FC<WToolbarTextSelectProps> = ({
    editor,
    className,
    disablePortal,
}) => {
    const {t} = i18n.useTranslation();
    const {events} = useToolbarContext();
    const subscribe = useCallback(
        (update: () => void) => {
            events.on('update', update);
            return () => events.off('update', update);
        },
        [events],
    );
    const getActiveItemId = useCallback(
        () => wHeadingListConfig.data.find((item) => item.isActive(editor))?.id,
        [editor],
    );
    const activeItemId = useSyncExternalStore(subscribe, getActiveItemId, getActiveItemId);

    const items = wHeadingListConfig.data.map((item) => ({
        ...item,
        title: item.title.translate(t),
        isActive: () => item.id === activeItemId,
    }));
    return (
        <ToolbarSelect
            qa="g-md-toolbar-text-select"
            items={items}
            editor={editor}
            className={className}
            disablePortal={disablePortal}
        />
    );
};
