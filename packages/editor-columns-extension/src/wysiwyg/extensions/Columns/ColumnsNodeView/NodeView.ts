import {cn} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {NodeView, ViewMutationRecord} from '@gravity-ui/markdown-editor/pm/view';
import {columnsAttrs} from '@gravity-ui/markdown-plugin-columns';

import {syncDomAttrs} from '../../../utils/nodeview';

import './NodeView.scss';

const b = cn('columns-nodeview');

export class WColumnsNodeView implements NodeView {
    readonly dom: HTMLElement;
    readonly contentDOM: HTMLElement;
    private node: Node;
    private attrs: Record<string, string> = {};

    constructor(node: Node) {
        this.node = node;
        this.dom = this.contentDOM = document.createElement('div');
        this.dom.classList.add(b());
        this.renderAttrs();
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.renderAttrs();
        return true;
    }

    // The resizer of a column sets the grid sizes on the section.
    ignoreMutation(mutation: ViewMutationRecord) {
        return mutation.type === 'attributes' && mutation.target === this.dom;
    }

    private renderAttrs() {
        const attrs = columnsAttrs(
            this.node.attrs,
            this.node.children.map((item) => item.attrs),
        );
        syncDomAttrs(this.dom, this.attrs, attrs);
        this.attrs = attrs;
    }
}
