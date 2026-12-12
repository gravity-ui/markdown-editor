export const Colors = {
    Gray: 'gray',
    Yellow: 'yellow',
    Orange: 'orange',
    Red: 'red',
    Green: 'green',
    Blue: 'blue',
    Violet: 'violet',
} as const;

export type Colors = (typeof Colors)[keyof typeof Colors];
