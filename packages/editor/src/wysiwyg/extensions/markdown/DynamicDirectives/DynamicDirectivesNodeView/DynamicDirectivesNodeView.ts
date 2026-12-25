import type {Node} from 'prosemirror-model';
import type {EditorView, NodeView} from 'prosemirror-view';

import type {DirectiveRegistry} from '../DirectiveRegistry';
import {directiveSourceAttr} from '../DynamicDirectivesSpecs/const';

export class DynamicDirectivesNodeView implements NodeView {
    readonly dom: HTMLElement;
    readonly destroy: () => void;

    constructor(
        node: Node,
        view: EditorView,
        getPos: () => number | undefined,
        registry: DirectiveRegistry,
    ) {
        this.dom = view.dom.ownerDocument.createElement(node.isInline ? 'span' : 'div');
        const source = node.attrs[directiveSourceAttr];
        this.destroy = registry.mount(this.dom, source, (next) => {
            const pos = getPos();
            if (
                pos === undefined ||
                !view.editable ||
                source === next ||
                !view.state.doc.nodeAt(pos)?.eq(node)
            ) {
                return;
            }
            view.dispatch(view.state.tr.setNodeAttribute(pos, directiveSourceAttr, next));
        });
    }

    ignoreMutation() {
        return true;
    }
}
