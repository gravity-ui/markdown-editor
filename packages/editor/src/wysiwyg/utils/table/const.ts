import type {ValueOf} from 'src/common/utils/helpers';

export const TableRole = {
    Table: 'table',
    Body: 'tableBody',
    Row: 'tableRow',
    Cell: 'tableCell',
} as const;

export type TableRole = ValueOf<typeof TableRole>;
