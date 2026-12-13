import {invertedEffects} from '@codemirror/commands';
import {MapMode, type Range, StateEffect, StateField} from '@codemirror/state';
import {
    Decoration,
    type DecorationSet,
    EditorView,
    type PluginValue,
    ViewPlugin,
    type ViewUpdate,
    WidgetType,
} from '@codemirror/view';

import type {RendererItem} from 'src/common/react-renderer';
import {formatImageDimensions} from 'src/common/utils/format-image-dimensions';
import {getImageDimensions} from 'src/common/utils/get-image-dimensions';
import {getProportionalSize} from 'src/common/utils/get-proportional-size';
import type {FileUploadHandler, FileUploadResult} from 'src/common/utils/upload';

import {FileUploadHandlerFacet} from '../files-upload-facet';
import {LoggerFacet} from '../logger-facet';
import {ReactRendererFacet} from '../react-facet';

import {IMG_MAX_HEIGHT, SUCCESS_UPLOAD_REMOVE_TIMEOUT} from './const';
import {AddUploadWidgetEffect, RemoveUploadWidgetEffect} from './effects';
import {getTransferFiles, isImageFile} from './utils';
import {type UploadedFile, renderWidget} from './widget';

class FileUploadWidget extends WidgetType {
    readonly file: File;
    presenter?: FileUploadPresenter;

    private readonly renderers = new Map<HTMLElement, RendererItem>();
    private props?: UploadedFile;

    constructor(file: File) {
        super();
        this.file = file;
    }

    toDOM(view: EditorView): HTMLElement {
        const dom = document.createElement('div');
        dom.className = 'cm-file-upload-widget';
        dom.style.display = 'inline-block';
        const renderer = view.state.facet(ReactRendererFacet).createItem(
            'cm-file-upload-widget',
            () =>
                this.props &&
                renderWidget(dom, {
                    ...this.props,
                    onReUploadClick: () => this.presenter?.retry(),
                }),
        );
        this.renderers.set(dom, renderer);
        return dom;
    }

    destroy(dom: HTMLElement): void {
        this.renderers.get(dom)?.remove();
        this.renderers.delete(dom);
    }

    render(props: UploadedFile) {
        this.props = props;
        for (const renderer of this.renderers.values()) renderer.rerender();
    }
}

class FileUploadPresenter {
    readonly widget: FileUploadWidget;

    private readonly file: File;
    private readonly positions = new Map<EditorView, number>();
    private result?: FileUploadResult;
    private markup?: string;
    private readonly uploader: FileUploadHandler;
    private readonly needDimensionsForImages: boolean;
    private readonly enableNewImageSizeCalculation: boolean;

    private state: 'initial' | 'uploading' | 'success' | 'error' = 'initial';

    constructor(params: {
        file: File;
        widget: FileUploadWidget;
        uploader: FileUploadHandler;
        needDimensionsForImages: boolean;
        enableNewImageSizeCalculation: boolean;
    }) {
        this.file = params.file;
        this.widget = params.widget;
        this.uploader = params.uploader;
        this.needDimensionsForImages = params.needDimensionsForImages;
        this.enableNewImageSizeCalculation = params.enableNewImageSizeCalculation;
        this.run();
    }

    attach(view: EditorView, position: number) {
        const attached = this.positions.has(view);
        this.positions.set(view, position);
        if (!attached && (this.result || this.markup)) queueMicrotask(() => this.insertIfReady());
    }

    detach(view: EditorView) {
        this.positions.delete(view);
    }

    retry() {
        if (this.state === 'error') this.run();
    }

    private run() {
        this.state = 'uploading';
        this.widget.render({
            status: 'uploading',
            fileName: this.file.name,
            fileType: isImageFile(this.file) ? 'image' : 'file',
        });
        this.uploader(this.file).then(this.onUploadSuccess, this.onUploadError);
    }

