import transform from '@diplodoc/transform/browser';
import '@diplodoc/transform/styles/base';
import type {StoryObj} from '@storybook/react';

import {ViewWithGallery} from './ViewWithGallery';
import {galleryMarkup} from './markup';

import '@diplodoc/file-extension/runtime/styles.css';

export const Story: StoryObj<typeof ViewWithGallery> = {
    args: {
        html: transform(galleryMarkup, {
            pluginConfiguration: {options: {notes: {notesAutotitle: false}}},
        }).result.html,
    },
};
Story.storyName = 'View gallery';

export default {
    title: 'View / Gallery',
    component: ViewWithGallery,
};
