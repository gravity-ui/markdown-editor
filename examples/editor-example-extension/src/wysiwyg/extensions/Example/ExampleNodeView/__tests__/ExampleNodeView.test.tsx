// @vitest-environment jsdom
import {
    ReactRenderStorage,
    ReactRendererComponent,
    ReactRendererExtension,
} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/ReactRenderer/index.js';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {EditorState, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {createRoot} from 'react-dom/client';
import {expect, it, vi} from 'vitest';

import {Example} from '../../Example';

it('should render the label inside the block and remove it with the node view', async () => {
    const storage = new ReactRenderStorage();
    const {schema, markupParser, plugins, nodeViews} = new ExtensionsManager({
        extensions: (builder) =>
            builder.use(BaseSchemaSpecs, {}).use(ReactRendererExtension, storage).use(Example, {}),
    }).build();
    const doc = markupParser.parse('Notes\n\n:::example\nBody\n:::');
    const view = new EditorView(null, {
        state: EditorState.create({schema, doc, plugins}),
        nodeViews,
    });
    const root = createRoot(document.createElement('div'));
    try {
        root.render(<ReactRendererComponent storage={storage} />);
        const block = view.dom.querySelector('.g-md-example-nodeview');
        await vi.waitFor(() => expect(block?.textContent).toBe('ExampleBody'));
        view.dispatch(view.state.tr.setSelection(TextSelection.atEnd(doc)));
        await vi.waitFor(() => expect(block?.textContent).toBe('Editing exampleBody'));
    } finally {
        view.destroy();
        root.unmount();
    }
    expect(storage.getItems()).toHaveLength(0);
});
