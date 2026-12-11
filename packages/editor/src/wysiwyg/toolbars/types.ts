import type {
    ToolbarBaseProps,
    ToolbarData,
    ToolbarGroupData,
    ToolbarGroupItemData,
    ToolbarItemData,
    ToolbarListButtonData,
    ToolbarListButtonItemData,
    ToolbarListItemData,
    ToolbarSingleItemData,
} from 'src/common/toolbar/types';
import type {ActionStorage} from 'src/wysiwyg/core';

export type WToolbarBaseProps = ToolbarBaseProps<ActionStorage>;
export type WToolbarData = ToolbarData<ActionStorage>;
export type WToolbarItemData = ToolbarItemData<ActionStorage>;
export type WToolbarSingleItemData = ToolbarSingleItemData<ActionStorage>;
export type WToolbarGroupData = ToolbarGroupData<ActionStorage>;
export type WToolbarGroupItemData = ToolbarGroupItemData<ActionStorage>;
export type WToolbarListButtonData = ToolbarListButtonData<ActionStorage>;
export type WToolbarListItemData = ToolbarListItemData<ActionStorage>;
export type WToolbarListButtonItemData = ToolbarListButtonItemData<ActionStorage>;
