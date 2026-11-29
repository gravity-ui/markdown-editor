import {cn} from '@gravity-ui/markdown-editor/_/classname.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {Decoration, NodeView, ViewMutationRecord} from '@gravity-ui/markdown-editor/pm/view';
import {exampleAttrs} from '@gravity-ui/markdown-plugin-example';
import {createRoot} from 'react-dom/client';

import {ExampleLabel} from './components/ExampleLabel';

const b = cn('example-nodeview');

export class ExampleNodeView implements NodeView {
    readonly dom = document.createElement('div');
    readonly contentDOM = document.createElement('p');
    private readonly label = document.createElement('div');
    private readonly root = createRoot(this.label);
    private active?: boolean;

    private readonly type: Node['type'];

    constructor(node: Node, decorations: readonly Decoration[]) {
        this.type = node.type;
        this.dom.className = b();
        this.contentDOM.className = exampleAttrs.class;
        this.label.contentEditable = 'false';
        this.dom.append(this.label, this.contentDOM);
        this.update(node, decorations);
    }

    update(node: Node, decorations: readonly Decoration[]) {
        if (node.type !== this.type) return false;
        const active = decorations.some(({spec}) => spec.exampleActive);
        if (active !== this.active) {
            this.active = active;
            this.root.render(<ExampleLabel active={active} />);
        }
        return true;
    }

    ignoreMutation(mutation: ViewMutationRecord) {
        return this.label.contains(mutation.target);
    }

    destroy() {
        this.root.unmount();
    }
}
