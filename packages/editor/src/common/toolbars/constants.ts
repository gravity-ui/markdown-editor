import type {ValueOf} from '../utils/helpers';

export {ActionName} from 'src/common/toolbars/action-names';

export const ListName = {
    code: 'code',
    heading: 'heading',
    lists: 'lists',
} as const;

export type ListName = ValueOf<typeof ListName>;

export const ToolbarName = {
    markupHidden: 'markupHidden',
    markupMain: 'markupMain',
    wysiwygHidden: 'wysiwygHidden',
    wysiwygMain: 'wysiwygMain',
    wysiwygSelection: 'wysiwygSelection',
    wysiwygSlash: 'wysiwygSlash',
} as const;

export type ToolbarName = ValueOf<typeof ToolbarName>;
