import type {EditorView} from '@codemirror/view';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {Logger} from 'src/common/logger';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {DirectiveSyntaxContext} from 'src/common/utils/directive';

import {createCodemirror} from './create';

function createFilesDataTransfer(files: File[]): DataTransfer {
    const fileList = files as unknown as FileList;

    return {
        dropEffect: 'none',
        effectAllowed: 'all',
        files: fileList,
        items: [] as unknown as DataTransferItemList,
        types: ['Files'],
        clearData: () => undefined,
        getData: () => '',
        setData: () => undefined,
        setDragImage: () => undefined,
    } as DataTransfer;
}

function dispatchPasteWithFiles(view: EditorView, files: File[]) {
    const event = new Event('paste', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'clipboardData', {
        value: createFilesDataTransfer(files),
    });

    view.contentDOM.dispatchEvent(event);
}

function dispatchDropWithFiles(view: EditorView, files: File[]) {
    vi.spyOn(view, 'posAtCoords').mockReturnValue(0);

    const event = new MouseEvent('drop', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'dataTransfer', {
        value: createFilesDataTransfer(files),
    });

    view.contentDOM.dispatchEvent(event);
}

function createView(uploadHandler: (file: File) => Promise<{url: string}>) {
    return createCodemirror({
        doc: '',
        placeholder: '',
        logger: new Logger(),
        onCancel: () => undefined,
        onSubmit: () => undefined,
        onChange: () => undefined,
        onDocChange: () => undefined,
        onScroll: () => undefined,
        reactRenderer: new ReactRenderStorage(),
        uploadHandler,
        directiveSyntax: new DirectiveSyntaxContext(undefined),
        preserveEmptyRows: false,
        searchPanel: false,
    });
}

describe('createCodemirror file upload integration', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should start file upload on paste when upload handler is enabled', () => {
        const file = new File(['test'], 'test.txt', {type: 'text/plain'});
        const uploadHandler = vi.fn(() => new Promise<{url: string}>(() => undefined));
        const view = createView(uploadHandler);

        dispatchPasteWithFiles(view, [file]);

        expect(uploadHandler).toHaveBeenCalledTimes(1);
        expect(uploadHandler).toHaveBeenCalledWith(file);
        expect(view.state.sliceDoc()).toBe(' ');

        view.destroy();
    });

    it('should start file upload on drop when upload handler is enabled', () => {
        const file = new File(['test'], 'test.txt', {type: 'text/plain'});
        const uploadHandler = vi.fn(() => new Promise<{url: string}>(() => undefined));
        const view = createView(uploadHandler);

        dispatchDropWithFiles(view, [file]);

        expect(uploadHandler).toHaveBeenCalledTimes(1);
        expect(uploadHandler).toHaveBeenCalledWith(file);
        expect(view.state.sliceDoc()).toBe(' ');

        view.destroy();
    });
});
