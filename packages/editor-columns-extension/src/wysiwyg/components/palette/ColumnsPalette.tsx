import type {CSSProperties} from 'react';

import {cn} from '@gravity-ui/markdown-editor';
import {
    type ColumnsBgColor,
    type ColumnsBgColorFamily,
    type ColumnsBgColorShade,
    columnsBgColorFamilies,
    columnsBgColorShades,
} from '@gravity-ui/markdown-plugin-columns';

import {i18n} from '../../../i18n';

import './ColumnsPalette.scss';

const b = cn('columns-palette');

const grays = [null, 'gray-light', 'gray-heavy'] as const;

/** A row per shade: the gray option first, then the families. */
const paletteColors: readonly (ColumnsBgColor | null)[] = columnsBgColorShades.flatMap(
    (shade, row) => [
        grays[row],
        ...columnsBgColorFamilies.map((family) => `${family}-${shade}` as const),
    ],
);

const paletteStyle = {
    '--g-md-columns-palette-columns': columnsBgColorFamilies.length + 1,
} as CSSProperties;

type ColumnsPaletteProps = {
    value: ColumnsBgColor | null;
    onSelect: (color: ColumnsBgColor | null) => void;
};

export function ColumnsPalette({value, onSelect}: ColumnsPaletteProps) {
    return (
        <div className={b()} style={paletteStyle} role="radiogroup" aria-label={i18n('bg-color')}>
            {paletteColors.map((color) => {
                const label = bgColorLabel(color);
                const checked = color === value;
                return (
                    <button
                        key={color ?? 'none'}
                        type="button"
                        role="radio"
                        className={b('swatch', {none: !color, selected: checked})}
                        style={
                            color
                                ? {backgroundColor: `var(--g-md-columns-plugin-bg-color-${color})`}
                                : undefined
                        }
                        title={label}
                        aria-label={label}
                        aria-checked={checked}
                        onClick={() => onSelect(color)}
                    />
                );
            })}
        </div>
    );
}

function bgColorLabel(color: ColumnsBgColor | null) {
    if (!color) return i18n('no-color');
    if (color === 'gray-light' || color === 'gray-heavy') return i18n(`color-${color}`);
    const [family, shade] = color.split('-') as [ColumnsBgColorFamily, ColumnsBgColorShade];
    return i18n(`shade-${shade}`, {color: i18n(`color-${family}`)});
}
