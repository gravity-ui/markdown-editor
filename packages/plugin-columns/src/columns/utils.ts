import type {ContainerDirectiveParams} from '@diplodoc/directive';
import type StateBlock from 'markdown-it/lib/rules_block/state_block';
import type Token from 'markdown-it/lib/token';

import {includes, valuesOtherThan} from '../utils';

import {
    type ColumnsItemStyle,
    type ColumnsSection,
    columnsBgColors,
    columnsDefaults,
    columnsItemDefaults,
    columnsItemTokenName,
    columnsItemVAligns,
    columnsMaxCount,
} from './const';

const WIDTH = /^[1-9]\d?$/;

const itemOpenTokenName = `${columnsItemTokenName}_open`;
const itemCloseTokenName = `${columnsItemTokenName}_close`;

export const isBareContainer = ({inlineContent, dests, contentTitle}: ContainerDirectiveParams) =>
    !inlineContent && !dests && !contentTitle;

/** The number of grid tracks: 15 for five columns, 12 otherwise. */
export const columnsGrid = (count: number) => (count === columnsMaxCount ? 15 : 12);

export function columnsEvenWidths(count: number): number[] {
    const grid = columnsGrid(count);
    const base = Math.max(Math.floor(grid / count), 1);
    const extra = Math.max(grid - base * count, 0);
    return Array.from({length: count}, (_, index) => base + (index < extra ? 1 : 0));
}

export function columnsWidth(value: unknown): number | null {
    const width =
        typeof value === 'number' ? value : WIDTH.test(String(value)) ? Number(value) : NaN;
    return Number.isInteger(width) && width >= 1 && width <= columnsGrid(columnsMaxCount)
        ? width
        : null;
}

/** Widths that fill the grid exactly; otherwise the even widths. */
export function columnsWidths(values: readonly unknown[]): number[] {
    const widths = values.map(columnsWidth);
    const sum = widths.reduce<number>((total, width) => total + (width ?? NaN), 0);
    return sum === columnsGrid(values.length)
        ? (widths as number[])
        : columnsEvenWidths(values.length);
}

export const isEvenWidths = (widths: readonly number[]) =>
    columnsEvenWidths(widths.length).every((width, index) => width === widths[index]);

export function columnsSection(attrs: {'bg-color'?: unknown}): ColumnsSection {
    const color = attrs['bg-color'];
    return {'bg-color': includes(columnsBgColors, color) ? color : columnsDefaults['bg-color']};
}

export function columnsSectionValues(attrs: {'bg-color'?: unknown}): Record<string, string> {
    return valuesOtherThan(columnsSection(attrs), columnsDefaults);
}

export function columnsItemStyle(attrs: {
    'bg-color'?: unknown;
    valign?: unknown;
}): ColumnsItemStyle {
    const {'bg-color': color, valign} = attrs;
    return {
        'bg-color': includes(columnsBgColors, color) ? color : columnsItemDefaults['bg-color'],
        valign: includes(columnsItemVAligns, valign) ? valign : columnsItemDefaults.valign,
    };
}

export function columnsItemStyleValues(attrs: {
    'bg-color'?: unknown;
    valign?: unknown;
}): Record<string, string> {
    return valuesOtherThan(columnsItemStyle(attrs), columnsItemDefaults);
}

/** Blocks between the columns of a section go into columns of their own. */
export function wrapLooseContent(state: StateBlock, start: number, level: number): Token[] {
    const tokens = state.tokens.splice(start);
    const items: Token[] = [];
    let loose: Token[] = [];
    let inItem = false;
    const flush = () => {
        if (!loose.length) return;
        const open = new state.Token(itemOpenTokenName, 'div', 1);
        const close = new state.Token(itemCloseTokenName, 'div', -1);
        open.block = close.block = true;
        open.level = close.level = level;
        open.map = loose[0].map;
        loose.forEach((token) => {
            token.level += 1;
        });
        state.tokens.push(open, ...loose, close);
        items.push(open);
        loose = [];
    };
    for (const token of tokens) {
        if (token.level === level && token.type === itemOpenTokenName) {
            flush();
            items.push(token);
            inItem = true;
        } else if (token.level === level && token.type === itemCloseTokenName) {
            inItem = false;
        } else if (!inItem) {
            loose.push(token);
            continue;
        }
        state.tokens.push(token);
    }
    flush();
    return items;
}
