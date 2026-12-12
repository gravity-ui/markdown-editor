export const TableNode = {
    Table: 'table',
    Head: 'thead',
    Body: 'tbody',
    Row: 'tr',
    HeaderCell: 'th',
    DataCell: 'td',
} as const;

export type TableNode = (typeof TableNode)[keyof typeof TableNode];

export const TableAttrs = {
    CellAlign: 'cell-align',
    Line: 'data-line',
} as const;

export type TableAttrs = (typeof TableAttrs)[keyof typeof TableAttrs];

export const CellAlign = {
    Left: 'left',
    Center: 'center',
    Right: 'right',
} as const;

export type CellAlign = (typeof CellAlign)[keyof typeof CellAlign];
