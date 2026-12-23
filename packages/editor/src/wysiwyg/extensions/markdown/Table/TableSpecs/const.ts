import type {ValueOf} from 'src/common/utils/helpers';

export const TableNode = {
    Table: 'table',
    Head: 'thead',
    Body: 'tbody',
    Row: 'tr',
    HeaderCell: 'th',
    DataCell: 'td',
} as const;

export type TableNode = ValueOf<typeof TableNode>;

export const TableAttrs = {
    CellAlign: 'cell-align',
    Line: 'data-line',
} as const;

export type TableAttrs = ValueOf<typeof TableAttrs>;

export const CellAlign = {
    Left: 'left',
    Center: 'center',
    Right: 'right',
} as const;

export type CellAlign = ValueOf<typeof CellAlign>;
