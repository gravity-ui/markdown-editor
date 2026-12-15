import {cn} from '@gravity-ui/markdown-editor/common/utils';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {NodeView, ViewMutationRecord} from '@gravity-ui/markdown-editor/pm/view';
import {
    bannerContentClassName,
    bannerRender,
    bannerTitleClassName,
} from '@gravity-ui/markdown-plugin-banner';

import {syncDomAttrs} from '../../../utils/nodeview';

import './NodeView.scss';

const b = cn('banner-nodeview');

export class WBannerNodeView implements NodeView {
    readonly dom: HTMLElement;
    readonly contentDOM: HTMLElement;
    private node: Node;
    private attrs: Record<string, string> = {};
    private observer?: ResizeObserver;

    constructor(node: Node) {
        this.node = node;
        this.dom = this.contentDOM = document.createElement('div');
        this.dom.classList.add(b());
        this.renderAttrs();
        this.observeContent();
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        const attrsChanged = !node.sameMarkup(this.node);
        this.node = node;
        if (attrsChanged) this.renderAttrs();
        this.observeContent();
        return true;
    }

    destroy() {
        this.observer?.disconnect();
    }

    ignoreMutation(mutation: ViewMutationRecord) {
        return (
            mutation.type === 'attributes' &&
            mutation.target === this.dom &&
            mutation.attributeName === 'style'
        );
    }

    private observeContent() {
        this.observer?.disconnect();
        if (this.node.attrs.height === 'auto' || typeof ResizeObserver === 'undefined') {
            this.clearClamp();
            return;
        }
        this.observer ??= new ResizeObserver(() => this.clampText());
        // Text edits can change the last visible line without resizing the banner.
        this.observer.observe(this.dom);
    }

    private clearClamp() {
        this.dom.style.removeProperty('--_--lines');
        this.dom.style.removeProperty('--_--text-height');
        this.dom.style.removeProperty('--_--title-clip');
        this.dom.style.removeProperty('--_--content-clip');
    }

    private clampText() {
        const {style} = this.dom;
        const previousLines = Number(style.getPropertyValue('--_--lines'));
        this.clearClamp();
        const title = this.dom.querySelector<HTMLElement>(`:scope > .${bannerTitleClassName}`);
        const content = this.dom.querySelector<HTMLElement>(`:scope > .${bannerContentClassName}`);
        if (content && title && title.scrollWidth > title.clientWidth) {
            style.setProperty('--_--title-clip', ellipsisClip(title));
        }
        const text = content ?? title;
        if (!text) return;

        const available = text.clientHeight;
        if (!available || text.scrollHeight <= available) return;

        // Let the browser place the ellipsis. Measure the actual blocks, including heading
        // heights and paragraph margins, instead of assuming a uniform line height.
        style.setProperty('--_--text-height', 'max-content');
        let low = 1;
        let high = Math.max(2, previousLines + 1);
        const fits = (lines: number) => {
            style.setProperty('--_--lines', String(lines));
            return text.offsetHeight <= available;
        };
        while (high < available && fits(high)) {
            low = high;
            high *= 2;
        }
        if (previousLines > low) {
            if (fits(previousLines)) low = previousLines;
            else high = previousLines;
        }
        while (low + 1 < high) {
            const mid = Math.floor((low + high) / 2);
            if (fits(mid)) low = mid;
            else high = mid;
        }
        style.setProperty('--_--lines', String(low));
        style.setProperty(content ? '--_--content-clip' : '--_--title-clip', ellipsisClip(text));
    }

    // Only `background-image` is written, so the styles of node decorations stay.
    private renderAttrs() {
        const {className, backgroundImage, data} = bannerRender(this.node.attrs);
        const attrs = {class: className, ...data};
        syncDomAttrs(this.dom, this.attrs, attrs);
        this.attrs = attrs;
        this.dom.style.backgroundImage = backgroundImage ?? '';
    }
}

// Truncation adds a native ellipsis after any punctuation already on the last line.
function ellipsisClip(text: HTMLElement) {
    const box = text.getBoundingClientRect();
    const doc = text.ownerDocument;
    const range = doc.createRange();
    const visible = lastVisibleText(text, range, box.bottom);
    if (!visible) return '';
    const {node: last, line} = visible;
    const rtl = getComputedStyle(text).direction === 'rtl';
    const edge = rtl ? 'left' : 'right';
    for (const match of last.data.matchAll(/[.…]+\s*/g)) {
        range.setStart(last, match.index);
        range.setEnd(last, match.index + match[0].length);
        const rects = Array.from(range.getClientRects());
        if (rects[0]?.top >= box.bottom) break;
        if (!rects.some((r) => r.top === line.top && r[edge] === line[edge])) continue;

        const periods = match[0].match(/^\.{1,3}/)?.[0].length ?? 0;
        range.setEnd(last, match.index + (periods || 1));
        let x = range.getBoundingClientRect()[edge] - box.left;
        if (periods === 1 || periods === 2) {
            const font = getComputedStyle(last.parentElement ?? text);
            const context = doc.createElement('canvas').getContext('2d');
            if (!context) return '';
            context.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
            const width = (context.measureText('…').width * (3 - periods)) / 3;
            x += rtl ? -width : width;
        }
        const y = line.top - box.top;
        const start = rtl ? '100%' : '0';
        const end = rtl ? '0' : '100%';
        return `polygon(${start} 0, ${end} 0, ${end} ${y}px, ${x}px ${y}px, ${x}px 100%, ${start} 100%)`;
    }
    return '';
}

function lastVisibleText(text: HTMLElement, range: Range, bottom: number) {
    const walker = text.ownerDocument.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    let last: {node: Text; line: DOMRect} | undefined;
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        range.selectNodeContents(node);
        for (const line of Array.from(range.getClientRects())) {
            if (line.top >= bottom) return last;
            if (line.width) last = {node, line};
        }
    }
    return last;
}
