import type {ValueOf} from 'src/common/utils/helpers';

export const YfmTableNode = {
    Table: 'yfm_table',
    Body: 'yfm_tbody',
    Row: 'yfm_tr',
    Cell: 'yfm_td',
} as const;

export type YfmTableNode = ValueOf<typeof YfmTableNode>;

export const YfmTableAttr = {
    Colspan: 'colspan',
    Rowspan: 'rowspan',
    CellBg: 'data-bg',
    /**
     * Reads alignment from older ProseMirror documents.
     * @deprecated Use CellHAlign and CellVAlign. This attribute will be removed in v17.
     */
    CellAlign: 'data-cell-align',
    CellHAlign: 'data-halign',
    CellVAlign: 'data-valign',
    HeaderRows: 'data-header-rows',
} as const;

export type YfmTableAttr = ValueOf<typeof YfmTableAttr>;

export const DEFAULT_CELL_PLACEHOLDER = 'Table cell';
export const CELL_HORIZONTAL_ALIGNMENTS = ['start', 'center', 'end'] as const;
export const CELL_VERTICAL_ALIGNMENTS = ['top', 'center', 'bottom'] as const;
/** @deprecated Use CELL_HORIZONTAL_ALIGNMENTS and CELL_VERTICAL_ALIGNMENTS. Will be removed in v17. */
export const CELL_ALIGNMENTS = [
    'cell-align-top-left',
    'cell-align-top-center',
    'cell-align-top-right',
    'cell-align-center',
    'cell-align-bottom-left',
    'cell-align-bottom-center',
    'cell-align-bottom-right',
] as const;

/** @deprecated Use the horizontal and vertical alignment values. Removed in v17. */
export type CellAlignment = (typeof CELL_ALIGNMENTS)[number];

export const CELL_BACKGROUNDS = [
    'yellow-light',
    'red-light',
    'purple-light',
    'blue-light',
    'green-light',
    'grey',
    'yellow',
    'red',
    'purple',
    'blue',
    'green',
] as const;

export type CellBackground = (typeof CELL_BACKGROUNDS)[number];

export const CSS_BACKGROUND_ALIASES: ReadonlyMap<string, CellBackground> = new Map([
    ['gray', 'grey'],
    ['rgb(128, 128, 128)', 'grey'],
    ['rgb(255, 255, 0)', 'yellow'],
    ['rgb(255, 0, 0)', 'red'],
    ['rgb(128, 0, 128)', 'purple'],
    ['rgb(0, 0, 255)', 'blue'],
    ['rgb(0, 128, 0)', 'green'],
]);
