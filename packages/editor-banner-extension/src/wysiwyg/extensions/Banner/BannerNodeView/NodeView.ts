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
    }

    private clampText() {
        this.clearClamp();
        const text =
            this.dom.querySelector<HTMLElement>(`:scope > .${bannerContentClassName}`) ??
            this.dom.querySelector<HTMLElement>(`:scope > .${bannerTitleClassName}`);
        if (!text) return;

        const {style} = this.dom;
        const available = text.clientHeight;
        if (!available || text.scrollHeight <= available) return;

        // Let the browser place the ellipsis. Measure the actual blocks, including heading
        // heights and paragraph margins, instead of assuming a uniform line height.
        style.setProperty('--_--text-height', 'max-content');
        let low = 1;
        let high = 2;
        const fits = (lines: number) => {
            style.setProperty('--_--lines', String(lines));
            return text.offsetHeight <= available;
        };
        while (high < available && fits(high)) {
            low = high;
            high *= 2;
        }
        while (low + 1 < high) {
            const mid = Math.floor((low + high) / 2);
            if (fits(mid)) low = mid;
            else high = mid;
        }
        style.setProperty('--_--lines', String(low));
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
