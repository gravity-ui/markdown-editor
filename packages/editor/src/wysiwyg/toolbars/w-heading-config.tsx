import {Action as A, formatter as f} from 'src/common/shortcuts';
import {toolbarLabel} from 'src/common/toolbar/labels';
import {ActionName} from 'src/common/toolbars/action-names';
import {icons} from 'src/common/toolbars/icons';
import {HeadingPreview} from 'src/common/toolbars/previews/HeadingPreview';
import {TextPreview} from 'src/common/toolbars/previews/TextPreview';
import {i18n} from 'src/i18n/menubar';
import type {WToolbarListButtonData, WToolbarListButtonItemData} from 'src/wysiwyg/toolbars/types';

export const wTextItemData = {
    id: ActionName.paragraph,
    title: toolbarLabel(i18n, 'text'),
    icon: icons.text,
    hotkey: f.toView(A.Text),
    exec: (e) => e.actions.toParagraph.run(),
    isActive: (e) => e.actions.toParagraph.isActive(),
    isEnable: (e) => e.actions.toParagraph.isEnable(),
    doNotActivateList: true,
    preview: <TextPreview />,
} satisfies WToolbarListButtonItemData;
export const wHeading1ItemData = {
    id: ActionName.heading1,
    title: toolbarLabel(i18n, 'heading1'),
    icon: icons.h1,
    hotkey: f.toView(A.Heading1),
    exec: (e) => e.actions.toH1.run(),
    isActive: (e) => e.actions.toH1.isActive(),
    isEnable: (e) => e.actions.toH1.isEnable(),
    aliases: ['h1'],
    preview: <HeadingPreview level={1} />,
} satisfies WToolbarListButtonItemData;
export const wHeading2ItemData = {
    id: ActionName.heading2,
    title: toolbarLabel(i18n, 'heading2'),
    icon: icons.h2,
    hotkey: f.toView(A.Heading2),
    exec: (e) => e.actions.toH2.run(),
    isActive: (e) => e.actions.toH2.isActive(),
    isEnable: (e) => e.actions.toH2.isEnable(),
    aliases: ['h2'],
    preview: <HeadingPreview level={2} />,
} satisfies WToolbarListButtonItemData;
export const wHeading3ItemData = {
    id: ActionName.heading3,
    title: toolbarLabel(i18n, 'heading3'),
    icon: icons.h3,
    hotkey: f.toView(A.Heading3),
    exec: (e) => e.actions.toH3.run(),
    isActive: (e) => e.actions.toH3.isActive(),
    isEnable: (e) => e.actions.toH3.isEnable(),
    aliases: ['h3'],
    preview: <HeadingPreview level={3} />,
} satisfies WToolbarListButtonItemData;
export const wHeading4ItemData = {
    id: ActionName.heading4,
    title: toolbarLabel(i18n, 'heading4'),
    icon: icons.h4, // Предполагается, что icon исправлен для h4
    hotkey: f.toView(A.Heading4),
    exec: (e) => e.actions.toH4.run(),
    isActive: (e) => e.actions.toH4.isActive(),
    isEnable: (e) => e.actions.toH4.isEnable(),
    aliases: ['h4'],
    preview: <HeadingPreview level={4} />,
} satisfies WToolbarListButtonItemData;
export const wHeading5ItemData = {
    id: ActionName.heading5,
    title: toolbarLabel(i18n, 'heading5'),
    icon: icons.h5, // Предполагается, что icon исправлен для h5
    hotkey: f.toView(A.Heading5),
    exec: (e) => e.actions.toH5.run(),
    isActive: (e) => e.actions.toH5.isActive(),
    isEnable: (e) => e.actions.toH5.isEnable(),
    aliases: ['h5'],
    preview: <HeadingPreview level={5} />,
} satisfies WToolbarListButtonItemData;
export const wHeading6ItemData = {
    id: ActionName.heading6,
    title: toolbarLabel(i18n, 'heading6'),
    icon: icons.h6, // Предполагается, что icon исправлен для h6
    hotkey: f.toView(A.Heading6),
    exec: (e) => e.actions.toH6.run(),
    isActive: (e) => e.actions.toH6.isActive(),
    isEnable: (e) => e.actions.toH6.isEnable(),
    aliases: ['h6'],
    preview: <HeadingPreview level={6} />,
} satisfies WToolbarListButtonItemData;

export const wHeadingListConfig = {
    icon: icons.headline,
    withArrow: true,
    replaceActiveIcon: true,
    title: toolbarLabel(i18n, 'heading'),
    data: [
        wTextItemData,
        wHeading1ItemData,
        wHeading2ItemData,
        wHeading3ItemData,
        wHeading4ItemData,
        wHeading5ItemData,
        wHeading6ItemData,
    ],
} satisfies WToolbarListButtonData;
