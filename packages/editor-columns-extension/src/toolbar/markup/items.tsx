import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {ColumnsCountPicker} from '../../components/count';
import {ToolbarPopup} from '../../components/popup';
import {insertColumns} from '../../markup/commands/insertColumns';
import {columnsItemView} from '../view/items';

export const toolbarColumnsItem: Omit<ToolbarItem<ToolbarDataType.ButtonPopup>, 'wysiwyg'> = {
    view: columnsItemView,
    markup: {
        exec: () => {},
        isActive: () => false,
        isEnable: () => true,
        renderPopup: ({editor, anchorElement, hide}) => {
            const handleSelect = (count: number) => {
                insertColumns(count)(editor.cm);
                hide();
            };
            return (
                <ToolbarPopup anchor={anchorElement} onClose={hide}>
                    <ColumnsCountPicker onSelect={handleSelect} />
                </ToolbarPopup>
            );
        },
    },
};
