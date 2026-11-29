import {cn} from '@bem-react/classname';

import {type AttrGetter, dataAttrs} from '../utils';

import {
    type ColumnsBgColor,
    type ColumnsItemStyle,
    type ColumnsSection,
    columnsClassName,
    columnsItemClassName,
    columnsItemDefaults,
} from './const';
import {
    columnsGrid,
    columnsItemStyle,
    columnsItemStyleValues,
    columnsSection,
    columnsSectionValues,
    columnsWidth,
} from './utils';

const b = cn(columnsClassName);
const bItem = cn(columnsItemClassName);

type SectionAttrsInput = Partial<Record<keyof ColumnsSection, unknown>>;
type ItemAttrsInput = Partial<Record<keyof ColumnsItemStyle, unknown>>;

/** The filled part of a section decides the paddings of the section and its columns. */
function columnsFill(color: ColumnsBgColor | null, items: readonly ItemAttrsInput[]) {
    if (color) return 'section';
    return items.some((item) => columnsItemStyle(item)['bg-color']) ? 'columns' : 'none';
}

/** `items` are the attributes of the columns of the section. */
export function columnsAttrs(
    attrs: SectionAttrsInput,
    items: readonly ItemAttrsInput[],
): Record<string, string> {
    const {'bg-color': color} = columnsSection(attrs);
    return {
        class: b({
            grid: String(columnsGrid(items.length)),
            fill: columnsFill(color, items),
            'bg-color': color ?? undefined,
        }),
        ...dataAttrs(columnsSectionValues(attrs)),
    };
}

export function columnsFromAttrs(getAttr: AttrGetter): ColumnsSection {
    return columnsSection({'bg-color': getAttr('data-bg-color')});
}

/** `width` is the number of grid tracks the column spans. */
export function columnsItemAttrs(attrs: ItemAttrsInput, width: number): Record<string, string> {
    const {'bg-color': color, valign} = columnsItemStyle(attrs);
    return {
        class: bItem({
            width: String(width),
            'bg-color': color ?? undefined,
            valign: valign === columnsItemDefaults.valign ? undefined : valign,
        }),
        'data-width': String(width),
        ...dataAttrs(columnsItemStyleValues(attrs)),
    };
}

export function columnsItemFromAttrs(
    getAttr: AttrGetter,
): ColumnsItemStyle & {width: number | null} {
    return {
        ...columnsItemStyle({'bg-color': getAttr('data-bg-color'), valign: getAttr('data-valign')}),
        width: columnsWidth(getAttr('data-width')),
    };
}
