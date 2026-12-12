export {ActionName} from 'src/common/toolbars/action-names';

export const ListName = {
    code: 'code',
    heading: 'heading',
    lists: 'lists',
} as const;

export type ListName = (typeof ListName)[keyof typeof ListName];

export const ToolbarName = {
    markupHidden: 'markupHidden',
    markupMain: 'markupMain',
    wysiwygHidden: 'wysiwygHidden',
    wysiwygMain: 'wysiwygMain',
    wysiwygSelection: 'wysiwygSelection',
    wysiwygSlash: 'wysiwygSlash',
} as const;

export type ToolbarName = (typeof ToolbarName)[keyof typeof ToolbarName];
