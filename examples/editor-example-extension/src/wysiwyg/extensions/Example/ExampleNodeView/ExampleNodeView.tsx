import type {RendererItem} from '@gravity-ui/markdown-editor/_/common/react-renderer/types.js';
import {cn} from '@gravity-ui/markdown-editor/_/common/utils/classname.js';
import {getReactRendererFromState} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/ReactRenderer/ReactRenderer.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {
    Decoration,
    EditorView,
    NodeView,
    ViewMutationRecord,
} from '@gravity-ui/markdown-editor/pm/view';
import {exampleAttrs} from '@gravity-ui/markdown-plugin-example';
import {createPortal} from 'react-dom';

import {ExampleLabel} from './components/ExampleLabel';

import './ExampleNodeView.scss';

const b = cn('example-nodeview');

export class ExampleNodeView implements NodeView {
    readonly dom = document.createElement('div');
    readonly contentDOM = document.createElement('div');
    private readonly label = document.createElement('div');
    private readonly item: RendererItem;
    private active: boolean;

    private readonly type: Node['type'];

    constructor(node: Node, view: EditorView, decorations: readonly Decoration[]) {
        this.type = node.type;
        this.dom.className = b();
        this.contentDOM.className = exampleAttrs.class;
        this.label.contentEditable = 'false';
        this.dom.append(this.label, this.contentDOM);
        this.active = isActive(decorations);
        this.item = getReactRendererFromState(view.state).createItem('example-label', () =>
            createPortal(<ExampleLabel active={this.active} />, this.label),
        );
    }

    update(node: Node, decorations: readonly Decoration[]) {
        if (node.type !== this.type) return false;
        const active = isActive(decorations);
        if (active !== this.active) {
            this.active = active;
            this.item.rerender();
        }
        return true;
    }

    ignoreMutation(mutation: ViewMutationRecord) {
        return this.label.contains(mutation.target);
    }

    destroy() {
        this.item.remove();
    }
}

function isActive(decorations: readonly Decoration[]) {
    return decorations.some(({spec}) => spec.exampleActive);
}
