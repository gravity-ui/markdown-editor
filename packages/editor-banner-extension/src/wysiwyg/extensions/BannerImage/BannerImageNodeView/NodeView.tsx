import {getReactRendererFromState} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view';
import {bannerImageAttrs} from '@gravity-ui/markdown-plugin-banner';
import {Portal} from '@gravity-ui/uikit';

import {i18n} from '../../../../i18n';
import {runCommand} from '../../../utils/commands';
import {syncDomAttrs} from '../../../utils/nodeview';
import {setBannerImageAttrs} from '../commands';

import {BannerImagePlaceholder, cnBannerImageNodeView} from './components/BannerImagePlaceholder';
import {BannerImageRemove} from './components/BannerImageRemove';

import './NodeView.scss';

type GetPos = () => number | undefined;

/** An image lies in a frame with a delete button; an empty image shows a placeholder. */
export class WBannerImageNodeView implements NodeView {
    readonly dom: HTMLElement;
    private node: Node;
    private readonly view: EditorView;
    private readonly getPos: GetPos;
    private readonly empty: boolean;
    private readonly image: HTMLImageElement | null = null;
    private readonly controls: HTMLElement;
    private attrs: Record<string, string> = {};
    private readonly renderItem: {remove(): void};

    constructor(node: Node, view: EditorView, getPos: GetPos) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;
        const {class: className, ...attrs} = bannerImageAttrs(node.attrs);
        this.empty = !('src' in attrs);
        this.dom = document.createElement('div');
        this.dom.className = `${className} ${cnBannerImageNodeView({empty: this.empty})}`;
        if (this.empty) {
            const {alt: _alt, title: _title, ...placeholderAttrs} = attrs;
            syncDomAttrs(
                this.dom,
                {},
                {
                    ...placeholderAttrs,
                    contenteditable: 'false',
                    role: 'button',
                    'aria-label': i18n('image-add'),
                    'aria-haspopup': 'dialog',
                },
            );
            this.controls = this.dom;
        } else {
            this.controls = document.createElement('div');
            this.controls.className = cnBannerImageNodeView('frame');
            this.image = document.createElement('img');
            this.image.className = cnBannerImageNodeView('image');
            this.controls.append(this.image);
            this.dom.append(this.controls);
            this.renderAttrs(attrs);
        }
        const {controls, empty} = this;
        this.renderItem = getReactRendererFromState(view.state).createItem(
            'banner-image-view',
            () => (
                <Portal container={controls}>
                    {empty ? (
                        <BannerImagePlaceholder />
                    ) : (
                        <BannerImageRemove onRemove={this.remove} />
                    )}
                </Portal>
            ),
        );
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        const {class: _className, ...attrs} = bannerImageAttrs(node.attrs);
        if (this.empty !== !('src' in attrs)) return false;
        const changed = !node.sameMarkup(this.node);
        this.node = node;
        if (changed && !this.empty) this.renderAttrs(attrs);
        return true;
    }

    // The delete button handles its own events.
    stopEvent(event: Event) {
        return (
            !this.empty &&
            event.target instanceof window.Node &&
            this.controls.contains(event.target) &&
            event.target !== this.image
        );
    }

    destroy() {
        this.renderItem.remove();
    }

    ignoreMutation() {
        return true;
    }

    private remove = () => {
        const pos = this.getPos();
        if (pos === undefined) return;
        runCommand(this.view, setBannerImageAttrs(pos, {src: null}));
        this.view.focus();
    };

    private renderAttrs(attrs: Record<string, string>) {
        if (!this.image) return;
        const {alt, ...named} = attrs;
        const domAttrs = alt ? attrs : {...named, role: 'img', 'aria-label': i18n('image')};
        syncDomAttrs(this.image, this.attrs, domAttrs);
        this.attrs = domAttrs;
    }
}
