import {cn} from '../utils/classname';

import {ToolbarButton} from './ToolbarButton';
import {ToolbarButtonPopup} from './ToolbarButtonPopup';
import {ToolbarListButton} from './ToolbarListButton';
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

export type ToolbarGroupProps<E> = ToolbarBaseProps<E> & {
    data: ToolbarGroupData<E>;
};

export function ToolbarButtonGroup<E>({className, editor, data}: ToolbarGroupProps<E>) {
    return (
        <div className={b(null, [className])}>
            {data.map((item) => {
                const buttonProps = {
                    editor,
                    className: b(itemClasses[item.type], {id: item.id}, item.className),
                };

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
                        />
                    );
                }

                if (item.type === ToolbarDataType.ReactComponent) {
                    const Component = item.component;
                    return (
                        <Component
                            {...(item.qa === undefined ? {} : {qa: item.qa})}
                            {...item.props}
                            {...buttonProps}
                            key={item.id}
                        />
                    );
                }

                return null;
            })}
        </div>
    );
}
