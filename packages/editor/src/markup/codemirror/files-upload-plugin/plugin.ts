import {type ChangeSpec, EditorState, StateField} from '@codemirror/state';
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
import {getTransferFiles, isImageFile, uniqueId} from './utils';
import {renderWidget} from './widget';

class FileUploadWidget extends WidgetType {
    readonly selfId = uniqueId('__file_widget_id');
    readonly file: File;
    presenter?: FileUploadPresenter;

    private renderer: RendererItem | null = null;
    private props: object = {};

    constructor(file: File) {
        super();
        this.file = file;
    }

    toDOM(view: EditorView): HTMLElement {
        const dom = document.createElement('div');
        dom.className = 'cm-file-upload-widget';
        dom.style.display = 'inline-block';
        this.renderer?.remove();
        this.createRenderItem(dom, view);
        return dom;
    }

    updateDOM(dom: HTMLElement, view: EditorView): boolean {
        this.renderer?.remove();
        this.createRenderItem(dom, view);
        return true;
    }

    destroy(dom: HTMLElement): void {
        super.destroy(dom);
        this.renderer?.remove();
        this.renderer = null;
    }

    render(props: object) {
        Object.assign(this.props, props);
        this.renderer?.rerender();
    }

    private createRenderItem(dom: HTMLElement, view: EditorView) {
        this.renderer = view.state
            .facet(ReactRendererFacet)
            .createItem('cm-file-upload-widget', () => renderWidget(dom, {...(this.props as any)}));
    }
}

class FileUploadPresenter {
    readonly widget: FileUploadWidget;

    private readonly file: File;
    private view: EditorView;
    private result?: FileUploadResult;
    private markup?: Promise<string>;
    private readonly uploader: FileUploadHandler;
    private readonly needDimensionsForImages: boolean;
    private readonly enableNewImageSizeCalculation: boolean;

    private state: 'initial' | 'uploading' | 'success' | 'error' = 'initial';

    constructor(params: {
        file: File;
        widget: FileUploadWidget;
        uploader: FileUploadHandler;
        view: EditorView;
        needDimensionsForImages: boolean;
        enableNewImageSizeCalculation: boolean;
    }) {
        this.file = params.file;
        this.view = params.view;
        this.widget = params.widget;
        this.uploader = params.uploader;
        this.needDimensionsForImages = params.needDimensionsForImages;
        this.enableNewImageSizeCalculation = params.enableNewImageSizeCalculation;
        this.run();
    }

    attach(view: EditorView) {
        if (this.view === view) return;
        this.view = view;
        if (this.result) queueMicrotask(() => this.insertIfReady());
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
        if (!this.result || !hasUpload(this.view, this.widget)) return;
        this.markup ??= this.formatFileMarkup(this.result);
        const markup = await this.markup;
        if (hasUpload(this.view, this.widget)) {
            this.view.dispatch({
                effects: RemoveUploadWidgetEffect.of({id: this.widget.selfId, markup}),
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
            onReUploadClick: () => {
                if (this.state === 'error') this.run();
            },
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

// Keep upload positions and widgets when CodeMirror rebuilds its view for a new language.
const uploadWidgets = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(previous, tr) {
        let widgets = previous.map(tr.changes);
        for (const effect of tr.effects) {
            if (effect.is(AddUploadWidgetEffect)) {
                widgets = widgets.update({
                    add: Array.from(effect.value.files, (file, index) => {
                        const widget = new FileUploadWidget(file);
                        return Decoration.widget({
                            widget,
                            side: 1,
                            __file_widget_id: widget.selfId,
                        }).range(effect.value.pos + index);
                    }),
                });
            } else if (effect.is(RemoveUploadWidgetEffect)) {
                widgets = widgets.update({
                    filter: (_from, _to, deco) => deco.spec.__file_widget_id !== effect.value.id,
                });
            }
        }
        return widgets;
    },
    provide: (field) => [
        EditorView.decorations.from(field),
        EditorState.transactionFilter.of((tr) => {
            const changes: ChangeSpec[] = [];
            for (const effect of tr.effects) {
                if (!effect.is(RemoveUploadWidgetEffect) || !effect.value.markup) continue;
                const widgets = tr.startState.field(field).map(tr.changes);
                for (let cursor = widgets.iter(); cursor.value; cursor.next()) {
                    if (cursor.value.spec.__file_widget_id === effect.value.id) {
                        changes.push({
                            from: cursor.from,
                            to: cursor.to,
                            insert: effect.value.markup,
                        });
                        break;
                    }
                }
            }
            return changes.length ? [tr, {changes, sequential: true}] : tr;
        }),
    ],
});

export const FilesUploadPlugin = ViewPlugin.fromClass(
    class implements PluginValue {
        active = true;

        readonly view: EditorView;

        get decos() {
            return this.view.state.field(uploadWidgets);
        }

        constructor(view: EditorView) {
            this.view = view;
            startUploads(view);
        }

        update(update: ViewUpdate) {
            if (
                update.transactions.some((tr) =>
                    tr.effects.some((e) => e.is(AddUploadWidgetEffect)),
                )
            ) {
                startUploads(this.view);
            }
        }

        destroy() {
            this.active = false;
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

function startUploads(view: EditorView) {
    const widgets = view.state.field(uploadWidgets);
    const config = view.state.facet(FileUploadHandlerFacet);
    for (let cursor = widgets.iter(); cursor.value; cursor.next()) {
        const widget: FileUploadWidget = cursor.value.spec.widget;
        if (widget.presenter) {
            widget.presenter.attach(view);
            continue;
        }
        widget.presenter = new FileUploadPresenter({
            widget,
            file: widget.file,
            view,
            uploader: config.fn,
            needDimensionsForImages: Boolean(config.imageWithDimensions),
            enableNewImageSizeCalculation: Boolean(config.enableNewImageSizeCalculation),
        });
    }
}

function hasUpload(view: EditorView, widget: FileUploadWidget) {
    if (!view.plugin(FilesUploadPlugin)?.active) return false;
    const widgets = view.state.field(uploadWidgets);
    for (let cursor = widgets.iter(); cursor.value; cursor.next()) {
        if (cursor.value.spec.widget === widget) return true;
    }
    return false;
}
