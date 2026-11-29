import {
    ToolbarDataType,
    type WToolbarData,
    type WToolbarGroupData,
    type WToolbarGroupItemData,
    wysiwygToolbarConfigs,
} from '@gravity-ui/markdown-editor';
import type {ActionStorage} from '@gravity-ui/markdown-editor/core';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type BannerContent,
    bannerContentDefaults,
    bannerContentFromAttrs,
} from '@gravity-ui/markdown-plugin-banner';

import {BlockToolbar, colorsButton} from '../../../../components/BlockToolbar';
import {runCommand} from '../../../../utils/commands';
import {setBannerContentAttrs} from '../../commands';

const {
    wBoldItemData,
    wHeadingListConfig,
    wItalicItemData,
    wLinkItemData,
    wMarkedItemData,
    wMonospaceItemData,
    wStrikethroughItemData,
    wUnderlineItemData,
    wTextItemData,
    wHeading1ItemData,
    wHeading2ItemData,
    wHeading3ItemData,
    wHeading4ItemData,
    wHeading5ItemData,
    wHeading6ItemData,
} = wysiwygToolbarConfigs;

// Heading actions are not declared in WysiwygEditor.Actions.
type ActionName = string;

// As in the selection menu of the editor, without heading folding:
// the heading list, the text marks, then the color and the link.
// Each button goes with the action it calls.
const headingItems: [typeof wTextItemData, ActionName][] = [
    [wTextItemData, 'toParagraph'],
    [wHeading1ItemData, 'toH1'],
    [wHeading2ItemData, 'toH2'],
    [wHeading3ItemData, 'toH3'],
    [wHeading4ItemData, 'toH4'],
    [wHeading5ItemData, 'toH5'],
    [wHeading6ItemData, 'toH6'],
];
const markItems: [WToolbarGroupItemData, ActionName][] = [
    [wBoldItemData, 'bold'],
    [wItalicItemData, 'italic'],
    [wUnderlineItemData, 'underline'],
    [wStrikethroughItemData, 'strike'],
    [wMonospaceItemData, 'mono'],
    [wMarkedItemData, 'mark'],
];
const linkItems: [WToolbarGroupItemData, ActionName][] = [[wLinkItemData, 'addLink']];

type BannerContentToolbarProps = BannerContent & {
    view: EditorView;
    actions: ActionStorage;
    pos: number;
};

export function BannerContentToolbar({view, actions, pos, color}: BannerContentToolbarProps) {
    // Skip the buttons whose actions the editor preset does not have.
    const available = <T,>(items: [T, ActionName][]) =>
        items.filter(([, name]) => name in actions.actions).map(([item]) => item);
    const headings = available(headingItems);

    const setColor = (value: string) => {
        const next = bannerContentFromAttrs((name) => (name === 'data-color' ? value : null));
        runCommand(view, setBannerContentAttrs(pos, next));
    };

    const groups: WToolbarGroupData[] = [
        headings.length
            ? [
                  {
                      ...wHeadingListConfig,
                      id: 'banner-content-heading',
                      type: ToolbarDataType.ListButton,
                      data: headings,
                  },
              ]
            : [],
        available(markItems),
        [
            colorsButton({
                id: 'banner-content-color',
                current: color === bannerContentDefaults.color ? undefined : color,
                onSelect: setColor,
            }),
            ...available(linkItems),
        ],
    ];
    const data: WToolbarData = groups.filter((group) => group.length > 0);

    return (
        <BlockToolbar view={view} editor={actions} qa="g-md-toolbar-banner-content" data={data} />
    );
}
