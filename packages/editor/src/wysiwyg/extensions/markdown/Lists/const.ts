import type {ValueOf} from 'src/common/utils/helpers';

export {ListNode} from './ListsSpecs';

export const ListAction = {
    ToBulletList: 'toBulletList',
    ToOrderedList: 'toOrderedList',
    SinkListItem: 'sinkListItem',
    LiftListItem: 'liftListItem',
} as const;

export type ListAction = ValueOf<typeof ListAction>;
