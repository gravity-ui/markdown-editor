export const TableRole = {
    Table: 'table',
    Body: 'tableBody',
    Row: 'tableRow',
    Cell: 'tableCell',
} as const;

export type TableRole = (typeof TableRole)[keyof typeof TableRole];
