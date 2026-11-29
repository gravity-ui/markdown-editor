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

    const handleLeave = () => setHovered(undefined);

    return (
        <div className={b()} onMouseLeave={handleLeave}>
            <div className={b('bars')} role="radiogroup" aria-label={i18n('count')}>
                {counts.map((count) => (
                    <Bar
                        key={count}
                        count={count}
                        lit={count <= shown}
                        checked={count === current}
                        onHover={setHovered}
                        onSelect={onSelect}
                    />
                ))}
            </div>
            <Text variant="caption-2" color="secondary">
                {countLabel(shown)}
            </Text>
        </div>
    );
}

type BarProps = {
    count: ColumnsCount;
    lit: boolean;
    checked: boolean;
    onHover: (count: ColumnsCount) => void;
    onSelect: (count: number) => void;
};

function Bar({count, lit, checked, onHover, onSelect}: BarProps) {
    const handleHover = () => onHover(count);
    const handleClick = () => onSelect(count);
    return (
        <button
            type="button"
            role="radio"
            className={b('bar', {lit})}
            aria-label={countLabel(count)}
            aria-checked={checked}
            onMouseEnter={handleHover}
            onFocus={handleHover}
            onClick={handleClick}
        />
    );
}
