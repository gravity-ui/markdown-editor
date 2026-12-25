import type {ValueOf} from 'src/common/utils/helpers';

export const DeflistNode = {
    List: 'dl',
    Term: 'dt',
    Desc: 'dd',
} as const;

export type DeflistNode = ValueOf<typeof DeflistNode>;

export const DeflistAttr = {
    Line: 'data-line',
} as const;
