import {cn} from '@gravity-ui/markdown-editor';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {columnsGrid} from '@gravity-ui/markdown-plugin-columns';

import {i18n} from '../../../../i18n';
import {setColumnsWidths} from '../commands';

const b = cn('columns-item-nodeview');

type GetPos = () => number | undefined;

type Drag = {
    pointerId: number;
    section: HTMLElement;
    next: HTMLElement;
    left: number;
    /** A grid track with its gap. */
    step: number;
    gap: number;
    /** The tracks of the column and the next one. */
    total: number;
    width: number;
};

/** The divider after a column: dragging it moves grid tracks between the column and the next one. */
export class ColumnsResizer {
    readonly dom: HTMLElement;
    private readonly hint: HTMLElement;
    private readonly view: EditorView;
    private readonly getPos: GetPos;
    private readonly column: HTMLElement;
    private drag: Drag | null = null;

    constructor(view: EditorView, getPos: GetPos, column: HTMLElement) {
        this.view = view;
        this.getPos = getPos;
        this.column = column;
        this.dom = document.createElement('div');
        this.dom.className = b('resizer');
        this.dom.contentEditable = 'false';
        this.dom.setAttribute('role', 'separator');
        this.dom.setAttribute('aria-orientation', 'vertical');
        this.dom.setAttribute('aria-label', i18n('resize'));
        this.hint = document.createElement('span');
        this.hint.className = b('hint');
        this.dom.append(this.hint);
        this.dom.addEventListener('pointerdown', this.handlePointerDown);
        this.dom.addEventListener('pointermove', this.handlePointerMove);
        this.dom.addEventListener('pointerup', this.handlePointerUp);
        this.dom.addEventListener('pointercancel', this.handlePointerUp);
    }

    destroy() {
        if (this.drag) this.stop(this.drag);
        this.dom.removeEventListener('pointerdown', this.handlePointerDown);
        this.dom.removeEventListener('pointermove', this.handlePointerMove);
        this.dom.removeEventListener('pointerup', this.handlePointerUp);
        this.dom.removeEventListener('pointercancel', this.handlePointerUp);
    }

    private handlePointerDown = (event: PointerEvent) => {
        const widths = this.widths();
        const section = this.column.parentElement;
        const next = this.column.nextElementSibling;
        if (event.button !== 0 || !widths || !section || !(next instanceof HTMLElement)) return;
        event.preventDefault();
        const {index, values} = widths;
        const style = getComputedStyle(section);
        const gap = parseFloat(style.columnGap) || 0;
        const content =
            section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const step = (content + gap) / columnsGrid(values.length);
        this.drag = {
            pointerId: event.pointerId,
            section,
            next,
            left: this.column.getBoundingClientRect().left,
            step,
            gap,
            total: values[index] + values[index + 1],
            width: values[index],
        };
        this.dom.setPointerCapture(event.pointerId);
        this.dom.className = b('resizer', {active: true});
        section.style.setProperty('--g-md-columns-nodeview-step', `${step}px`);
        section.style.setProperty('--g-md-columns-nodeview-track', `${step - gap}px`);
        this.preview(this.drag);
    };

    private handlePointerMove = (event: PointerEvent) => {
        const drag = this.drag;
        if (drag?.pointerId !== event.pointerId) return;
        const tracks = Math.round((event.clientX - drag.left + drag.gap / 2) / drag.step);
        const width = Math.min(Math.max(tracks, 1), drag.total - 1);
        if (width === drag.width) return;
        drag.width = width;
        this.preview(drag);
    };

    private handlePointerUp = (event: PointerEvent) => {
        const drag = this.drag;
        if (drag?.pointerId !== event.pointerId) return;
        this.stop(drag);
        const widths = this.widths();
        if (event.type !== 'pointerup' || !widths) return;
        const {index, values, sectionPos} = widths;
        if (values[index] + values[index + 1] !== drag.total) return;
        const next = values.slice();
        next[index] = drag.width;
        next[index + 1] = drag.total - drag.width;
        setColumnsWidths(sectionPos, next)(this.view.state, this.view.dispatch);
    };

    private widths() {
        const pos = this.getPos();
        if (pos === undefined) return null;
        const $pos = this.view.state.doc.resolve(pos);
        const index = $pos.index();
        if (index + 1 >= $pos.parent.childCount) return null;
        const values: number[] = $pos.parent.children.map((column) => column.attrs.width ?? 1);
        return {index, values, sectionPos: $pos.before()};
    }

    private preview({next, total, width}: Drag) {
        this.column.style.gridColumn = `span ${width}`;
        next.style.gridColumn = `span ${total - width}`;
        this.hint.textContent = `${width}/${total - width}`;
    }

    private stop({section, next}: Drag) {
        this.drag = null;
        this.dom.className = b('resizer');
        this.hint.textContent = '';
        this.column.style.removeProperty('grid-column');
        next.style.removeProperty('grid-column');
        section.style.removeProperty('--g-md-columns-nodeview-step');
        section.style.removeProperty('--g-md-columns-nodeview-track');
    }
}
