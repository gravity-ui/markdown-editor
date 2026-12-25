// @vitest-environment jsdom
import {useState} from 'react';

import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';
import {
    ReactRenderStorage,
    ReactRendererComponent,
} from '@gravity-ui/markdown-editor/common/react-utils';
import {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {ReactRendererExtension, SharedState} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {ThemeProvider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {YfmHtmlBlock, type YfmHtmlBlockOptions} from '../../YfmHtmlBlock';
import {YfmHtmlBlockAttrs} from '../../YfmHtmlBlockSpecs/const';

const findIframe = () => {
    const iframe = document.querySelector<HTMLIFrameElement>(
        '.g-md-yfm-html-block-nodeview__content',
    );
    if (!iframe) throw new Error('Preview iframe is missing');
    return iframe;
};

const parseSrcdoc = () => new DOMParser().parseFromString(findIframe().srcdoc, 'text/html');

// jsdom does not navigate to srcdoc: it fires one load right after the iframe is attached
const waitForLoad = (iframe: HTMLIFrameElement) =>
    act(
        () =>
            new Promise<void>((resolve) => {
                iframe.addEventListener('load', () => resolve(), {once: true});
            }),
    );

describe('YfmHtmlBlock preview', () => {
    let view: EditorView;
    let root: Root;
    let editorContainer: HTMLDivElement;
    let rendererContainer: HTMLDivElement;
    let setTheme: (theme: string) => void;

    const disposeOnload = vi.fn<() => void>();
    const onload = vi.fn<NonNullable<IHTMLIFrameElementConfig['onload']>>();

    const useConfig = (): IHTMLIFrameElementConfig => {
        const [theme, setThemeState] = useState('dark');
        setTheme = setThemeState;
        return {
            classNames: ['themed', theme],
            styles: {'--test-color': theme, 'font-family': '"Test Font", serif'},
            onload,
        };
    };

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                disconnect() {}
            },
        );
        disposeOnload.mockReset();
        onload.mockReset().mockReturnValue(disposeOnload);
    });

    function render(options: YfmHtmlBlockOptions) {
        const storage = new ReactRenderStorage();
        const {schema, plugins, nodeViews, markupParser} = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(SharedState)
                    .use(ReactRendererExtension, storage)
                    .use(YfmHtmlBlock, options),
        }).build();
        editorContainer = document.createElement('div');
        rendererContainer = document.createElement('div');
        document.body.append(editorContainer, rendererContainer);
        root = createRoot(rendererContainer);
        view = new EditorView(editorContainer, {
            nodeViews,
            state: EditorState.create({
                schema,
                plugins,
                doc: markupParser.parse('::: html\n<p>Quoted message</p>\n:::'),
            }),
        });

        act(() => {
            root.render(
                <ThemeProvider>
                    <ReactRendererComponent storage={storage} />
                </ThemeProvider>,
            );
        });
    }

    afterEach(() => {
        act(() => {
            root.unmount();
            view.destroy();
        });
        editorContainer.remove();
        rendererContainer.remove();
        vi.unstubAllGlobals();
    });

    it('should add the theme to srcdoc before load and call onload after it', async () => {
        render({useConfig});
        const iframe = findIframe();
        const {body} = parseSrcdoc();

        expect(body.className).toBe('themed dark');
        expect(body.style.getPropertyValue('--test-color')).toBe('dark');
        expect(body.style.fontFamily).toBe('"Test Font", serif');
        expect(body.textContent).toContain('Quoted message');
        expect(onload).not.toHaveBeenCalled();

        await waitForLoad(iframe);

        expect(onload.mock.calls).toEqual([[iframe]]);
    });

    it('should update srcdoc when the theme changes', () => {
        render({useConfig});

        act(() => setTheme('light'));

        const {body} = parseSrcdoc();
        expect(body.className).toBe('themed light');
        expect(body.style.getPropertyValue('--test-color')).toBe('light');
    });

    it('should clean up onload before the next call when the iframe reloads', async () => {
        render({useConfig});
        const iframe = findIframe();
        await waitForLoad(iframe);

        act(() => {
            iframe.dispatchEvent(new Event('load'));
        });

        expect(onload).toHaveBeenCalledTimes(2);
        expect(disposeOnload).toHaveBeenCalledTimes(1);
        expect(disposeOnload.mock.invocationCallOrder[0]).toBeLessThan(
            onload.mock.invocationCallOrder[1],
        );
    });

    it('should clean up onload and load a new iframe when html changes', async () => {
        render({useConfig});
        const iframe = findIframe();
        await waitForLoad(iframe);

        act(() => {
            view.dispatch(
                view.state.tr.setNodeAttribute(0, YfmHtmlBlockAttrs.srcdoc, '<p>Edited</p>'),
            );
        });

        const nextIframe = findIframe();
        expect(nextIframe).not.toBe(iframe);
        expect(parseSrcdoc().body.textContent).toBe('Edited');
        expect(disposeOnload).toHaveBeenCalledTimes(1);

        await waitForLoad(nextIframe);

        expect(onload.mock.calls).toEqual([[iframe], [nextIframe]]);
    });

    it('should clean up onload when the block is removed', async () => {
        render({useConfig});
        await waitForLoad(findIframe());

        act(() => {
            view.dispatch(view.state.tr.delete(0, view.state.doc.content.size));
        });

        expect(disposeOnload).toHaveBeenCalledTimes(1);
    });

    it('should open the editor on double click when onload throws', async () => {
        const handleError = vi.fn((event: ErrorEvent) => event.preventDefault());
        window.addEventListener('error', handleError);
        onload.mockImplementation(() => {
            throw new Error('onload failed');
        });
        render({useConfig});
        const iframe = findIframe();
        await waitForLoad(iframe);
        window.removeEventListener('error', handleError);

        act(() => {
            iframe.contentDocument?.dispatchEvent(new MouseEvent('dblclick'));
        });

        expect(handleError).toHaveBeenCalled();
        expect(
            document.querySelector('.g-md-yfm-html-block-nodeview__body_editing'),
        ).not.toBeNull();
    });

    it('should sanitize head and body separately and keep the theme', () => {
        render({
            useConfig,
            head: '<base target="_blank">',
            sanitize: {
                head: (html) => `${html}<meta name="clean-head">`,
                body: (html) => html.replace(/<[^>]+>/g, ''),
            },
        });

        const {head, body} = parseSrcdoc();
        expect(head.innerHTML).toBe('<base target="_blank"><meta name="clean-head">');
        expect(body.innerHTML.trim()).toBe('Quoted message');
        expect(body.className).toBe('themed dark');
    });

    it('should show plain html without useConfig', () => {
        render({});

        const {body} = parseSrcdoc();
        expect(body.attributes).toHaveLength(0);
        expect(body.textContent).toContain('Quoted message');
    });
});
