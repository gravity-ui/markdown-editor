import {getReactRendererFromState} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/ReactRenderer/ReactRenderer.js';
import {
    generateEntityId,
    isInvalidEntityId,
} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view.js';
import {Portal} from '@gravity-ui/uikit';

import type {YfmHtmlBlockOptions} from '../YfmHtmlBlock';
import {YfmHtmlBlockConsts, defaultYfmHtmlBlockEntityId} from '../YfmHtmlBlockSpecs/const';

import {
    STOP_EVENT_CLASSNAME,
    YfmHtmlBlockView,
    cnYfmHtmlBlockNodeView,
} from './components/YfmHtmlBlockView';

import './YfmHtmlBlockNodeView.scss';

export class WYfmHtmlBlockNodeView implements NodeView {
    readonly dom: HTMLElement;
    private node: Node;
    private readonly view;
    private readonly getPos;
    private readonly options: YfmHtmlBlockOptions = {};
    private readonly renderItem;

    constructor({
        node,
        view,
        getPos,
        options,
    }: {
        node: Node;
        view: EditorView;
        getPos: () => number | undefined;
        options: YfmHtmlBlockOptions;
    }) {
        this.node = node;
        this.dom = document.createElement('div');
        this.dom.className = cnYfmHtmlBlockNodeView();
        this.dom.contentEditable = 'false';
        this.view = view;
        this.getPos = getPos;
        this.options = options;

        this.renderItem = getReactRendererFromState(view.state).createItem(
            'yfmHtmlBlock-view',
            this.renderYfmHtmlBlock.bind(this),
        );

        this.validateEntityId();
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.renderItem.rerender();
        return true;
    }

    destroy() {
        this.renderItem.remove();
    }

    ignoreMutation() {
        return true;
    }

    stopEvent(e: Event) {
        const target = e.target as Element;
        return target.classList.contains(STOP_EVENT_CLASSNAME);
    }

    private validateEntityId() {
        if (
            isInvalidEntityId({
                node: this.node,
                doc: this.view.state.doc,
                defaultId: defaultYfmHtmlBlockEntityId,
            })
        ) {
            const newId = generateEntityId(YfmHtmlBlockConsts.NodeName);
            this.view.dispatch(
                this.view.state.tr.setNodeAttribute(
                    this.getPos()!,
                    YfmHtmlBlockConsts.NodeAttrs.EntityId,
                    newId,
                ),
            );
        }
    }

    private onChange(attrs: {[YfmHtmlBlockConsts.NodeAttrs.srcdoc]: string}) {
        const pos = this.getPos();
        if (pos === undefined) return;

        const tr = this.view.state.tr.setNodeMarkup(
            pos,
            undefined,
            {
                ...this.node.attrs,
                ...attrs,
            },
            [],
        );

        this.view.dispatch(tr);
    }

    private renderYfmHtmlBlock() {
        return (
            <Portal container={this.dom}>
                <YfmHtmlBlockView
                    getPos={this.getPos}
                    node={this.node}
                    onChange={this.onChange.bind(this)}
                    options={this.options}
                    view={this.view}
                />
            </Portal>
        );
    }
}
