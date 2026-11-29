import MarkdownIt from 'markdown-it';
import {describe, expect, it} from 'vitest';

import {columnsItemTokenName, columnsPlugin, columnsTokenName} from '../index';

import {columnsEvenWidths, columnsWidths, isEvenWidths} from './utils';

const md = new MarkdownIt().use(columnsPlugin);

const itemOpen = `${columnsItemTokenName}_open`;

const types = (markup: string) => md.parse(markup, {}).map((token) => token.type);

const widthsOf = (markup: string) =>
    md
        .parse(markup, {})
        .filter((token) => token.type === itemOpen)
        .map((token) => token.attrGet('data-width'));

describe('Columns widths', () => {
    it.each([
        [1, [12]],
        [2, [6, 6]],
        [3, [4, 4, 4]],
        [4, [3, 3, 3, 3]],
        [5, [3, 3, 3, 3, 3]],
        [7, [2, 2, 2, 2, 2, 1, 1]],
    ])('should split the grid evenly between %i columns', (count, widths) => {
        expect(columnsEvenWidths(count)).toEqual(widths);
        expect(isEvenWidths(widths)).toBe(true);
    });

    it('should keep widths that fill the grid', () => {
        expect(columnsWidths(['8', 4])).toEqual([8, 4]);
        expect(columnsWidths(['5', '2', '2', '3', '3'])).toEqual([5, 2, 2, 3, 3]);
    });

    it.each([[['8', '8']], [['8']], [['6', 'x']], [['0', '12']], [['6.5', '5.5']], [[' 6', '6']]])(
        'should use the even widths instead of %j',
        (values) => {
            expect(columnsWidths(values)).toEqual(columnsEvenWidths(values.length));
        },
    );
});

describe('Columns Markdown', () => {
    it('should render a section of columns on the grid', () => {
        const markup = [
            ':::columns{bg-color="blue-light"}',
            ':::columns-item{width="8" valign="middle" bg-color="gray-heavy"}',
            'First',
            ':::',
            ':::columns-item{width="4"}',
            'Second',
            ':::',
            ':::',
        ].join('\n');
        expect(md.render(markup)).toBe(
            '<div class="g-md-columns-plugin g-md-columns-plugin_grid_12 g-md-columns-plugin_fill_section g-md-columns-plugin_bg-color_blue-light" data-bg-color="blue-light">\n' +
                '<div class="g-md-columns-item-plugin g-md-columns-item-plugin_width_8 g-md-columns-item-plugin_bg-color_gray-heavy g-md-columns-item-plugin_valign_middle" data-width="8" data-bg-color="gray-heavy" data-valign="middle">\n' +
                '<p>First</p>\n' +
                '</div>\n' +
                '<div class="g-md-columns-item-plugin g-md-columns-item-plugin_width_4" data-width="4">\n' +
                '<p>Second</p>\n' +
                '</div>\n' +
                '</div>\n',
        );
    });

    it('should use the grid of 15 tracks for five columns', () => {
        const item = ':::columns-item\nText\n:::';
        const markup = `:::columns\n${Array(5).fill(item).join('\n')}\n:::`;
        expect(md.parse(markup, {})[0].attrGet('class')).toBe(
            'g-md-columns-plugin g-md-columns-plugin_grid_15 g-md-columns-plugin_fill_none',
        );
        expect(widthsOf(markup)).toEqual(['3', '3', '3', '3', '3']);
    });

    it.each([
        ['none', ':::columns\n:::columns-item\nA\n:::\n:::'],
        [
            'columns',
            ':::columns\n:::columns-item\nA\n:::\n:::columns-item{bg-color="blue-light"}\nB\n:::\n:::',
        ],
        ['section', ':::columns{bg-color="gray-light"}\n:::columns-item\nA\n:::\n:::'],
    ])('should mark the fill of a section as %s', (fill, markup) => {
        expect(md.parse(markup, {})[0].attrGet('class')).toContain(
            `g-md-columns-plugin_fill_${fill}`,
        );
    });

    it('should split the grid evenly when the widths do not fill it', () => {
        const markup =
            ':::columns\n:::columns-item{width="9"}\nA\n:::\n:::columns-item\nB\n:::\n:::';
        expect(widthsOf(markup)).toEqual(['6', '6']);
    });

    it('should drop unsupported values', () => {
        const markup =
            ':::columns{bg-color="pink" color="red"}\n:::columns-item{valign="left"}\nA\n:::\n:::';
        const [section, item] = md.parse(markup, {});
        expect(section.attrs).toEqual([
            [
                'class',
                'g-md-columns-plugin g-md-columns-plugin_grid_12 g-md-columns-plugin_fill_none',
            ],
        ]);
        expect(item.attrs).toEqual([
            ['class', 'g-md-columns-item-plugin g-md-columns-item-plugin_width_12'],
            ['data-width', '12'],
        ]);
    });

    it('should put blocks between the columns into columns of their own', () => {
        const markup = ':::columns\nLoose\n\n:::columns-item\nA\n:::\nTail\n:::';
        expect(types(markup)).toEqual([
            `${columnsTokenName}_open`,
            itemOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${columnsItemTokenName}_close`,
            itemOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${columnsItemTokenName}_close`,
            itemOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${columnsItemTokenName}_close`,
            `${columnsTokenName}_close`,
        ]);
        expect(widthsOf(markup)).toEqual(['4', '4', '4']);
        const tokens = md.parse(markup, {});
        expect(tokens.map((token) => token.level)).toEqual([
            0, 1, 2, 3, 2, 1, 1, 2, 3, 2, 1, 1, 2, 3, 2, 1, 0,
        ]);
    });

    it('should leave a column outside a section as text', () => {
        expect(types(':::columns-item\nA\n:::')).toEqual([
            'paragraph_open',
            'inline',
            'paragraph_close',
        ]);
    });

    it('should leave a section with an inline title as text', () => {
        expect(types(':::columns[Title]\nA\n:::')[0]).toBe('paragraph_open');
    });
});
