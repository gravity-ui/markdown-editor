import transform from '@diplodoc/transform/browser';
import type {StoryObj} from '@storybook/react';

import '../../../defaults/preview-assets';
import {previewHighlighter, previewPreset} from '../../../defaults/preview-options';

import {ViewWithGallery} from './ViewWithGallery';
import {galleryMarkup} from './markup';

export const Story: StoryObj<typeof ViewWithGallery> = {
    args: {
        html: transform(galleryMarkup, {
            enableMarkdownAttrs: true,
            highlighter: previewHighlighter,
            pluginConfiguration: previewPreset,
        }).result.html,
    },
};
Story.storyName = 'View gallery';

export default {
    title: 'View / Gallery',
    component: ViewWithGallery,
};
