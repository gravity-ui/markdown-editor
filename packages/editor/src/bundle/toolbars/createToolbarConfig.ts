import {ToolbarDataType} from 'src/common/toolbar/types';
import type {ToolbarItem, ToolbarsPreset} from 'src/common/toolbars/types';
import type {MToolbarData} from 'src/markup/toolbars/types';
import type {WToolbarData} from 'src/wysiwyg/toolbars/types';

export const createToolbarConfig = <T extends WToolbarData | MToolbarData>(
    editorType: 'wysiwyg' | 'markup',
    preset: ToolbarsPreset,
    toolbarName: string,
): T => {
    const orders = preset.orders[toolbarName] ?? [[]];
    const {items} = preset;

    const toolbarData = orders.map((group) =>
        group.map((action) => {
            return typeof action === 'string'
                ? transformItem(editorType, items[action], action)
                : {
                      ...transformItem(editorType, items[action.id], action.id),
                      data: action.items.map((id) => transformItem(editorType, items[id], id)),
                  };
        }),
    );

    return toolbarData as T;
};

function transformItem(
    type: 'wysiwyg' | 'markup',
    item?: ToolbarItem<ToolbarDataType>,
    id = 'unknown',
) {
    if (!item) {
        console.warn(
            `Toolbar item "${id}" not found, it might not have been added to the items dictionary.`,
        );
        return {};
    }

    return {
        ...item.view,
        type: item.view.type ?? ToolbarDataType.SingleButton,
        id,
        ...item[type],
    };
}
