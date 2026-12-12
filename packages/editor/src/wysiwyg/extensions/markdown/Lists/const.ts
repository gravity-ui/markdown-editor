export {ListNode} from './ListsSpecs';

export const ListAction = {
    ToBulletList: 'toBulletList',
    ToOrderedList: 'toOrderedList',
    SinkListItem: 'sinkListItem',
    LiftListItem: 'liftListItem',
} as const;

export type ListAction = (typeof ListAction)[keyof typeof ListAction];
