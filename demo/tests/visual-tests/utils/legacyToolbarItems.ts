import {ActionName as Action, full} from '@gravity-ui/markdown-editor/toolbars';
import type {WToolbarSingleItemData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

/** Items in the format of the `selectionContext.config` and `commandMenu.actions` options. */
const legacyItem = (id: string) =>
    ({id, ...full.items[id].view, ...full.items[id].wysiwyg}) as WToolbarSingleItemData;

export const legacyHeading1Item = legacyItem(Action.heading1);
export const legacyItalicItem = legacyItem(Action.italic);
