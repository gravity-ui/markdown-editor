import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {
    ActionName as Action,
    ToolbarName as Toolbar,
    full,
} from '@gravity-ui/markdown-editor/toolbars';

import {Playground} from './Playground.helpers';

const {
    [Toolbar.wysiwygSelection]: _selection,
    [Toolbar.wysiwygSlash]: _slash,
    ...mainOrders
} = full.orders;
const selectionPreset: ToolbarsPreset = {
    items: full.items,
    orders: {...mainOrders, [Toolbar.wysiwygSelection]: [[Action.italic, Action.bold]]},
};
const slashPreset: ToolbarsPreset = {
    items: full.items,
    orders: {
        ...mainOrders,
        [Toolbar.wysiwygSlash]: [[Action.heading1, Action.bulletList, Action.quote]],
    },
};

const toolbarsPreset: ToolbarsPreset = {
    items: full.items,
    orders: {
        ...full.orders,
        [Toolbar.wysiwygSelection]: [
            [Action.text],
            [Action.bold, Action.italic],
            [Action.colorify],
        ],
        [Toolbar.wysiwygSlash]: [[Action.heading1, Action.heading2, Action.quote]],
    },
};

export function SelectionToolbarPlayground() {
    return <Playground initial="Select this text" toolbarsPreset={selectionPreset} />;
}

export function CommandMenuPlayground() {
    return <Playground initial="" toolbarsPreset={slashPreset} />;
}

export function PresetSelectionToolbarPlayground() {
    return <Playground initial="Select this text" toolbarsPreset={toolbarsPreset} />;
}

export function PresetCommandMenuPlayground() {
    return <Playground initial="" toolbarsPreset={toolbarsPreset} />;
}
