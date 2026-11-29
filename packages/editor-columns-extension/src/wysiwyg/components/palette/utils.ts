import {
    type ColumnsBgColor,
    type ColumnsBgColorFamily,
    type ColumnsBgColorShade,
    columnsBgColorFamilies,
    columnsBgColorShades,
} from '@gravity-ui/markdown-plugin-columns';

import {i18n} from '../../../i18n';

const grays = [null, 'gray-light', 'gray-heavy'] as const;

/** A row per shade: the gray option first, then the families. */
export const paletteColors: readonly (ColumnsBgColor | null)[] = columnsBgColorShades.flatMap(
    (shade, row) => [
        grays[row],
        ...columnsBgColorFamilies.map((family) => `${family}-${shade}` as const),
    ],
);

export const paletteColumns = columnsBgColorFamilies.length + 1;

export function bgColorLabel(color: ColumnsBgColor | null) {
    if (!color) return i18n('no-color');
    if (color === 'gray-light' || color === 'gray-heavy') return i18n(`color-${color}`);
    const [family, shade] = color.split('-') as [ColumnsBgColorFamily, ColumnsBgColorShade];
    return i18n(`shade-${shade}`, {color: i18n(`color-${family}`)});
}
