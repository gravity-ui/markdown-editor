import type {ValueOf} from 'src/common/utils/helpers';

export {headingNodeName, headingLevelAttr} from './HeadingSpecs';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export const HeadingAction = {
    ToH1: 'toH1',
    ToH2: 'toH2',
    ToH3: 'toH3',
    ToH4: 'toH4',
    ToH5: 'toH5',
    ToH6: 'toH6',
} as const;

export type HeadingAction = ValueOf<typeof HeadingAction>;
