import {Provider} from '@gravity-ui/uikit';
import {EditorState} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {ExtensionsManager} from 'src/wysiwyg/core';

import {BaseSchemaSpecs} from '../../../../base/specs';
import {CodeBlockNodeAttr, CodeBlockSpecs, codeBlockType} from '../../CodeBlockSpecs';
import {codeBlockLineWrappingPlugin} from '../plugins/codeBlockLineWrappingPlugin';

import {CodeBlockToolbar} from './CodeBlockToolbar';

it('should keep the language selector mounted when the code language changes', () => {
    const {container, view, renderToolbar} = mountToolbar();
    const selector = container.querySelector('.g-md-code-block__select-button');
    expect(selector?.textContent).toBe('JavaScript');

    act(() => {
        view.dispatch(view.state.tr.setNodeAttribute(0, CodeBlockNodeAttr.Lang, 'ts'));
        renderToolbar();
    });

    expect(selector?.isConnected).toBe(true);
    expect(selector?.textContent).toBe('TypeScript');
});

it('should update the wrapping button without replacing the code block node', () => {
    const {container, view} = mountToolbar();
    const node = view.state.doc.nodeAt(0);
    const button = container.querySelector('[data-toolbar-item="code-block-wrapping"]');
    assert(button instanceof HTMLButtonElement);
    expect(button.getAttribute('aria-pressed')).toBe('false');

    act(() => button.click());
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(view.state.doc.nodeAt(0)).toBe(node);
});

it('should copy the latest code text after an edit', async () => {
    const {container, view, renderToolbar} = mountToolbar();
    const button = container.querySelector('button[aria-label="Copy"]');
    assert(button instanceof HTMLButtonElement);

    act(() => {
        view.dispatch(view.state.tr.insertText('2', 2));
        renderToolbar();
    });
    const writeText = vi.fn(async () => {});
    Object.assign(navigator, {clipboard: {writeText}});
    onTestFinished(() => {
        Reflect.deleteProperty(navigator, 'clipboard');
    });
    await act(async () => button.click());

    expect(writeText).toHaveBeenCalledWith('12');
});

it('should hide the copy tooltip on mobile without losing focus', async () => {
    const {container, renderToolbar} = mountToolbar();
    const button = container.querySelector('button[aria-label="Copy"]');
    assert(button instanceof HTMLButtonElement);
    await act(async () => button.focus());
    expect(document.querySelector('.g-action-tooltip')?.textContent).toBe('Copy');

    await act(async () => renderToolbar(true));
    expect(document.activeElement).toBe(button);
    expect(document.querySelector('.g-action-tooltip')).toBeNull();
    await act(async () => renderToolbar());
    expect(document.querySelector('.g-action-tooltip')?.textContent).toBe('Copy');
});

function mountToolbar() {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    const {schema} = new ExtensionsManager({
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(CodeBlockSpecs, {}),
    }).build();
    const doc = schema.topNodeType.create(null, [
        codeBlockType(schema).create({[CodeBlockNodeAttr.Lang]: 'js'}, schema.text('1')),
    ]);
    const view = new EditorView(document.createElement('div'), {
        state: EditorState.create({doc, plugins: [codeBlockLineWrappingPlugin()]}),
    });
    onTestFinished(() => {
        act(() => root.unmount());
        view.destroy();
        container.remove();
        vi.unstubAllGlobals();
    });

    const langItems = [
        {value: 'js', content: 'JavaScript'},
        {value: 'ts', content: 'TypeScript'},
    ];
    const mapping = {};
    function renderToolbar(mobile = false) {
        const node = view.state.doc.nodeAt(0);
        assert(node);
        root.render(
            <Provider mobile={mobile}>
                <CodeBlockToolbar
                    node={node}
                    pos={0}
                    editorView={view}
                    mapping={mapping}
                    langItems={langItems}
                    rerenderTooltip={renderToolbar}
                />
            </Provider>,
        );
    }

    act(renderToolbar);
    return {container, view, renderToolbar};
}
