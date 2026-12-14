import {ActionName as Action, full} from '@gravity-ui/markdown-editor/toolbars';
import type {WToolbarSingleItemData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

/** Items in the format of the `selectionContext.config` and `commandMenu.actions` options. */
const legacyItem = (id: string) =>
    ({id, ...full.items[id].view, ...full.items[id].wysiwyg}) as WToolbarSingleItemData;

export const legacyBoldItem = legacyItem(Action.bold);
export const legacyBulletListItem = legacyItem(Action.bulletList);
export const legacyHeading1Item = legacyItem(Action.heading1);
export const legacyItalicItem = legacyItem(Action.italic);
export const legacyQuoteItem = legacyItem(Action.quote);
export const legacyStrikethroughItem = legacyItem(Action.strike);
export const legacyTextItem = legacyItem(Action.paragraph);
