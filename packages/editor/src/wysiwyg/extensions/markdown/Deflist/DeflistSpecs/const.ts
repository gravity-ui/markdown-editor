export const DeflistNode = {
    List: 'dl',
    Term: 'dt',
    Desc: 'dd',
} as const;

export type DeflistNode = (typeof DeflistNode)[keyof typeof DeflistNode];

export const DeflistAttr = {
    Line: 'data-line',
} as const;
