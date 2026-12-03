import {
    ErrorLoggerBoundary,
    type FileUploadHandler,
    cn,
    getReactRendererFromState,
} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    type BannerImage,
    type LinkParser,
    bannerImageAttrs,
    bannerImageFrameClassName,
} from '@gravity-ui/markdown-plugin-banner';
import {createPortal} from 'react-dom';

import {type BannerUploadLimits, imageUploader} from '../../../components/settings';
import {uploadNodeFile} from '../../../plugins/NodeUploadPlugin';
import {syncDomAttrs} from '../../../utils/nodeview';
import {bannerImageSources, setBannerImage} from '../commands';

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
    private popupOpen = false;
    private readonly controls: RenderItem;

    constructor(node: Node, view: EditorView, getPos: GetPos, options: BannerImageNodeViewOptions) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;
        this.options = options;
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

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        const prev = this.node;
        this.node = node;
        if (!node.sameMarkup(prev)) {
            this.renderAttrs();
            if (this.src) this.popupOpen = false;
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

    private setPopupOpen = (open: boolean) => {
        this.popupOpen = open;
        this.controls.rerender();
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
                popupOpen={this.popupOpen}
                limits={{imageTypes, maxImageSize}}
                parser={parser}
                upload={fileUploadHandler && this.upload}
                onPopupOpenChange={this.setPopupOpen}
                onLink={this.setImage}
                onRemove={this.handleRemove}
            />
        );
    }
}
