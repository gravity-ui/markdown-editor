import {getReactRendererFromState} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/ReactRenderer/ReactRenderer.js';
import {
    generateEntityId,
    isInvalidEntityId,
} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view';
import {Portal} from '@gravity-ui/uikit';
import type {Mermaid} from 'mermaid' with {'resolution-mode': 'import'};

import type {MermaidOptions} from '../Mermaid';
import {MermaidConsts, defaultMermaidEntityId} from '../MermaidSpecs/const';

import {MermaidView, STOP_EVENT_CLASSNAME} from './components/MermaidView';

import './MermaidNodeView.scss';

let mermaidInstance: Mermaid;

export class WMermaidNodeView implements NodeView {
    readonly dom: HTMLElement;
    private node: Node;
    private readonly view;
    private readonly getPos;
    private readonly renderItem;
    private readonly loadRuntimeScript: () => void;
    private readonly options: MermaidOptions;

    constructor(
        node: Node,
        view: EditorView,
        getPos: () => number | undefined,
        opts: MermaidOptions,
    ) {
        const {loadRuntimeScript} = opts;
        this.node = node;
        this.dom = document.createElement('div');
        this.dom.classList.add('mermaid-container');
        this.dom.contentEditable = 'false';
        this.view = view;
        this.getPos = getPos;
        this.loadRuntimeScript = loadRuntimeScript;
        this.options = opts;
        this.initializeMermaid();
        this.renderItem = getReactRendererFromState(view.state).createItem(
            'mermaid-view',
            this.renderMermaid.bind(this),
        );

        this.validateEntityId();
    }

    initializeMermaid() {
        // https://github.com/diplodoc-platform/mermaid-extension/tree/master#prepared-mermaid-runtime
        window.mermaidJsonp = window.mermaidJsonp || [];
        window.mermaidJsonp.push((mermaid: Mermaid) => {
            mermaidInstance = mermaid;
        });

        this.loadRuntimeScript();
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
                defaultId: defaultMermaidEntityId,
            })
        ) {
            const newId = generateEntityId(MermaidConsts.NodeName);
            this.view.dispatch(
                this.view.state.tr.setNodeAttribute(
                    this.getPos()!,
                    MermaidConsts.NodeAttrs.EntityId,
                    newId,
                ),
            );
        }
    }

    private onChange(attrs: {[MermaidConsts.NodeAttrs.content]: string}) {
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

    private getMermaidInstance = () => mermaidInstance;

    private renderMermaid() {
        return (
            <Portal container={this.dom}>
                <MermaidView
                    view={this.view}
                    onChange={this.onChange.bind(this)}
                    node={this.node}
                    getMermaidInstance={this.getMermaidInstance}
                    getPos={this.getPos}
                    options={this.options}
                />
            </Portal>
        );
    }
}
