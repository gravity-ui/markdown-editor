import type {
    ToolbarBaseProps,
    ToolbarButtonPopupData,
    ToolbarData,
    ToolbarGroupData,
    ToolbarItemData,
    ToolbarListButtonData,
    ToolbarListItemData,
    ToolbarReactComponentData,
    ToolbarSingleItemData,
} from 'src/common/toolbar/types';
import type {CodeEditor} from 'src/markup/editor';

export type MToolbarBaseProps = ToolbarBaseProps<CodeEditor>;
export type MToolbarData = ToolbarData<CodeEditor>;
export type MToolbarItemData = ToolbarItemData<CodeEditor>;
export type MToolbarSingleItemData = ToolbarSingleItemData<CodeEditor>;
export type MToolbarGroupData = ToolbarGroupData<CodeEditor>;
export type MToolbarReactComponentData = ToolbarReactComponentData<CodeEditor>;
export type MToolbarListButtonData = ToolbarListButtonData<CodeEditor>;
export type MToolbarListItemData = ToolbarListItemData<CodeEditor>;
export type MToolbarButtonPopupData = ToolbarButtonPopupData<CodeEditor>;
