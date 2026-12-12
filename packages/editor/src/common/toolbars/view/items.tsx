import {Action as A, formatter as f} from 'src/common/shortcuts';
import {toolbarLabel} from 'src/common/toolbar/labels';
import {ToolbarDataType} from 'src/common/toolbar/types';
import {icons} from 'src/common/toolbars/icons';
import {HeadingPreview} from 'src/common/toolbars/previews/HeadingPreview';
import {TextPreview} from 'src/common/toolbars/previews/TextPreview';
import {i18n} from 'src/i18n/menubar';

import type {ToolbarItemView} from '../types';

// ---- Undo ----
export const undoItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'undo'),
    icon: icons.undo,
    hotkey: f.toView(A.Undo),
};

// ---- Redo ----
export const redoItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'redo'),
    icon: icons.redo,
    hotkey: f.toView(A.Redo),
};

// ---- Bold ----
export const boldItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'bold'),
    icon: icons.bold,
    hotkey: f.toView(A.Bold),
};

// ---- Italic ----
export const italicItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'italic'),
    icon: icons.italic,
    hotkey: f.toView(A.Italic),
};

// ---- Underline ----
export const underlineItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'underline'),
    icon: icons.underline,
    hotkey: f.toView(A.Underline),
};

// ---- Strikethrough ----
export const strikethroughItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'strike'),
    icon: icons.strikethrough,
    hotkey: f.toView(A.Strike),
};

// ---- Monospace ----
export const monospaceItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'mono'),
    icon: icons.mono,
};

// ---- Marked ----
export const markedItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'mark'),
    icon: icons.mark,
};

// ---- Checkbox ----
export const checkboxItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'checkbox'),
    icon: icons.checklist,
};

// ---- Link ----
export const linkItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'link'),
    icon: icons.link,
    hotkey: f.toView(A.Link),
};

// ---- Quote ----
export const quoteItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'quote'),
    icon: icons.quote,
    hotkey: f.toView(A.Quote),
};

// ---- Cut ----
export const cutItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'cut'),
    icon: icons.cut,
    hotkey: f.toView(A.Cut),
};

// ---- Note ----
export const noteItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'note'),
    icon: icons.note,
    hotkey: f.toView(A.Note),
};

// ---- Table ----
export const tableItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'table'),
    icon: icons.table,
};

// ---- Code ----
export const codeItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'code_inline'),
    icon: icons.code,
    hotkey: f.toView(A.Code),
};

// ---- Image ----
export const imageItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'image'),
    icon: icons.image,
};

export const imagePopupItemView: ToolbarItemView = {
    type: ToolbarDataType.ButtonPopup,
    title: toolbarLabel(i18n, 'image'),
    icon: icons.image,
};

// ---- File ----
export const fileItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'file'),
    icon: icons.file,
};

export const filePopupItemView: ToolbarItemView = {
    type: ToolbarDataType.ButtonPopup,
    title: toolbarLabel(i18n, 'file'),
    icon: icons.file,
};

// ---- Tabs ----
export const tabsItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'tabs'),
    icon: icons.tabs,
};

// ---- Code Block ----
export const codeBlockItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'codeblock'),
    icon: icons.codeBlock,
    hotkey: f.toView(A.CodeBlock),
};

// ---- Horizontal Rule ----
export const hruleItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'hrule'),
    icon: icons.horizontalRule,
};

// ---- Emoji ----
export const emojiItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'emoji'),
    icon: icons.emoji,
};

// ---- Heading 1 ----
export const heading1ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading1'),
    icon: icons.h1,
    hotkey: f.toView(A.Heading1),
    aliases: ['h1'],
    preview: <HeadingPreview level={1} />,
};

// ---- Heading 2 ----
export const heading2ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading2'),
    icon: icons.h2,
    hotkey: f.toView(A.Heading2),
    aliases: ['h2'],
    preview: <HeadingPreview level={2} />,
};

// ---- Heading 3 ----
export const heading3ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading3'),
    icon: icons.h3,
    hotkey: f.toView(A.Heading3),
    aliases: ['h3'],
    preview: <HeadingPreview level={3} />,
};

// ---- Heading 4 ----
export const heading4ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading4'),
    icon: icons.h4,
    hotkey: f.toView(A.Heading4),
    aliases: ['h4'],
    preview: <HeadingPreview level={4} />,
};

// ---- Heading 5 ----
export const heading5ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading5'),
    icon: icons.h5,
    hotkey: f.toView(A.Heading5),
    aliases: ['h5'],
    preview: <HeadingPreview level={5} />,
};

// ---- Heading 6 ----
export const heading6ItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'heading6'),
    icon: icons.h6,
    hotkey: f.toView(A.Heading6),
    aliases: ['h6'],
    preview: <HeadingPreview level={6} />,
};

// ---- Bullet List ----
export const bulletListItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'ulist'),
    icon: icons.bulletList,
    hotkey: f.toView(A.BulletList),
};

// ---- Ordered List ----
export const orderedListItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'olist'),
    icon: icons.orderedList,
    hotkey: f.toView(A.OrderedList),
};

// ---- Sink List ----
export const sinkListItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'list__action_sink'),
    icon: icons.sink,
    hotkey: f.toView(A.SinkListItem),
};

// ---- Lift List ----
export const liftListItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'list__action_lift'),
    icon: icons.lift,
    hotkey: f.toView(A.LiftListItem),
};

// ---- Text Context ----
export const textContextItemView: ToolbarItemView<typeof ToolbarDataType.ReactComponent> = {
    type: ToolbarDataType.ReactComponent,
};

// ---- Paragraph ----
export const paragraphItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'text'),
    icon: icons.text,
    hotkey: f.toView(A.Text),
    doNotActivateList: true,
    preview: <TextPreview />,
};

// --- Colorify ----
export const colorifyItemView: ToolbarItemView<typeof ToolbarDataType.ReactComponent> = {
    type: ToolbarDataType.ReactComponent,
};

// ---- Heading list ----
export const headingListItemView: ToolbarItemView<typeof ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: icons.headline,
    title: toolbarLabel(i18n, 'heading'),
    withArrow: true,
    replaceActiveIcon: true,
};

// ---- Lists list ----
export const listsListItemView: ToolbarItemView<typeof ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: icons.bulletList,
    withArrow: true,
    title: toolbarLabel(i18n, 'list'),
};

// ---- Move list ----
export const moveListItemView: ToolbarItemView<typeof ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: icons.lift,
    withArrow: true,
    title: toolbarLabel(i18n, 'move_list'),
};

// ---- Code list ----
export const codeBlocksListItemView: ToolbarItemView<typeof ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: icons.code,
    title: toolbarLabel(i18n, 'code'),
    withArrow: true,
};
