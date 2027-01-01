// @vitest-environment jsdom
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {EditorView} from '@gravity-ui/markdown-editor/cm/view';
import {Provider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {Simulate, act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {showMarkupGpt} from './commands/showMarkupGpt';
import {mGptExtension} from './extension';

it('should keep the GPT prompt draft when the markup language changes', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const toaster = new Toaster();
    onTestFinished(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    const extensions = mGptExtension({
        answerRender: () => <div />,
        onCustomPromptApply: async () => undefined,
        disabledPromptPlaceholder: 'Prompt',
    });
    function Editor() {
        const editor = useMarkdownEditor({
            initial: {mode: 'markup', toolbarVisible: false},
            markupConfig: {extensions},
        });
        return <MarkdownEditorView editor={editor} stickyToolbar={false} settingsVisible={false} />;
    }
    const render = (lang: 'en' | 'ru') =>
        act(async () =>
            root.render(
                <ToasterProvider toaster={toaster}>
                    <Provider lang={lang}>
                        <Editor />
                    </Provider>
                </ToasterProvider>,
            ),
        );

    await render('en');
    const content = container.querySelector<HTMLElement>('.cm-content');
    assert(content);
    const view = EditorView.findFromDOM(content);
    assert(view);
    await act(async () => showMarkupGpt(view));
    const prompt = () => document.querySelector<HTMLInputElement>('input[placeholder="Prompt"]');
    const input = prompt();
    assert(input);
    input.value = 'Shorten the text';
    act(() => Simulate.change(input));

    await render('ru');
    expect(view.state.phrase('Find')).toBe('Найти');
    expect(prompt()?.value).toBe('Shorten the text');
});
