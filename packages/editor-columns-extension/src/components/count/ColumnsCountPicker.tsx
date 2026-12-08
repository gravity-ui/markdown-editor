import {useState} from 'react';

import {cn} from '@gravity-ui/markdown-editor';
import {columnsMaxCount} from '@gravity-ui/markdown-plugin-columns';
import {Text} from '@gravity-ui/uikit';

import {i18n} from '../../i18n';

import './ColumnsCountPicker.scss';

const b = cn('columns-count-picker');

type ColumnsCount = 1 | 2 | 3 | 4 | 5;

const counts = Array.from({length: columnsMaxCount}, (_, index) => (index + 1) as ColumnsCount);

const countLabel = (count: ColumnsCount) => i18n(`count-${count}`);

type ColumnsCountPickerProps = {
    value?: number;
    onSelect: (count: number) => void;
};

export function ColumnsCountPicker({value, onSelect}: ColumnsCountPickerProps) {
    const [hovered, setHovered] = useState<ColumnsCount>();
    const current = value ? (Math.min(value, columnsMaxCount) as ColumnsCount) : undefined;
    const shown = hovered ?? current ?? 1;

    return (
        <div className={b()} onMouseLeave={() => setHovered(undefined)}>
            <div className={b('bars')} role="radiogroup" aria-label={i18n('count')}>
                {counts.map((count) => (
                    <button
                        key={count}
                        type="button"
                        role="radio"
                        className={b('bar', {lit: count <= shown})}
                        aria-label={countLabel(count)}
                        aria-checked={count === current}
                        onMouseEnter={() => setHovered(count)}
                        onFocus={() => setHovered(count)}
                        onClick={() => onSelect(count)}
                    />
                ))}
            </div>
            <Text variant="caption-2" color="secondary">
                {countLabel(shown)}
            </Text>
        </div>
    );
}
