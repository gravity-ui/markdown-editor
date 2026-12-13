import {useCallback, useSyncExternalStore} from 'react';

import {
    HelpMark,
    Hotkey,
    Icon,
    Select,
    type SelectProps,
    useLang,
    useMobile,
} from '@gravity-ui/uikit';

import {useToolbarContext} from 'src/common/toolbar';
import {PreviewTooltip} from 'src/common/toolbar/PreviewTooltip';
import {useToolbarSubscribe} from 'src/common/toolbar/hooks';
import {cn} from 'src/common/utils/classname';
import type {WToolbarBaseProps, WToolbarItemData} from 'src/wysiwyg/toolbars/types';

import './ToolbarSelect.scss';

const b = cn('toolbar-select');

export type ToolbarSelectProps = WToolbarBaseProps &
    Pick<SelectProps, 'disablePortal'> & {
        items: WToolbarItemData[];
    };

export const ToolbarSelect: React.FC<ToolbarSelectProps> = ({
    disablePortal,
    className,
    editor,
    items,
    qa,
}) => {
    useLang();
    const mobile = useMobile();
    const {focus, onAction} = useToolbarContext();
    const subscribe = useToolbarSubscribe();
    const getActiveItemId = useCallback(
        () => items.find((item) => item.isActive(editor))?.id,
        [editor, items],
    );
    const activeItemId = useSyncExternalStore(subscribe, getActiveItemId, getActiveItemId);

    return (
        <>
            <Select
                qa={qa}
                size="m"
                view="clear"
                className={className}
                disablePortal={disablePortal}
                onOpenChange={(open) => {
                    if (!open) focus();
                }}
                value={activeItemId === undefined ? undefined : [activeItemId]}
                options={items.map((item) => ({
                    data: item,
                    value: item.id,
                    content: typeof item.title === 'function' ? item.title() : item.title,
                }))}
                renderOption={({data, content}) => {
                    const {icon, hotkey, hint, preview} = data as WToolbarItemData;
                    const hintText = typeof hint === 'function' ? hint() : hint;
                    return (
                        <PreviewTooltip preview={preview} disabled={mobile}>
                            <div aria-label={String(content)} className={b('item')}>
                                <div className={b('item-icon')}>
                                    <Icon data={icon.data} size={Number(icon.size ?? 16) + 2} />
                                </div>
                                <div className={b('item-content')}>
                                    {content}
                                    {!mobile && (
                                        <div className={b('item-extra')}>
                                            {hotkey && <Hotkey value={hotkey} />}
                                            {hintText && (
                                                <HelpMark
                                                    popoverProps={{modal: false}}
                                                    className={b('item-hint')}
                                                >
                                                    {hintText}
                                                </HelpMark>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </PreviewTooltip>
                    );
                }}
                onUpdate={([id]) => {
                    items.find((item) => item.id === id)?.exec(editor);
                    onAction(id);
                    focus();
                }}
            />
        </>
    );
};
