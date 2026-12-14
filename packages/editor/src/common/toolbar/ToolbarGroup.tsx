import {cn} from '../utils/classname';

import {ToolbarButton} from './ToolbarButton';
import {ToolbarButtonPopup} from './ToolbarButtonPopup';
import {ToolbarListButton} from './ToolbarListButton';
import type {ToolbarOptions} from './options';
import {type ToolbarBaseProps, ToolbarDataType, type ToolbarGroupData} from './types';

import './ToolbarGroup.scss';

const b = cn('toolbar-group');
const itemClasses: Record<ToolbarDataType, string> = {
    SingleButton: 'single-button',
    ButtonPopup: 'button-popup',
    ListButton: 'list-button',
    ReactComponent: 'react-component',
};

export type {ToolbarGroupData};

export type ToolbarGroupProps<E> = ToolbarBaseProps<E> &
    ToolbarOptions & {
        data: ToolbarGroupData<E>;
    };

export function ToolbarButtonGroup<E>({
    className,
    editor,
    data,
    disableTooltip,
    disablePreview,
    disableHotkey,
}: ToolbarGroupProps<E>) {
    return (
        <div className={b(null, [className])}>
            {data.map((item) => {
                const itemClassName = b(itemClasses[item.type], {id: item.id}, item.className);
                const buttonProps = {editor, className: itemClassName, disableTooltip};

                if (item.type === ToolbarDataType.SingleButton) {
                    return <ToolbarButton {...item} {...buttonProps} key={item.id} />;
                }

                if (item.type === ToolbarDataType.ButtonPopup) {
                    return <ToolbarButtonPopup {...item} {...buttonProps} key={item.id} />;
                }

                if (item.type === ToolbarDataType.ListButton) {
                    return (
                        <ToolbarListButton
                            {...item}
                            {...buttonProps}
                            qaMenu="g-md-toolbar-menu"
                            key={item.id}
                            disablePreview={disablePreview}
                            disableHotkey={disableHotkey}
                        />
                    );
                }

                if (item.type === ToolbarDataType.ReactComponent) {
                    const Component = item.component;
                    return (
                        <Component
                            {...(item.qa === undefined ? {} : {qa: item.qa})}
                            {...item.props}
                            key={item.id}
                            editor={editor}
                            className={itemClassName}
                        />
                    );
                }

                return null;
            })}
        </div>
    );
}
