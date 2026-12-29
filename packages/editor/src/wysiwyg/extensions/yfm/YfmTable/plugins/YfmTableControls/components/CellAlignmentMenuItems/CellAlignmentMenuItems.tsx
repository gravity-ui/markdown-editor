import {
    ArrowDownToLine,
    ArrowUpToLine,
    ObjectsAlignCenterVertical,
    TextAlignCenter,
    TextAlignLeft,
    TextAlignRight,
} from '@gravity-ui/icons';
import {Icon, useDirection} from '@gravity-ui/uikit';
import {Menu} from '@gravity-ui/uikit/legacy';

import {i18n} from 'src/i18n/yfm-table';

import type {AlignmentChange, CellAlignment} from '../../commands/set-cell-alignment';
import {SubmenuItem} from '../TableMenuItems';

export type CellAlignmentMenuItemsProps = {
    getAlignment: () => Partial<CellAlignment>;
    onAlignmentChange: (change: AlignmentChange) => void;
};

export type CellAlignmentControlProps = {
    getAlignment: CellAlignmentMenuItemsProps['getAlignment'];
    onAlignmentChange?: CellAlignmentMenuItemsProps['onAlignmentChange'];
};

export function CellAlignmentMenuItems(props: CellAlignmentMenuItemsProps) {
    const direction = useDirection();
    const rtl = direction === 'rtl';

    return (
        <>
            <SubmenuItem
                qa="g-md-yfm-table-action-cell-valign"
                iconStart={<Icon data={ArrowUpToLine} />}
                text={i18n('cells.valign')}
            >
                <AlignmentMenu axis="valign" rtl={rtl} {...props} />
            </SubmenuItem>
            <SubmenuItem
                qa="g-md-yfm-table-action-cell-halign"
                iconStart={<Icon data={rtl ? TextAlignRight : TextAlignLeft} />}
                text={i18n('cells.halign')}
            >
                <AlignmentMenu axis="halign" rtl={rtl} {...props} />
            </SubmenuItem>
        </>
    );
}

type AlignmentMenuProps = CellAlignmentMenuItemsProps & {
    axis: keyof CellAlignment;
    rtl: boolean;
};

function AlignmentMenu({axis, rtl, getAlignment, onAlignmentChange}: AlignmentMenuProps) {
    const alignment = getAlignment();
    const left = {label: 'left', icon: TextAlignLeft} as const;
    const right = {label: 'right', icon: TextAlignRight} as const;
    const options =
        axis === 'valign'
            ? ([
                  {axis, value: 'top', label: 'top', icon: ArrowUpToLine},
                  {axis, value: 'center', label: 'middle', icon: ObjectsAlignCenterVertical},
                  {axis, value: 'bottom', label: 'bottom', icon: ArrowDownToLine},
              ] as const)
            : ([
                  {axis, value: 'start', ...(rtl ? right : left)},
                  {axis, value: 'center', label: 'center', icon: TextAlignCenter},
                  {axis, value: 'end', ...(rtl ? left : right)},
              ] as const);

    return (
        <Menu qa={`g-md-yfm-table-${axis}-menu`} aria-label={i18n(`cells.${axis}`)}>
            {options.map(({label, icon, ...change}) => {
                const active = alignment[axis] === change.value;
                return (
                    <Menu.Item
                        key={change.value}
                        iconStart={<Icon data={icon} />}
                        active={active}
                        extraProps={{role: 'menuitemradio', 'aria-checked': active}}
                        onClick={() => onAlignmentChange(change)}
                    >
                        {i18n(`cells.align.${label}`)}
                    </Menu.Item>
                );
            })}
        </Menu>
    );
}
