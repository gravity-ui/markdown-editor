import {ThemeProvider} from '@gravity-ui/uikit';
import {EditorState} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {ReactRenderStorage, ReactRendererComponent} from 'src/common/react-renderer';
import {ExtensionsManager} from 'src/wysiwyg/core';

import {BaseSchemaSpecs} from '../../../base/specs';
import {ReactRendererExtension} from '../../../behavior/ReactRenderer';
import {BlockquoteSpecs} from '../../Blockquote/BlockquoteSpecs';
import {CodeBlockNodeAttr, codeBlockType} from '../CodeBlockSpecs';
import {CodeBlock, type CodeBlockOptions} from '../index';

import {getCodeBlockLangsState} from './plugins/codeBlockLangsPlugin';

it('should load languages on the first code block and enable the open selector', async () => {
    const {view, storage} = createEditor('');
    view.dispatch(view.state.tr.insertText('const n = 1'));
    await vi.dynamicImportSettled();
    expect(getCodeBlockLangsState(view.state).loaded).toBe(false);

    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const root = createRoot(document.createElement('div'));
    onTestFinished(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    });
    act(() => {
        root.render(
            <ThemeProvider>
                <ReactRendererComponent storage={storage} />
            </ThemeProvider>,
        );
        view.dispatch(
            view.state.tr.setBlockType(1, 1, codeBlockType(view.state.schema), {
                [CodeBlockNodeAttr.Lang]: 'js',
            }),
        );
    });
    const button = document.querySelector('.g-md-code-block__select-button button');
    assert(button instanceof HTMLButtonElement);
    expect(button.disabled).toBe(true);
    expect(view.dom.querySelector('code')?.textContent).toBe('const n = 1');

    await act(async () => vi.dynamicImportSettled());
    expect(button.isConnected).toBe(true);
    expect(button.disabled).toBe(false);
    expect(button.textContent).toContain('JavaScript');
    expect(view.dom.querySelector('.hljs-keyword')?.textContent).toBe('const');
});

it('should highlight code inside a quote when opening a document', async () => {
    const {view} = createEditor('> ```js\n> const n = 1\n> ```');
    await vi.dynamicImportSettled();
    expect(view.dom.querySelector('blockquote .hljs-keyword')?.textContent).toBe('const');
});

it('should retry a failed language import when the connection returns', async () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    vi.doMock('highlight.js/lib/core', () => {
        throw new Error('Offline');
    });
    onTestFinished(() => {
        online.mockRestore();
        vi.doUnmock('highlight.js/lib/core');
    });
    const {view} = createEditor('```js\nconst n = 1\n```');
    await vi.dynamicImportSettled();
    expect(view.dom.querySelector('code')?.textContent).toBe('const n = 1');
    expect(getCodeBlockLangsState(view.state).loaded).toBe(false);

    online.mockReturnValue(true);
    vi.doUnmock('highlight.js/lib/core');
    window.dispatchEvent(new Event('online'));
    await vi.dynamicImportSettled();
    expect(view.dom.querySelector('.hljs-keyword')?.textContent).toBe('const');
});

it.each(['registration', 'highlighting'])(
    'should keep editing and highlighting other blocks after a grammar error during %s',
    async (stage) => {
        const fail = (): never => {
            throw new Error('Invalid grammar');
        };
        const custom = vi.fn(() => ({
            get name() {
                return stage === 'registration' ? fail() : 'Custom';
            },
            contains: [],
            compilerExtensions: [fail],
        }));
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
        onTestFinished(() => {
            vi.useRealTimers();
        });
        const {view} = createEditor('```custom\nabc\n```\n\n```js\nconst n = 1\n```', {
            langs: {custom},
        });
        await vi.dynamicImportSettled();
        expect(view.dom.querySelector('.hljs-keyword')?.textContent).toBe('const');
        expect(custom).toHaveBeenCalled();
        custom.mockClear();

        await vi.advanceTimersByTimeAsync(2000);
        view.dispatch(view.state.tr.insertText('x', 1));
        await vi.dynamicImportSettled();
        expect(view.dom.querySelector('code')?.textContent).toBe('xabc');
        expect(view.dom.querySelector('.hljs-keyword')?.textContent).toBe('const');
        expect(custom).not.toHaveBeenCalled();
    },
);

function createEditor(markdown: string, options: CodeBlockOptions = {}) {
    const storage = new ReactRenderStorage();
    const {markupParser, plugins} = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(BlockquoteSpecs)
                .use(CodeBlock, options)
                .use(ReactRendererExtension, storage),
    }).build();
    const container = document.body.appendChild(document.createElement('div'));
    const view = new EditorView(container, {
        state: EditorState.create({doc: markupParser.parse(markdown), plugins}),
    });
    onTestFinished(() => {
        view.destroy();
        container.remove();
    });
    return {view, storage};
}
