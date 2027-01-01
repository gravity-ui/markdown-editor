import {history, redo, undo} from '@codemirror/commands';
import {EditorState, type Extension} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {afterEach, expect, it, onTestFinished, vi} from 'vitest';

import {ReactRenderStorage} from 'src/common/react-renderer';
import * as imageDimensions from 'src/common/utils/get-image-dimensions';

import {type FileUploadHandler, FileUploadHandlerFacet} from '../files-upload-facet';
import {codeMirrorPhrases, setCodeMirrorPhrases} from '../phrases';
import {ReactRendererFacet} from '../react-facet';

import {SUCCESS_UPLOAD_REMOVE_TIMEOUT} from './const';
import {AddUploadWidgetEffect} from './effects';
import {FilesUploadPlugin} from './plugin';
import * as widget from './widget';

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
    const {promise, resolve} = Promise.withResolvers<{url: string}>();
    const upload = vi.fn(() => promise);
    const view = createUploadView(upload);
    setCodeMirrorPhrases(view, {Completions: 'Варианты автодополнения'});
    expect(view.dom.querySelector('.cm-file-upload-widget')).not.toBeNull();
    view.dispatch({changes: {from: 0, insert: 'New '}});
    resolve({url: 'img.png'});
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('New A![photo.png](img.png) B');
    expect(upload).toHaveBeenCalledTimes(1);
});

it('should respect the application change filter when inserting file markup', async () => {
    const view = createUploadView(async () => ({url: 'img.png'}), {
        extension: EditorState.changeFilter.of((tr) => tr.newDoc.length <= 5),
    });
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('A B');
    expect(view.dom.querySelector('.cm-file-upload-widget')).toBeNull();
});

it('should keep file order when the second upload finishes first', async () => {
    const first = Promise.withResolvers<{url: string}>();
    const view = createUploadView(
        (file) =>
            file.name === 'photo.png' ? first.promise : Promise.resolve({url: 'second.png'}),
        {names: ['photo.png', 'next.png']},
    );
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('A ![next.png](second.png) B');
    first.resolve({url: 'first.png'});
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('A![photo.png](first.png) ![next.png](second.png) B');
});

it('should retry a failed upload after a language change', async () => {
    const upload = vi
        .fn(async () => ({url: 'img.png'}))
        .mockRejectedValueOnce(new Error('offline'));
    const view = createUploadView(upload);
    await vi.advanceTimersByTimeAsync(0);
    setCodeMirrorPhrases(view, {Completions: 'Варианты автодополнения'});
    const render = vi.spyOn(widget, 'renderWidget');
    view.state.facet(ReactRendererFacet).getItems()[0].render();
    const props = render.mock.calls[0][1];
    expect(props.status).toBe('error');
    props.onReUploadClick();
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('A![photo.png](img.png) B');
    expect(upload).toHaveBeenCalledTimes(2);
});

it('should finish a pending upload only once after restoring during image measurement', async () => {
    const size = Promise.withResolvers<{width: number; height: number}>();
    const measure = vi.spyOn(imageDimensions, 'getImageDimensions').mockReturnValue(size.promise);
    const view = createUploadView(async () => ({url: 'img.png'}), {imageWithDimensions: true});
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(measure).toHaveBeenCalledTimes(1);
    view.setState(view.state);
    await vi.advanceTimersByTimeAsync(0);
    size.resolve({width: 100, height: 100});
    await vi.advanceTimersByTimeAsync(0);
    expect(view.state.doc.toString()).toBe('A![photo.png](img.png){height="100"} B');
    expect(measure).toHaveBeenCalledTimes(1);
});

it('should finish one upload in both live views of a saved document', async () => {
    const upload = vi.fn(async () => ({url: 'img.png'}));
    const first = createUploadView(upload);
    const second = new EditorView({state: first.state});
    onTestFinished(() => second.destroy());
    const storage = first.state.facet(ReactRendererFacet);
    expect(storage.getItems()).toHaveLength(2);
    second.dispatch({changes: {from: 0, insert: 'New '}});
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(first.state.doc.toString()).toBe('A![photo.png](img.png) B');
    expect(second.state.doc.toString()).toBe('New A![photo.png](img.png) B');
    expect(upload).toHaveBeenCalledTimes(1);
    expect(storage.getItems()).toHaveLength(0);
});

it('should restore pending uploads on redo without uploading again', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const upload = vi.fn(async (file: File) => ({url: file.name}));
    const view = new EditorView({
        doc: 'AB',
        extensions: [
            history(),
            FilesUploadPlugin,
            ReactRendererFacet.of(new ReactRenderStorage()),
            FileUploadHandlerFacet.of({fn: upload}),
        ],
    });
    onTestFinished(() => view.destroy());
    const files = ['one.png', 'two.png'].map((name) => new File([], name, {type: 'image/png'}));
    view.dispatch({
        changes: {from: 1, insert: '  '},
        effects: AddUploadWidgetEffect.of({files, pos: 1}),
    });
    expect(undo(view)).toBe(true);
    await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
    expect(view.state.doc.toString()).toBe('AB');
    expect(view.dom.querySelector('.cm-file-upload-widget')).toBeNull();
    expect(redo(view)).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(view.state.doc.toString()).toBe('A![one.png](one.png) ![two.png](two.png) B');
    expect(upload).toHaveBeenCalledTimes(2);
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

it.each(['same', 'new'])(
    'should finish an upload after restoring state in the %s view',
    async (target) => {
        const upload = vi.fn(async () => ({url: 'img.png'}));
        const view = createUploadView(upload);
        const saved = view.state;
        if (target === 'same') view.setState(EditorState.create({doc: 'Other'}));
        else view.destroy();
        await vi.advanceTimersByTimeAsync(SUCCESS_UPLOAD_REMOVE_TIMEOUT);
        const restored = target === 'same' ? view : new EditorView({state: saved});
        if (target === 'same') {
            expect(view.state.doc.toString()).toBe('Other');
            view.setState(saved);
        } else onTestFinished(() => restored.destroy());
        await vi.advanceTimersByTimeAsync(0);
        expect(restored.state.doc.toString()).toBe('A![photo.png](img.png) B');
        expect(upload).toHaveBeenCalledTimes(1);
    },
);

function createUploadView(
    fn: FileUploadHandler,
    {
        extension = [],
        names = ['photo.png'],
        imageWithDimensions = false,
    }: {
        extension?: Extension;
        names?: string[];
        imageWithDimensions?: boolean;
    } = {},
) {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const view = new EditorView({
        doc: 'A' + ' '.repeat(names.length) + 'B',
        extensions: [
            FilesUploadPlugin,
            ReactRendererFacet.of(new ReactRenderStorage()),
            FileUploadHandlerFacet.of({fn, imageWithDimensions}),
            codeMirrorPhrases(),
            extension,
        ],
    });
    onTestFinished(() => view.destroy());
    const files = names.map((name) => new File([], name, {type: 'image/png'}));
    view.dispatch({effects: AddUploadWidgetEffect.of({files, pos: 1})});
    return view;
}