    private onUploadSuccess = (res: FileUploadResult) => {
        this.state = 'success';
        this.widget.render({
            status: 'success',
            fileName: this.file.name,
            fileType: isImageFile(this.file) ? 'image' : 'file',
        });
        setTimeout(() => {
            this.result = res;
            return this.insertIfReady();
        }, SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    };

    private async insertIfReady() {
        if (!this.positions.size) return;
        if (this.result) {
            const result = this.result;
            this.result = undefined;
            this.markup = await this.formatFileMarkup(result);
        }
        if (!this.markup) return;
        for (const [view, from] of this.positions) {
            view.dispatch({
                changes: {from, insert: this.markup},
                effects: RemoveUploadWidgetEffect.of(this.widget),
            });
        }
    }

    private onUploadError = (err: unknown) => {
        this.state = 'error';
        this.widget.render({
            status: 'error',
            fileName: this.file.name,
            fileType: isImageFile(this.file) ? 'image' : 'file',
            errorText: String(err),
        });
    };

    private async formatFileMarkup(res: FileUploadResult) {
        const fileName = res.name ?? this.file.name ?? '';

        if (!isImageFile(this.file)) {
            return `{% file src="${res.url}" name="${fileName.replace('"', '')}" %}`;
        }

        const markup = `![${fileName}](${res.url})`;
        if (!this.needDimensionsForImages) return markup;

        try {
            const size = await getImageDimensions(this.file);
            const dimensions = this.enableNewImageSizeCalculation
                ? getProportionalSize({...size, imgMaxHeight: IMG_MAX_HEIGHT})
                : {height: Math.min(size.height, IMG_MAX_HEIGHT)};
            return markup + formatImageDimensions(dimensions);
        } catch (err) {
            console.error(err);
            return markup;
        }
    }
}

const restoreUpload = StateEffect.define<Range<Decoration>>({
    map: (range, changes) => range.value.range(changes.mapPos(range.from, 1)),
});

// Saved editor states retain pending uploads and their positions.
const uploadWidgets = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(previous, tr) {
        // Each upload belongs to the space immediately after its widget.
        let widgets = previous;
        if (tr.docChanged && widgets.size) {
            widgets = widgets
                .update({
                    filter: (from) => tr.changes.mapPos(from, 1, MapMode.TrackAfter) !== null,
                })
                .map(tr.changes);
        }
        for (const effect of tr.effects) {
            if (effect.is(AddUploadWidgetEffect)) {
                widgets = widgets.update({
                    add: Array.from(effect.value.files, (file, index) => {
                        return Decoration.widget({
                            widget: new FileUploadWidget(file),
                            side: 1,
                        }).range(effect.value.pos + index);
                    }),
                });
            } else if (effect.is(restoreUpload)) {
                widgets = widgets.update({add: [effect.value]});
            } else if (effect.is(RemoveUploadWidgetEffect)) {
                widgets = widgets.update({
                    filter: (_from, _to, deco) => deco.spec.widget !== effect.value,
                });
            }
        }
        return widgets;
    },
    provide: (field) => [
        EditorView.decorations.from(field),
        invertedEffects.of((tr) => {
            const widgets = tr.startState.field(field);
            if (!tr.docChanged || !widgets.size) return [];
            const effects = [];
            for (let cursor = widgets.iter(); cursor.value; cursor.next()) {
                if (tr.changes.mapPos(cursor.from, 1, MapMode.TrackAfter) === null) {
                    effects.push(restoreUpload.of(cursor.value.range(cursor.from)));
                }
            }
            return effects;
        }),
    ],
});

export const FilesUploadPlugin: ViewPlugin<PluginValue> = ViewPlugin.fromClass(
    class implements PluginValue {
        readonly view: EditorView;
        private uploads = new Set<FileUploadPresenter>();

        constructor(view: EditorView) {
            this.view = view;
            this.sync(view.state.field(uploadWidgets));
        }

        update(update: ViewUpdate) {
            const widgets = update.state.field(uploadWidgets);
            if (widgets !== update.startState.field(uploadWidgets)) this.sync(widgets);
        }

        destroy() {
            for (const upload of this.uploads) upload.detach(this.view);
        }

        private sync(widgets: DecorationSet) {
            const config = this.view.state.facet(FileUploadHandlerFacet);
            const current = new Set<FileUploadPresenter>();
            for (let cursor = widgets.iter(); cursor.value; cursor.next()) {
                const widget: FileUploadWidget = cursor.value.spec.widget;
                widget.presenter ??= new FileUploadPresenter({
                    widget,
                    file: widget.file,
                    uploader: config.fn,
                    needDimensionsForImages: Boolean(config.imageWithDimensions),
                    enableNewImageSizeCalculation: Boolean(config.enableNewImageSizeCalculation),
                });
                widget.presenter.attach(this.view, cursor.from);
                current.add(widget.presenter);
            }
            for (const upload of this.uploads) {
                if (!current.has(upload)) upload.detach(this.view);
            }
            this.uploads = current;
        }
    },
    {
        provide: () => uploadWidgets,
        eventHandlers: {
            paste(event, view) {
                if (!event.clipboardData) return false;

                const files = getTransferFiles(event.clipboardData);
                if (!files) return false;

                const {from, to} = view.state.selection.main;

                view.state.facet(LoggerFacet).event({
                    domEvent: 'paste',
                    event: 'paste-files',
                    plugin: 'files-upload',
                    dataTypes: event.clipboardData.types,
                });

                view.dispatch({
                    selection: {anchor: from},
                    effects: AddUploadWidgetEffect.of({files, pos: from}),
                    changes: {from, to, insert: ' '.repeat(files.length)},
                });
                event.preventDefault();
                return true;
            },
            drop(event, view) {
                if (!event.dataTransfer) return false;

                const files = getTransferFiles(event.dataTransfer);
                if (!files) return false;

                view.state.facet(LoggerFacet).event({
                    domEvent: 'drop',
                    event: 'drop-files',
                    plugin: 'files-upload',
                    dataTypes: event.dataTransfer.types,
                });

                const pos = this.view.posAtCoords(event, false);
                view.dispatch({
                    selection: {anchor: pos},
                    effects: AddUploadWidgetEffect.of({files, pos}),
                    changes: {from: pos, insert: ' '.repeat(files.length)},
                });
                event.preventDefault();
                return true;
            },
        },
    },
);
