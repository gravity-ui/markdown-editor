import {EditorView} from '@codemirror/view';
import {afterEach, expect, it, vi} from 'vitest';

import {ReactRenderStorage} from 'src/common/react-renderer';
import * as imageDimensions from 'src/common/utils/get-image-dimensions';

import {FileUploadHandlerFacet} from '../files-upload-facet';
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
