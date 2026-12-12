import {
    HelpMark,
    Hotkey,
    Icon,
    type QAProps,
    Select,
    type SelectOptionProps,
    type SelectProps,
} from '@gravity-ui/uikit';
import isFunction from 'es-toolkit/compat/isFunction';

import {useToolbarContext} from 'src/common/toolbar';
import {PreviewTooltip} from 'src/common/toolbar/PreviewTooltip';
import {type ClassNameProps, cn} from 'src/common/utils/classname';
import type {ActionStorage} from 'src/wysiwyg/core';
import type {WToolbarItemData} from 'src/wysiwyg/toolbars/types';

import './ToolbarSelect.scss';

const b = cn('toolbar-select');

export type ToolbarSelectProps = ClassNameProps &
    QAProps &
    Pick<SelectProps, 'disablePortal'> & {
        items: WToolbarItemData[];
    };

export const ToolbarSelect: React.FC<ToolbarSelectProps> = ({
    disablePortal,
    className,
    items,
    qa,
}) => {
    const {editor, focus, onAction} = useToolbarContext<ActionStorage>();
    const activeItem = items.find((item) => item.isActive(editor));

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
                value={activeItem ? [activeItem.id] : undefined}
                options={items.map<SelectOptionProps>((item) => ({
                    data: item,
                    value: item.id,
                    content: isFunction(item.title) ? item.title() : item.title,
                }))}
                renderOption={({data}) => {
                    const {icon, hotkey, hint, preview, title} = data as WToolbarItemData;
                    const text = isFunction(title) ? title() : title;
                    const hintText = isFunction(hint) ? hint() : hint;
                    return (
                        <PreviewTooltip preview={preview}>
                            <div aria-label={text} className={b('item')}>
                                <div className={b('item-icon')}>
                                    <Icon data={icon.data} size={Number(icon.size ?? 16) + 2} />
                                </div>
                                <div className={b('item-content')}>
                                    {text}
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
