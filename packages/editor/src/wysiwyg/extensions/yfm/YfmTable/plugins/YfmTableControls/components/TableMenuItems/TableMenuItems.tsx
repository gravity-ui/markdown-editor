import {
    ArrowShapeRightFromLine as AddColumnAfterIcon,
    ArrowShapeLeftFromLine as AddColumnBeforeIcon,
    ArrowShapeDownFromLine as AddRowAfterIcon,
    ArrowShapeUpFromLine as AddRowBeforeIcon,
    BroomMotion as ClearCellsIcon,
    TrashBin as RemoveIcon,
} from '@gravity-ui/icons';
import {Icon} from '@gravity-ui/uikit';
import {DropdownMenu} from '@gravity-ui/uikit/legacy';

import {i18n} from 'src/i18n/yfm-table';

type Axis = 'row' | 'column';
type InsertMenuItemProps = {
    type: Axis;
    position: 'before' | 'after';
    onClick: (position: 'before' | 'after') => void;
};
type ClearMenuItemProps = {
    multiple?: boolean;
    onClick: () => void;
};
type RemoveMenuItemProps = {
    type: Axis | 'table';
    multiple?: boolean;
    onClick: () => void;
};

const insertIcons = {
    row: {before: AddRowBeforeIcon, after: AddRowAfterIcon},
    column: {before: AddColumnBeforeIcon, after: AddColumnAfterIcon},
} as const;

export function InsertMenuItem({type, position, onClick}: InsertMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa={`g-md-yfm-table-action-add-${type}-${position}`}
            iconStart={<Icon data={insertIcons[type][position]} />}
            text={i18n(`${type}.add.${position}`)}
            action={() => onClick(position)}
        />
    );
}

export function ClearMenuItem({multiple = true, onClick}: ClearMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa="g-md-yfm-table-action-clear-cells"
            iconStart={<Icon data={ClearCellsIcon} />}
            text={i18n(multiple ? 'cells.clear' : 'cell.clear')}
            action={onClick}
        />
    );
}

export function RemoveMenuItem({type, multiple, onClick}: RemoveMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa={`g-md-yfm-table-action-remove-${type}`}
            theme={type === 'table' ? 'danger' : undefined}
            iconStart={<Icon data={RemoveIcon} />}
            text={
                type === 'table'
                    ? i18n('table.remove')
                    : i18n(`${type}.remove${multiple ? '.multiple' : ''}`)
            }
            action={onClick}
        />
    );
}
