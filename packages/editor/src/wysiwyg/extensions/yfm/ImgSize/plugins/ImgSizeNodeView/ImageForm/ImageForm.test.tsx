import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {Simulate, act} from 'react-dom/test-utils';
import {expect, it, vi} from 'vitest';

import {WysiwygEditor} from 'src/wysiwyg/core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';

import {ImgSizeSpecs} from '../../../ImgSizeSpecs';

import {ImageForm} from './ImageForm';

it('should preserve image dimensions when only the title changes', async () => {
    const editor = new WysiwygEditor({
        initialContent: '![](img.png "Old title"){width="2.5rem" height="25%"}',
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(ImgSizeSpecs, {}),
    });
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    const updateAttributes = vi.fn();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    try {
        await act(async () => {
            root.render(
                <Provider>
                    <ImageForm
                        node={editor.doc.child(0).child(0)}
                        anchorElement={container}
                        updateAttributes={updateAttributes}
                        unsetEdit={vi.fn()}
                        view={editor.view}
                    />
                </Provider>,
            );
        });
        const title = document.querySelector<HTMLInputElement>('input[value="Old title"]');
        if (!title) throw new Error('Image title input is missing');
        await act(async () => {
            title.value = 'New title';
            Simulate.change(title);
        });
        await act(async () => Simulate.keyDown(title, {key: 'Enter'}));
        expect(updateAttributes).toHaveBeenCalledWith(
            {title: 'New title', alt: '', width: '2.5rem', height: '25%'},
            [],
        );
    } finally {
        await act(async () => root.unmount());
        container.remove();
        editor.destroy();
        vi.unstubAllGlobals();
    }
});
