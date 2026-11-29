import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {ColumnsCountPicker} from '../../components/count';
import {ToolbarPopup} from '../../components/popup';
import {columnsItemView} from '../view/items';

export const toolbarColumnsItem: Omit<ToolbarItem<ToolbarDataType.ButtonPopup>, 'markup'> = {
    view: columnsItemView,
    wysiwyg: {
        exec: () => {},
        isActive: (e) => e.actions.insertColumns.isActive(),
        isEnable: (e) => e.actions.insertColumns.isEnable(),
        renderPopup: ({editor, anchorElement, hide}) => {
            const handleSelect = (count: number) => {
                editor.actions.insertColumns.run({count});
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
