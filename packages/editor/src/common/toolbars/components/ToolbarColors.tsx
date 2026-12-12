import {Colors} from 'src/common/colors/const';
import {i18n} from 'src/i18n/menubar';

import {useToolbarContext} from '../../toolbar';
import {cn} from '../../utils/classname';
import {icons} from '../icons';

import {
    type MenuItem,
    ToolbarButtonWithPopupMenu,
    type ToolbarButtonWithPopupMenuProps,
} from './ToolbarButtonWithPopupMenu';

import './ToolbarColors.scss';
import '../../colors/colors.scss';

const b = cn('toolbar-colors');
const textColorIcon = icons.textColor;

export type ToolbarColorsProps = Pick<
    ToolbarButtonWithPopupMenuProps,
    'className' | 'disablePortal' | 'qa'
> & {
    active?: boolean;
    enable?: boolean;
    currentColor?: string | null;
    withDefault?: boolean;
    exec(color: string): void;
};

export const ToolbarColors: React.FC<ToolbarColorsProps> = (props) => {
    const {onAction} = useToolbarContext();
    const {t} = i18n.useTranslation();
    const {exec, enable, currentColor, withDefault} = props;
    const isDefault = currentColor === undefined;

    const onItemClick = (color: string) => () => {
        // do not exec when current color is default and clicked to default item
        if (!(isDefault && color === '')) exec(color);
        onAction('colorify', {color: color === '' ? 'default' : color});
    };

    const items = [
        Colors.Gray,
        Colors.Yellow,
        Colors.Orange,
        Colors.Red,
        Colors.Green,
        Colors.Blue,
        Colors.Violet,
    ].map<MenuItem>((color) => ({
        id: color,
        icon: textColorIcon.data,
        iconSize: textColorIcon.size ?? 16,
        text: t(`colorify__color_${color}`),
        iconClassname: b('item-icon', {color}),
        action: {
            run: onItemClick(color),
            isEnable: () => Boolean(enable),
            isActive: () => color === currentColor,
            meta() {},
        },
        group: t(`colorify__group_text`),
    }));

    if (withDefault) {
        items.unshift({
            id: 'default',
            icon: textColorIcon.data,
            iconSize: textColorIcon.size ?? 16,
            text: t(`colorify__color_default`),
            iconClassname: b('item-icon', {color: 'default'}),
            group: t(`colorify__group_text`),
            ignoreActive: true,
            action: {
                run: onItemClick(''),
                isEnable: () => Boolean(enable),
                isActive: () => isDefault,
                meta() {},
            },
        });
    }

    // FIXME: The color menu still opens in a portal when disablePortal is set.
    return (
        <ToolbarButtonWithPopupMenu
            qa={props.qa}
            className={props.className}
            qaMenu="g-md-toolbar-menu"
            title={t('colorify')}
            menuItems={items}
            icon={textColorIcon}
            _selectionType="light"
            iconClassName={b('menu-icon', {color: currentColor ?? undefined})}
            chevronIconClassName={b('chevron-icon', {color: currentColor ?? undefined})}
            data-selected-color={currentColor === null ? 'mixed' : (currentColor ?? 'default')}
        />
    );
};
