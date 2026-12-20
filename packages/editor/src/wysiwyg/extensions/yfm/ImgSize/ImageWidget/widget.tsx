import isNumber from 'is-number';
import type {Node} from 'prosemirror-model';
import type {Transaction} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {FileUploadHandler} from 'src/common/utils/upload';

import type {ExtensionDeps} from '../../../../core';
import {ReactWidgetDescriptor, removeDecoration} from '../../../behavior/WidgetDecoration';
import {imageType, normalizeUrlFactory} from '../../../markdown';
import {ImgSizeAttr} from '../../../specs';
import {ImagesUploadProcess} from '../ImagePaste/upload';

import {ImagePlaceholder, type ImagePlaceholderProps, type RenderImageWidgetFormFn} from './view';

export const addWidget = (
    tr: Transaction,
    deps: ExtensionDeps,
    opts: ImageWidgetDescriptorOpts,
) => {
    return new ImageWidgetDescriptor(tr.selection.from, deps, opts).applyTo(tr);
};

export const removeWidget = removeDecoration;

export type ImageWidgetDescriptorOpts = {
    needToSetDimensionsForUploadedImages: boolean;
    uploadImages?: FileUploadHandler;
    enableNewImageSizeCalculation?: boolean;
    renderImageForm?: RenderImageWidgetFormFn;
};

class ImageWidgetDescriptor extends ReactWidgetDescriptor {
    readonly isForm = true;

    private readonly domElem;
    private readonly deps;
    private readonly uploadImages;
    private readonly needToSetDimensionsForUploadedImages: boolean;
    private readonly enableNewImageSizeCalculation?: boolean;
    private readonly renderImageForm: RenderImageWidgetFormFn | undefined;

    private widgetHandler: ImageWidgetHandler | null = null;

    constructor(initPos: number, deps: ExtensionDeps, opts: ImageWidgetDescriptorOpts) {
        super(initPos, 'image_placeholder');
        this.domElem = document.createElement('span');
        this.deps = deps;
        this.uploadImages = opts.uploadImages;
        this.renderImageForm = opts.renderImageForm;
        this.needToSetDimensionsForUploadedImages = opts.needToSetDimensionsForUploadedImages;
        this.enableNewImageSizeCalculation = opts.enableNewImageSizeCalculation;
    }

    getWidgetHandler(view: EditorView, getPos: () => number): ImageWidgetHandler {
        if (!this.widgetHandler) {
            this.widgetHandler = new ImageWidgetHandler(
                {
                    view,
                    getPos,
                    decoId: this.id,
                    uploadImages: this.uploadImages,
                    renderImageForm: this.renderImageForm,
                    needToSetDimensionsForUploadedImages: this.needToSetDimensionsForUploadedImages,
                    enableNewImageSizeCalculation: this.enableNewImageSizeCalculation,
                },
                this.deps,
            );
        }
        return this.widgetHandler;
    }

    getDomElem(): HTMLElement {
        return this.domElem;
    }

    renderReactElement(view: EditorView, getPos: () => number): React.ReactElement {
        return this.getWidgetHandler(view, getPos).renderWidgetView(view, getPos);
    }

    remove(): void {
        super.remove();
        this.widgetHandler?.destruct();
        this.widgetHandler = null;
    }
}

type ImageWidgetHandlerProps = {
    decoId: string;
    view: EditorView;
    getPos: () => number;
    uploadImages?: FileUploadHandler;
    renderImageForm?: RenderImageWidgetFormFn;
    needToSetDimensionsForUploadedImages: boolean;
    enableNewImageSizeCalculation?: boolean;
};

class ImageWidgetHandler {
    private view;
    private getPos;

    private readonly decoId: string;
    private readonly uploadImages;
    private readonly normalizeUrl;
    private readonly needToSetDimensionsForUploadedImages: boolean;
    private readonly enableNewImageSizeCalculation?: boolean;
    private readonly renderImageForm: RenderImageWidgetFormFn | undefined;

    private cancelled = false;

    constructor(
        {
            decoId,
            view,
            getPos,
            uploadImages,
            renderImageForm,
            needToSetDimensionsForUploadedImages,
            enableNewImageSizeCalculation,
        }: ImageWidgetHandlerProps,
        deps: ExtensionDeps,
    ) {
        this.decoId = decoId;
        this.view = view;
        this.getPos = getPos;
        this.uploadImages = uploadImages;
        this.normalizeUrl = normalizeUrlFactory(deps);
        this.renderImageForm = renderImageForm;
        this.needToSetDimensionsForUploadedImages = needToSetDimensionsForUploadedImages;
        this.enableNewImageSizeCalculation = enableNewImageSizeCalculation;
    }

    destruct() {
        this.cancelled = true;
    }

    renderWidgetView(view: EditorView, getPos: () => number): React.ReactElement {
        this.view = view;
        this.getPos = getPos;
        return (
            <ImagePlaceholder
                onCancel={this.onCancel}
                onSubmit={this.onSubmit}
                onAttach={this.uploadImages && this.onAttach}
                renderForm={this.renderImageForm}
            />
        );
    }

    private onCancel: ImagePlaceholderProps['onCancel'] = () => {
        this.cancelled = true;
        this.view.dispatch(removeDecoration(this.view.state.tr, this.decoId));
        this.view.focus();
    };

    private onSubmit: ImagePlaceholderProps['onSubmit'] = (params) => {
        if (this.cancelled) return;

        const url = this.normalizeUrl(params.url)?.url;
        if (!url) return;

        const attrs = {
            [ImgSizeAttr.Src]: url,
            [ImgSizeAttr.Title]: params.name,
            [ImgSizeAttr.Alt]: params.alt,
            [ImgSizeAttr.Width]: isNumber(params.width) ? String(params.width) : null,
            [ImgSizeAttr.Height]: isNumber(params.height) ? String(params.height) : null,
        };

        const node = imageType(this.view.state.schema).create(attrs);
        this.insertNodes([node]);
    };

    private onAttach: ImagePlaceholderProps['onAttach'] = async (files) => {
        if (this.cancelled || !this.uploadImages) return;

        const {view} = this;
        new ImagesUploadProcess(view, files, this.uploadImages, this.getPos(), {
            needDimensions: this.needToSetDimensionsForUploadedImages,
            enableNewImageSizeCalculation: this.enableNewImageSizeCalculation,
        }).run();
        view.dispatch(removeWidget(view.state.tr, this.decoId));
        view.focus();
    };

    private insertNodes(fileNodes: Node[]) {
        if (this.cancelled) return;

        let tr = this.view.state.tr;
        tr = tr.insert(tr.mapping.map(this.getPos()), fileNodes);
        tr = removeWidget(tr, this.decoId);
        this.view.dispatch(tr);
        this.view.focus();
    }
}
