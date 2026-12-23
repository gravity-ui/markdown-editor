import {Provider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import {ReactRenderStorage, ReactRendererComponent} from 'src/common/react-renderer';
import {WysiwygEditor} from 'src/wysiwyg/core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';

import {ImgSize} from '../..';

const initialContent = '![](img.png){width="50%" height="5em"}';

let editor: WysiwygEditor;
let root: Root;
let handle: Element;
const onDocChange = vi.fn();

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.useFakeTimers();
    onDocChange.mockClear();
    const storage = new ReactRenderStorage();
    editor = new WysiwygEditor({
        initialContent,
        onDocChange,
        extensions: (builder) =>
            builder.use(BaseSchemaSpecs, {}).use(ReactRendererExtension, storage).use(ImgSize, {}),
    });
    root = createRoot(document.createElement('div'));
    act(() =>
        root.render(
            <Provider>
                <ReactRendererComponent storage={storage} />
            </Provider>,
        ),
    );
    const image = editor.dom.querySelector('img[src="img.png"]');
    const rightHandle = editor.dom.querySelector('.g-md-resizable__resizer-wrapper_right');
    if (!image || !rightHandle) throw new Error('Image or resize handle is missing');
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 80));
    handle = rightHandle;
});

afterEach(() => {
    act(() => root.unmount());
    editor.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it.each([
    {pending: 'animation frame', elapsed: 0},
    {pending: 'mousemove', elapsed: 35},
])('should save the release position with a pending $pending', ({elapsed}) => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mousemove', 110);
    act(() => vi.advanceTimersByTime(elapsed));
    mouse(document, 'mousemove', 140);
    mouse(document, 'mouseup', 150);
    expect(editor.getValue()).toBe('![](img.png){width="150" height="120"}');

    onDocChange.mockClear();
    act(() => vi.advanceTimersByTime(100));
    expect(onDocChange).not.toHaveBeenCalled();
});

it('should update the size during a drag even when the last move was recent', () => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mousemove', 110);
    act(() => vi.advanceTimersByTime(35));
    mouse(document, 'mousemove', 150);
    act(() => vi.advanceTimersByTime(40));
    const valueWhileDragging = editor.getValue();
    mouse(document, 'mouseup', 150);
    expect(valueWhileDragging).toBe('![](img.png){width="150" height="120"}');
});

it('should cancel a pending resize when the image view unmounts', () => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mousemove', 140);
    act(() => root.render(null));
    act(() => vi.advanceTimersByTime(100));
    mouse(document, 'mouseup', 150);
    expect(editor.getValue()).toBe(initialContent);
    expect(onDocChange).not.toHaveBeenCalled();
});

it('should cancel the previous resize when another one starts', () => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mousemove', 140);
    mouse(handle, 'mousedown', 150);
    mouse(document, 'mouseup', 150);
    act(() => vi.advanceTimersByTime(100));
    expect(editor.getValue()).toBe(initialContent);
});

it('should preserve alt text updated during a resize', () => {
    mouse(handle, 'mousedown', 100);
    act(() => {
        const {view} = editor;
        view.dispatch(view.state.tr.setNodeAttribute(1, 'alt', 'Updated'));
    });
    mouse(document, 'mouseup', 150);
    expect(editor.getValue()).toBe('![Updated](img.png){width="150" height="120"}');
});

it('should keep the source dimensions when clicking the resize handle', () => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mouseup', 100);
    expect(editor.getValue()).toBe(initialContent);
    expect(onDocChange).not.toHaveBeenCalled();
});

it('should skip a second update when the final size has already been applied', () => {
    mouse(handle, 'mousedown', 100);
    mouse(document, 'mousemove', 150);
    act(() => vi.advanceTimersByTime(100));
    mouse(document, 'mouseup', 150);
    expect(onDocChange).toHaveBeenCalledTimes(1);
});

function mouse(target: EventTarget, type: string, clientX: number) {
    act(() => {
        target.dispatchEvent(new MouseEvent(type, {clientX, bubbles: true, cancelable: true}));
    });
}
