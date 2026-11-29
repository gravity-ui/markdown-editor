export const columnsClassName = 'g-md-columns-plugin';
export const columnsTokenName = 'g_md_columns';

export const columnsItemClassName = 'g-md-columns-item-plugin';
export const columnsItemTokenName = 'g_md_columns_item';

export const columnsMinCount = 1;
export const columnsMaxCount = 5;

export const columnsBgColorFamilies = ['green', 'yellow', 'blue', 'red', 'violet'] as const;
export const columnsBgColorShades = ['light', 'medium', 'heavy'] as const;
export type ColumnsBgColorFamily = (typeof columnsBgColorFamilies)[number];
export type ColumnsBgColorShade = (typeof columnsBgColorShades)[number];
export type ColumnsBgColor =
    | 'gray-light'
    | 'gray-heavy'
    | `${ColumnsBgColorFamily}-${ColumnsBgColorShade}`;

export const columnsBgColors: readonly ColumnsBgColor[] = [
    'gray-light',
    'gray-heavy',
    ...columnsBgColorShades.flatMap((shade) =>
        columnsBgColorFamilies.map((family) => `${family}-${shade}` as const),
    ),
];

export type ColumnsSection = {'bg-color': ColumnsBgColor | null};

export const columnsDefaults: Readonly<ColumnsSection> = {'bg-color': null};

export const columnsItemVAligns = ['top', 'middle', 'bottom'] as const;
export type ColumnsItemVAlign = (typeof columnsItemVAligns)[number];

export type ColumnsItemStyle = {'bg-color': ColumnsBgColor | null; valign: ColumnsItemVAlign};

export const columnsItemDefaults: Readonly<ColumnsItemStyle> = {'bg-color': null, valign: 'top'};
