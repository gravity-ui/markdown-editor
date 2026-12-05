import {
    ErrorLoggerBoundary,
    type FileUploadHandler,
    cn,
    getReactRendererFromState,
} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {NodeSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import type {Decoration, EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    type BannerImage,
    type LinkParser,
    bannerImageAttrs,
    bannerImageFrameClassName,
} from '@gravity-ui/markdown-plugin-banner';
import {createPortal} from 'react-dom';

import {type BannerUploadLimits, imageUploader} from '../../../components/settings';
import {uploadNodeFile} from '../../../plugins/NodeUploadPlugin';
import type {NodeWindow} from '../../../plugins/NodeWindowPlugin';
import {syncDomAttrs} from '../../../utils/nodeview';
import {bannerImageSources, setBannerImage} from '../commands';
import {bannerImageWindow} from '../plugins/BannerImageWindowPlugin';

import {BannerImageControls} from './components/BannerImageControls';

import './NodeView.scss';

const b = cn('banner-image-nodeview');

type DomAttrs = Record<string, string>;
type GetPos = () => number | undefined;
type RenderItem = ReturnType<ReturnType<typeof getReactRendererFromState>['createItem']>;

export type BannerImageNodeViewOptions = BannerUploadLimits & {
    parser: LinkParser;
    fileUploadHandler?: FileUploadHandler;
};

export class WBannerImageNodeView implements NodeView {
    readonly dom: HTMLElement;
    private node: Node;
    private readonly view: EditorView;
    private readonly getPos: GetPos;
    private readonly options: BannerImageNodeViewOptions;
    private readonly image: HTMLImageElement;
    private attrs: DomAttrs = {};
    private popup: NodeWindow | undefined;
    private readonly controls: RenderItem;

    constructor(
        node: Node,
        view: EditorView,
        getPos: GetPos,
        options: BannerImageNodeViewOptions,
        decorations: readonly Decoration[] = [],
    ) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;
        this.options = options;
        this.popup = bannerImageWindow.find(decorations);
        this.dom = document.createElement('div');
        this.dom.className = `${bannerImageFrameClassName} ${b()}`;
        this.image = document.createElement('img');
        this.renderAttrs();
        this.controls = getReactRendererFromState(view.state).createItem('banner-image', () =>
            createPortal(
                <ErrorLoggerBoundary>{this.renderControls()}</ErrorLoggerBoundary>,
                this.dom,
            ),
        );
    }

    update(node: Node, decorations: readonly Decoration[]) {
        if (node.type !== this.node.type) return false;
        const prev = this.node;
        const next = bannerImageWindow.find(decorations);
        this.node = node;
        if (!node.sameMarkup(prev)) this.renderAttrs();
        if (!node.sameMarkup(prev) || next !== this.popup) {
            this.popup = next;
            this.controls.rerender();
        }
        return true;
    }

    // The buttons and the window handle their own events.
    stopEvent(event: Event) {
        return event.target instanceof window.Node && event.target !== this.image;
    }

    ignoreMutation() {
        return true;
    }

    destroy() {
        this.controls.remove();
    }

    private get src() {
        return (this.node.attrs as BannerImage).src;
    }

    private renderAttrs() {
        const attrs: DomAttrs = bannerImageAttrs(this.node.attrs);
        syncDomAttrs(this.image, this.attrs, attrs);
        this.attrs = attrs;
        // The image styles show an empty frame, so an image without an address leaves the DOM.
        if (!this.src) this.image.remove();
        else if (this.image.parentNode !== this.dom) this.dom.prepend(this.image);
    }

    private setImage = (src: string | null) => {
        const pos = this.getPos();
        if (pos === undefined) return false;
        return setBannerImage(pos, src)(this.view.state, this.view.dispatch);
    };

    private upload = (file: File, signal: AbortSignal) => {
        const pos = this.getPos();
        const {fileUploadHandler, parser} = this.options;
        if (pos === undefined || !fileUploadHandler) return Promise.resolve(false);
        return uploadNodeFile(
            this.view,
            pos,
            file,
            imageUploader(fileUploadHandler, parser),
            setBannerImage,
            {attrs: bannerImageSources, signal},
        );
    };

    private handleOpen = () => {
        const pos = this.getPos();
        if (pos === undefined) return;
        const {state} = this.view;
        const tr = state.tr.setSelection(NodeSelection.create(state.doc, pos));
        this.view.dispatch(bannerImageWindow.setOpen(tr, true));
    };

    private handleClose = (reason?: string) => {
        this.view.dispatch(bannerImageWindow.setOpen(this.view.state.tr, false));
        if (reason !== 'outside-press') this.view.focus();
    };

    private handleRemove = () => {
        this.setImage(null);
        this.view.focus();
    };

    private renderControls() {
        const {fileUploadHandler, imageTypes, maxImageSize, parser} = this.options;
        return (
            <BannerImageControls
                image={this.src}
                popup={this.popup}
                limits={{imageTypes, maxImageSize}}
                parser={parser}
                upload={fileUploadHandler && this.upload}
                onOpen={this.handleOpen}
                onClose={this.handleClose}
                onLink={this.setImage}
                onRemove={this.handleRemove}
            />
        );
    }
}
