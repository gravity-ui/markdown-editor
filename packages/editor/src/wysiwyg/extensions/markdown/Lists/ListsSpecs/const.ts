import type {ValueOf} from 'src/common/utils/helpers';

export const ListNode = {
    ListItem: 'list_item',
    BulletList: 'bullet_list',
    OrderedList: 'ordered_list',
} as const;

export type ListNode = ValueOf<typeof ListNode>;

export const ListsAttr = {
    Tight: 'tight',
    /** used in ordered list only */
    Order: 'order',
    Markup: 'markup',
    Line: 'data-line',
} as const;

export type ListsAttr = ValueOf<typeof ListsAttr>;

export const Markup = {
    bullet: {
        values: ['-', '+', '*'],
        default: '*',
    },
    ordered: {
        values: ['.', ')'],
        default: '.',
    },
};
