import {
    BroomMotion,
    BucketPaint,
    ObjectAlignBottom,
    ObjectAlignCenterVertical,
    ObjectAlignTop,
    TrashBin,
} from '@gravity-ui/icons';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {Command} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type ColumnsBgColor,
    type ColumnsItemStyle,
    type ColumnsItemVAlign,
    columnsItemVAligns,
} from '@gravity-ui/markdown-plugin-columns';
import {Icon, Menu, Popup} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';
import {AddColumnAfter} from '../../../../../icons/AddColumnAfter';
import {AddColumnBefore} from '../../../../../icons/AddColumnBefore';
import {closeUnlessAnchor, nodeAnchor} from '../../../../../utils/popup';
import {ColumnsPalette} from '../../../../components/palette';
import {SubmenuItem} from '../../../../components/submenu';
import {clearColumn, insertColumn, removeColumn, setColumnStyle} from '../../commands';

const valignIcons = {
    top: ObjectAlignTop,
    middle: ObjectAlignCenterVertical,
    bottom: ObjectAlignBottom,
} as const;

type ColumnMenuProps = {
    view: EditorView;
    node: Node;
    getPos: () => number | undefined;
    anchor: HTMLElement;
    /** Toggles the menu; a press on it is not an outside press. */
    toggle: HTMLElement;
    onClose: (reason?: string) => void;
};

export function ColumnMenu({view, node, getPos, anchor, toggle, onClose}: ColumnMenuProps) {
    const style = node.attrs as ColumnsItemStyle;
    const anchorElement = nodeAnchor(anchor);

    const run = (command: (pos: number) => Command) => {
        const pos = getPos();
        if (pos !== undefined) command(pos)(view.state, view.dispatch);
        onClose();
    };
    const can = (command: (pos: number) => Command) => {
        const pos = getPos();
        return pos !== undefined && command(pos)(view.state);
    };
    const insertBefore = (pos: number) => insertColumn(pos, 'before');
    const insertAfter = (pos: number) => insertColumn(pos, 'after');

    const handleOpenChange = closeUnlessAnchor(toggle, onClose);
    const handleBgColor = (color: ColumnsBgColor | null) =>
        run((pos) => setColumnStyle(pos, {'bg-color': color}));
    const handleVAlign = (valign: ColumnsItemVAlign) => run((pos) => setColumnStyle(pos, {valign}));
    const handleInsertBefore = () => run(insertBefore);
    const handleInsertAfter = () => run(insertAfter);
    const handleClear = () => run(clearColumn);
    const handleRemove = () => run(removeColumn);

    return (
        <Popup
            open
            anchorElement={anchorElement}
            placement={['bottom-start', 'top-start']}
            onOpenChange={handleOpenChange}
        >
            <Menu qa="g-md-columns-item-menu">
                <Menu.Group>
                    <SubmenuItem
                        icon={BucketPaint}
                        text={i18n('bg-color')}
                        qa="g-md-columns-item-bg-color"
                    >
                        <ColumnsPalette value={style['bg-color']} onSelect={handleBgColor} />
                    </SubmenuItem>
                    <SubmenuItem
                        icon={valignIcons[style.valign]}
                        text={i18n('vertical-alignment')}
                        qa="g-md-columns-item-valign"
                    >
                        <Menu>
                            {columnsItemVAligns.map((valign) => (
                                <VAlignItem
                                    key={valign}
                                    valign={valign}
                                    selected={valign === style.valign}
                                    onSelect={handleVAlign}
                                />
                            ))}
                        </Menu>
                    </SubmenuItem>
                </Menu.Group>
                <Menu.Group>
                    <Menu.Item
                        qa="g-md-columns-item-add-before"
                        iconStart={<Icon data={AddColumnBefore} />}
                        disabled={!can(insertBefore)}
                        onClick={handleInsertBefore}
                    >
                        {i18n('add-before')}
                    </Menu.Item>
                    <Menu.Item
                        qa="g-md-columns-item-add-after"
                        iconStart={<Icon data={AddColumnAfter} />}
                        disabled={!can(insertAfter)}
                        onClick={handleInsertAfter}
                    >
                        {i18n('add-after')}
                    </Menu.Item>
                    <Menu.Item
                        qa="g-md-columns-item-clear"
                        iconStart={<Icon data={BroomMotion} />}
                        onClick={handleClear}
                    >
                        {i18n('clear')}
                    </Menu.Item>
                </Menu.Group>
                <Menu.Group>
                    <Menu.Item
                        qa="g-md-columns-item-remove"
                        theme="danger"
                        iconStart={<Icon data={TrashBin} />}
                        disabled={!can(removeColumn)}
                        onClick={handleRemove}
                    >
                        {i18n('remove-column')}
                    </Menu.Item>
                </Menu.Group>
            </Menu>
        </Popup>
    );
}

type VAlignItemProps = {
    valign: ColumnsItemVAlign;
    selected: boolean;
    onSelect: (valign: ColumnsItemVAlign) => void;
};

function VAlignItem({valign, selected, onSelect}: VAlignItemProps) {
    const handleClick = () => onSelect(valign);
    return (
        <Menu.Item
            iconStart={<Icon data={valignIcons[valign]} />}
            selected={selected}
            onClick={handleClick}
        >
            {i18n(`valign-${valign}`)}
        </Menu.Item>
    );
}
