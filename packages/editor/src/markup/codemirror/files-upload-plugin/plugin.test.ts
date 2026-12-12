import {EditorView} from '@codemirror/view';
import {afterEach, expect, it, vi} from 'vitest';

import {ReactRenderStorage} from 'src/common/react-renderer';
import * as imageDimensions from 'src/common/utils/get-image-dimensions';

import {FileUploadHandlerFacet} from '../files-upload-facet';
import {codeMirrorPhrases, setCodeMirrorPhrases} from '../phrases';
import {ReactRendererFacet} from '../react-facet';

import {SUCCESS_UPLOAD_REMOVE_TIMEOUT} from './const';
import {AddUploadWidgetEffect} from './effects';
import {FilesUploadPlugin} from './plugin';

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

it.each([
    {
        imageWithDimensions: true,
        enableNewImageSizeCalculation: true,
        suffix: '{width="300" height="600"}',
    },
    {imageWithDimensions: true, enableNewImageSizeCalculation: false, suffix: '{height="600"}'},
    {imageWithDimensions: false, enableNewImageSizeCalculation: true, suffix: ''},
])(
    'should insert an uploaded image with size suffix "$suffix"',
    async ({imageWithDimensions, enableNewImageSizeCalculation, suffix}) => {
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
        vi.spyOn(imageDimensions, 'getImageDimensions').mockResolvedValue({
            width: 600,
            height: 1200,
        });
        const view = new EditorView({
            extensions: [
                FilesUploadPlugin,
                ReactRendererFacet.of(new ReactRenderStorage()),
                FileUploadHandlerFacet.of({
                    fn: async () => ({url: 'img.png'}),
                    imageWithDimensions,
                    enableNewImageSizeCalculation,
                }),
            ],
        });
        try {
            const file = new File([], 'photo.png', {type: 'image/png'});
            view.dispatch({effects: AddUploadWidgetEffect.of({files: [file], pos: 0})});
            await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT + 1);
            expect(view.state.doc.toString()).toBe('![photo.png](img.png)' + suffix);
        } finally {
            view.destroy();
        }
    },
);

it('should finish a pending upload at its current position after a language change', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    let finish!: (value: {url: string}) => void;
    const upload = vi.fn(
        () =>
            new Promise<{url: string}>((resolve) => {
                finish = resolve;
            }),
    );
    const view = new EditorView({
        doc: 'A B',
        extensions: [
            FilesUploadPlugin,
            ReactRendererFacet.of(new ReactRenderStorage()),
            FileUploadHandlerFacet.of({fn: upload}),
            codeMirrorPhrases(),
        ],
    });
    try {
        const file = new File([], 'photo.png', {type: 'image/png'});
        view.dispatch({effects: AddUploadWidgetEffect.of({files: [file], pos: 1})});
        setCodeMirrorPhrases(view, {Completions: 'Варианты автодополнения'});
        expect(view.dom.querySelector('.cm-file-upload-widget')).not.toBeNull();
        view.dispatch({changes: {from: 0, insert: 'New '}});
        finish({url: 'img.png'});
        await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT + 1);
        expect(view.state.doc.toString()).toBe('New A![photo.png](img.png) B');
        expect(upload).toHaveBeenCalledTimes(1);
    } finally {
        view.destroy();
    }
});

it.each(['close', 'delete'])('should skip image processing after %s', async (action) => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const dimensions = vi.spyOn(imageDimensions, 'getImageDimensions');
    const view = new EditorView({
        doc: ' AB',
        extensions: [
            FilesUploadPlugin,
            ReactRendererFacet.of(new ReactRenderStorage()),
            FileUploadHandlerFacet.of({
                fn: async () => ({url: 'img.png'}),
                imageWithDimensions: true,
            }),
        ],
    });
    const file = new File([], 'photo.png', {type: 'image/png'});
    view.dispatch({effects: AddUploadWidgetEffect.of({files: [file], pos: 1})});
    if (action === 'close') view.destroy();
    else view.dispatch({changes: {from: 0, to: 3}});
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT + 1);
    expect(dimensions).not.toHaveBeenCalled();
    expect(view.state.doc.toString()).toBe(action === 'close' ? ' AB' : '');
    if (action !== 'close') view.destroy();
});

it('should finish an upload in a view restored from saved state', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const upload = vi.fn(async () => ({url: 'img.png'}));
    const view = new EditorView({
        extensions: [
            FilesUploadPlugin,
            ReactRendererFacet.of(new ReactRenderStorage()),
            FileUploadHandlerFacet.of({fn: upload}),
        ],
    });
    const file = new File([], 'photo.png', {type: 'image/png'});
    view.dispatch({effects: AddUploadWidgetEffect.of({files: [file], pos: 0})});
    const saved = view.state;
    view.destroy();
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT + 1);
    const restored = new EditorView({state: saved});
    try {
        await vi.advanceTimersByTimeAsync(0);
        expect(restored.state.doc.toString()).toBe('![photo.png](img.png)');
        expect(upload).toHaveBeenCalledTimes(1);
    } finally {
        restored.destroy();
    }
});
