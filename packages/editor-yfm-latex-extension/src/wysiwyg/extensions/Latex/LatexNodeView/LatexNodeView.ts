import type {ReactRenderer, RendererItem} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import type {
    Decoration,
    NodeView,
    ViewMutationRecord,
} from '@gravity-ui/markdown-editor/pm/view.js';

import {i18n} from '../../../../i18n';
import type {LatexExtensionOptions} from '../Latex';
import {LATEX_ACTIVE_DECO} from '../plugins/LatexSelectionPlugin/const';

import {latexNodeViewClass} from './const';
import type {RunOptions} from './types';

import './LatexNodeView.scss';

type LatexNodeViewOptions = LatexExtensionOptions & {reactRenderer: ReactRenderer};

export abstract class LatexNodeView implements NodeView {
    dom: HTMLElement;
    contentDOM: HTMLElement;

    protected node: Node;
    protected texContent: string;
    protected latexViewDOM: HTMLElement;
    protected latexHintContainerDOM: HTMLElement;

    protected hintRendererItem: RendererItem;
    protected readonly reactRenderer: ReactRenderer;
    protected readonly loadRuntimeScript: () => void;
    protected readonly katexRunOptions: RunOptions;

    protected hasActiveDeco = false;

    abstract createDOM(): Record<
        'dom' | 'contentDOM' | 'latexViewDOM' | 'latexHintContainerDOM',
        HTMLElement
    > & {hintRendererItem: RendererItem};
    abstract isDisplayMode(): boolean;

    constructor(node: Node, opts: LatexNodeViewOptions) {
        this.node = node;
        this.texContent = this.getTexContent();
        this.katexRunOptions = {
            ...opts.katexOptions,
            sanitize: opts.sanitize,
        };

        this.reactRenderer = opts.reactRenderer;
        this.loadRuntimeScript = opts.loadRuntimeScript;

        const elems = this.createDOM();
        this.dom = elems.dom;
        this.contentDOM = elems.contentDOM;
        this.latexViewDOM = elems.latexViewDOM;
        this.latexHintContainerDOM = elems.latexHintContainerDOM;
        this.hintRendererItem = elems.hintRendererItem;

        window.latexJsonp ??= [];
        this.loadRuntimeScript();
        this.renderKatex();
    }

    update(node: Node, decos: readonly Decoration[]): boolean {
        if (this.node.type !== node.type) return false;
        this.node = node;

        const isActive = decos.some((deco) => deco.spec[LATEX_ACTIVE_DECO]);
        if (isActive === this.hasActiveDeco) return true;

        if (!isActive) {
            const newTexContent = this.getTexContent();
            if (this.texContent !== newTexContent) {
                this.texContent = newTexContent;
                this.renderKatex();
            }
        }

        this.hasActiveDeco = isActive;

        return true;
    }

    ignoreMutation(mutation: ViewMutationRecord): boolean {
        if (mutation.type === 'selection' || mutation.type === 'attributes') return true;

        return (
            mutation.type === 'childList' &&
            (mutation.target === this.latexHintContainerDOM ||
                this.latexHintContainerDOM.contains(mutation.target) ||
                this.latexViewDOM.contains(mutation.target))
        );
    }

    destroy() {
        this.hintRendererItem.remove();
    }

    protected renderKatex() {
        const displayMode = this.isDisplayMode();
        const runOptions: RunOptions = {displayMode};

        const econtent = encodeURIComponent(this.texContent);
        const eoptions = encodeURIComponent(JSON.stringify(runOptions));

        const elem = document.createElement(displayMode ? 'p' : 'span');
        elem.classList.add('yfm-latex');
        elem.setAttribute('data-content', econtent);
        elem.setAttribute('data-options', eoptions);
        this.latexViewDOM.replaceChildren(elem);

        this.toggleErrorView(false);

        window.latexJsonp.push(async (api) => {
            try {
                await api.run({
                    ...this.katexRunOptions,
                    ...runOptions,
                    nodes: [elem],
                    throwOnError: true,
                });
            } catch (err) {
                const errorElem = document.createElement('span');
                errorElem.classList.add(latexNodeViewClass('error'));
                errorElem.innerText = `${i18n('latex_error')} ${this.texContent}`;
                errorElem.title = String(err);
                this.latexViewDOM.replaceChildren(errorElem);
                this.toggleErrorView(true);
            }
        });
    }

    protected toggleErrorView(isError: boolean) {
        this.dom.classList.toggle(`${latexNodeViewClass()}_error`, isError);
    }

    protected getTexContent() {
        return this.node.textContent;
    }
}
