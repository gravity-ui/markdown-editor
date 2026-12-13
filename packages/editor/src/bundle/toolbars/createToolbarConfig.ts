import {ToolbarDataType} from 'src/common/toolbar/types';
import type {ToolbarItem, ToolbarsPreset} from 'src/common/toolbars/types';
import {isTruthy} from 'src/common/utils/truthy';
import type {MToolbarData} from 'src/markup/toolbars/types';
import type {WToolbarData} from 'src/wysiwyg/toolbars/types';

export const createToolbarConfig = <T extends WToolbarData | MToolbarData>(
    editorType: 'wysiwyg' | 'markup',
    preset: ToolbarsPreset,
    toolbarName: string,
): T => {
    const orders = preset.orders[toolbarName] ?? [[]];
    const {items} = preset;

    const toolbarData = orders
        .map((group) =>
            group.flatMap((action) => {
                const id = typeof action === 'string' ? action : action.id;
                const item = transformItem(editorType, items[id], id);
                if (!item) return [];
                if (typeof action === 'string') return item;

                const data = action.items
                    .map((key) => transformItem(editorType, items[key], key))
                    .filter(isTruthy);
                if (action.items.length && !data.length) return [];

                return {...item, data};
            }),
        )
        .filter((group, index) => group.length > 0 || orders[index].length === 0);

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
        return undefined;
    }

    const result = {
        ...item.view,
        type: item.view.type ?? ToolbarDataType.SingleButton,
        id,
        ...item[type],
    };

    if (typeof result.type !== 'string' || !Object.hasOwn(ToolbarDataType, result.type)) {
        console.warn(`Toolbar item "${id}" has unknown type "${result.type}".`);
        return undefined;
    }

    return result;
}
