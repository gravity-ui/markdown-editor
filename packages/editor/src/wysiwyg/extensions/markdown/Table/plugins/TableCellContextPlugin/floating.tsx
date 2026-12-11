import {Ellipsis} from '@gravity-ui/icons';
import {Icon} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {DropdownMenu, type DropdownMenuItemMixed} from '@gravity-ui/uikit/legacy';

import type {Action} from '../../../../../core';
import {EditorPopup} from '../../../../../react-utils/plugins/BaseTooltip/EditorPopup';

import './floating.scss';

export type TableCellFloatingButtonAction = {action: Action<Record<string, unknown>>; text: string};
export type TableCellFloatingButtonMixed =
    | TableCellFloatingButtonAction
    | TableCellFloatingButtonAction[];
export type TableCellFloatingButtonActions = TableCellFloatingButtonMixed[];

export type TableCellFloatingButtonProps = {
    editorElement: HTMLElement;
    dom?: Element;
    actions: TableCellFloatingButtonActions;
};

export const TableCellFloatingButton: React.FC<TableCellFloatingButtonProps> = ({
    editorElement,
    dom,
    actions,
}) => {
    if (!dom) {
        return null;
    }

    return (
        <EditorPopup
            editorElement={editorElement}
            anchorElement={dom}
            offset={{crossAxis: 2, mainAxis: -12}}
            placement="left-start"
        >
            <DropdownMenu
                icon={<Icon data={Ellipsis} size={12} className="table-cell-floating-icon" />}
                defaultSwitcherClassName="table-cell-floating-button"
                items={actions.map(buildMenuItem)}
            />
        </EditorPopup>
    );
};
TableCellFloatingButton.displayName = 'TableCellFloatingButton';

function buildMenuItem(floatingAction: TableCellFloatingButtonMixed): DropdownMenuItemMixed<never> {
    if (Array.isArray(floatingAction)) {
        // @ts-expect-error
        return floatingAction.map(buildMenuItem);
    }

    const {action, text} = floatingAction;
    const active = action.isActive();
    const disabled = !active && !action.isEnable();

    return {
        text,
        action: () => action.run({}),
        active,
        disabled,
    };
}
