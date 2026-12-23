import type {ValueOf} from '../utils/helpers';

export const Colors = {
    Gray: 'gray',
    Yellow: 'yellow',
    Orange: 'orange',
    Red: 'red',
    Green: 'green',
    Blue: 'blue',
    Violet: 'violet',
} as const;

export type Colors = ValueOf<typeof Colors>;
