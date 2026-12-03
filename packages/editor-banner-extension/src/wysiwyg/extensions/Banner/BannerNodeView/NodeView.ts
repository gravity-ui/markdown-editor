import {cn} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import type {NodeView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    bannerBodyClassName,
    bannerLayoutClassName,
    bannerRender,
} from '@gravity-ui/markdown-plugin-banner';

import {syncDomAttrs} from '../../../utils/nodeview';

import './NodeView.scss';

const b = cn('banner-nodeview');

export class WBannerNodeView implements NodeView {
    readonly dom: HTMLElement;
    readonly contentDOM: HTMLElement;
    private readonly banner: HTMLElement;
    private node: Node;
    private attrs: Record<string, string> = {};

    constructor(node: Node) {
        this.node = node;
        this.dom = document.createElement('div');
        this.banner = document.createElement('div');
        this.contentDOM = document.createElement('div');
        this.dom.className = bannerLayoutClassName;
        this.contentDOM.className = bannerBodyClassName;
        this.banner.append(this.contentDOM);
        this.dom.append(this.banner);
        this.renderAttrs();
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        const attrsChanged = !node.sameMarkup(this.node);
        this.node = node;
        if (attrsChanged) this.renderAttrs();
        return true;
    }

    selectNode() {
        this.banner.classList.add('ProseMirror-selectednode');
    }

    deselectNode() {
        this.banner.classList.remove('ProseMirror-selectednode');
    }

    private renderAttrs() {
        const {className, backgroundImage, data} = bannerRender(this.node.attrs);
        const attrs = {class: `${className} ${b()}`, ...data};
        syncDomAttrs(this.banner, this.attrs, attrs);
        this.attrs = attrs;
        this.banner.style.backgroundImage = backgroundImage ?? '';
    }
}
