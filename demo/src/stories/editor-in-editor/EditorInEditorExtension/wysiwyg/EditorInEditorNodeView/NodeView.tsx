import {cn, getReactRendererFromState} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view';
import {createPortal} from 'react-dom';

import {InnerEditor} from './components/InnerEditor';

import './NodeView.scss';

export class EditorInEditorNodeView implements NodeView {
    readonly dom = document.createElement('div');
    private readonly renderItem;
    private markup: string;

    constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
        this.markup = node.attrs.markup;
        this.dom.className = cn('editor-in-editor-nodeview')();
        this.dom.contentEditable = 'false';

        const onChange = (markup: string) => {
            const pos = getPos();
            if (pos === undefined || markup === this.markup) return;
            this.markup = markup;
            view.dispatch(view.state.tr.setNodeAttribute(pos, 'markup', markup));
        };
        this.renderItem = getReactRendererFromState(view.state).createItem('editor-in-editor', () =>
            createPortal(<InnerEditor initial={this.markup} onChange={onChange} />, this.dom),
        );
    }

    update(node: Node) {
        return node.attrs.markup === this.markup;
    }

    ignoreMutation() {
        return true;
    }

    stopEvent() {
        return true;
    }

    destroy() {
        this.renderItem.remove();
    }
}
