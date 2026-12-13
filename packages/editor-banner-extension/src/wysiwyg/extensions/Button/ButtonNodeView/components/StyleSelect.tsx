import {type MouseEvent, type Ref, useEffect, useRef, useState} from 'react';

import {ChevronDown, Text as TextIcon} from '@gravity-ui/icons';
import {cn} from '@gravity-ui/markdown-editor/common/utils';
import {
    type ButtonColor,
    type ButtonView,
    buttonAttrs,
    buttonViewColors,
} from '@gravity-ui/markdown-plugin-banner';
import {Icon, Popup, Select, type SelectOptionProps} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';

import './StyleSelect.scss';

const b = cn('button-style');

const ROW_HEIGHT = 28;
const LIST_WIDTH = 158;
// The row ends 4px before the edge of the list.
const PREVIEW_OFFSET = 8;
const PREVIEW_DELAY = 100;

type Style = {view: ButtonView; color: ButtonColor};
type Preview = {style: Style; row: Element};

const styleValue = ({view, color}: Style) => `${view}/${color}`;
const buttonClass = (style: Style) => buttonAttrs(style).class;

const styleName = ({view, color}: Style) =>
    `${i18n(`button-view-${view}`)}, ${i18n(`button-color-${color}`)}`;

const views = Object.keys(buttonViewColors) as ButtonView[];
const styles = views.flatMap((view) => buttonViewColors[view].map((color) => ({view, color})));

function Swatch({style, size}: {style: Style; size: 'm' | 'l'}) {
    return (
        <span
            className={`${b('swatch', {size, view: style.view})} ${buttonClass(style)}`}
            aria-hidden
        >
            {style.view === 'flat' && <Icon data={TextIcon} size={16} />}
        </span>
    );
}

type StyleSelectProps = {
    style: Style;
    onUpdate: (style: Style) => void;
};

export function StyleSelect({style, onUpdate}: StyleSelectProps) {
    const [open, setOpen] = useState(false);
    const [preview, setPreview] = useState<Preview | null>(null);
    const hoveredRow = useRef<Element | null>(null);
    const previewTimer = useRef<number>();
    const hoverRow = (next: Preview | null) => {
        if (next?.row === hoveredRow.current) return;
        hoveredRow.current = next?.row ?? null;
        window.clearTimeout(previewTimer.current);
        if (next) {
            previewTimer.current = window.setTimeout(() => setPreview(next), PREVIEW_DELAY);
        } else {
            setPreview(null);
        }
    };
    useEffect(() => () => window.clearTimeout(previewTimer.current), []);
    const handleMouseOver = ({target}: MouseEvent) => {
        if (!open) return;
        const row = target instanceof Element ? target.closest('[role="option"]') : null;
        const value = row?.querySelector('[data-style]')?.getAttribute('data-style');
        const hovered = styles.find((item) => styleValue(item) === value);
        hoverRow(row && hovered ? {style: hovered, row} : null);
    };
    const handleMouseLeave = () => hoverRow(null);
    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) hoverRow(null);
    };
    const handleUpdate = ([value]: string[]) => {
        hoverRow(null);
        const next = styles.find((item) => styleValue(item) === value);
        if (next) onUpdate(next);
    };
    const options = views.map((view) => ({
        label: i18n(`button-group-${view}`),
        options: buttonViewColors[view].map(
            (color): SelectOptionProps<Style> => ({
                value: styleValue({view, color}),
                data: {view, color},
            }),
        ),
    }));
    return (
        <div
            className={b()}
            onMouseLeave={handleMouseLeave}
            // Mouse events of the list reach this element through the React tree.
            // eslint-disable-next-line jsx-a11y/mouse-events-have-key-events -- The preview repeats the swatch of the row.
            onMouseOver={handleMouseOver}
        >
            <Select<Style>
                className={b('select')}
                open={open}
                size="l"
                aria-label={i18n('button-style')}
                value={[styleValue(style)]}
                options={options}
                popupWidth={LIST_WIDTH}
                popupPlacement={['right-start']}
                popupClassName={b('list')}
                getOptionHeight={() => ROW_HEIGHT}
                getOptionGroupHeight={() => ROW_HEIGHT}
                renderControl={({ref, triggerProps}) => (
                    <button
                        ref={ref as Ref<HTMLButtonElement>}
                        className={b('control')}
                        {...triggerProps}
                        aria-label={`${i18n('button-style')}: ${styleName(style)}`}
                        type="button"
                    >
                        <Swatch style={style} size="l" />
                        <span className={b('value')}>{i18n(`button-view-${style.view}`)}</span>
                        <Icon className={b('chevron')} data={ChevronDown} size={16} />
                    </button>
                )}
                renderOptionGroup={({label}) => <div className={b('group')}>{label}</div>}
                renderOption={({data = style}) => (
                    <div className={b('option')} data-style={styleValue(data)}>
                        <Swatch style={data} size="m" />
                        {/* Each view has an option of the same color; the view completes its name. */}
                        <span className={b('option-view')}>
                            {`${i18n(`button-view-${data.view}`)}, `}
                        </span>
                        {i18n(`button-color-${data.color}`)}
                    </div>
                )}
                onOpenChange={handleOpenChange}
                onUpdate={handleUpdate}
            />
            {open && preview && (
                <Popup
                    className={b('preview-popup')}
                    open
                    anchorElement={preview.row}
                    placement="right"
                    offset={PREVIEW_OFFSET}
                >
                    <div className={b('preview-frame')}>
                        <div className={b('preview')} data-qa="button-style-preview">
                            <span className={buttonClass(preview.style)}>
                                {i18n('button-placeholder')}
                            </span>
                        </div>
                    </div>
                </Popup>
            )}
        </div>
    );
}
