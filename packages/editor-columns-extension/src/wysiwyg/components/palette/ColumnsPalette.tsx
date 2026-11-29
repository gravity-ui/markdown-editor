import type {CSSProperties} from 'react';

import {cn} from '@gravity-ui/markdown-editor';
import type {ColumnsBgColor} from '@gravity-ui/markdown-plugin-columns';

import {i18n} from '../../../i18n';

import {bgColorLabel, paletteColors, paletteColumns} from './utils';

import './ColumnsPalette.scss';

const b = cn('columns-palette');

const paletteStyle = {'--g-md-columns-palette-columns': paletteColumns} as CSSProperties;

type ColumnsPaletteProps = {
    value: ColumnsBgColor | null;
    onSelect: (color: ColumnsBgColor | null) => void;
};

export function ColumnsPalette({value, onSelect}: ColumnsPaletteProps) {
    return (
        <div className={b()} style={paletteStyle} role="radiogroup" aria-label={i18n('bg-color')}>
            {paletteColors.map((color) => (
                <Swatch
                    key={color ?? 'none'}
                    color={color}
                    checked={color === value}
                    onSelect={onSelect}
                />
            ))}
        </div>
    );
}

type SwatchProps = {
    color: ColumnsBgColor | null;
    checked: boolean;
    onSelect: (color: ColumnsBgColor | null) => void;
};

function Swatch({color, checked, onSelect}: SwatchProps) {
    const label = bgColorLabel(color);
    const style = color
        ? {backgroundColor: `var(--g-md-columns-plugin-bg-color-${color})`}
        : undefined;
    const handleClick = () => onSelect(color);
    return (
        <button
            type="button"
            role="radio"
            className={b('swatch', {none: !color, selected: checked})}
            style={style}
            title={label}
            aria-label={label}
            aria-checked={checked}
            onClick={handleClick}
        />
    );
}
