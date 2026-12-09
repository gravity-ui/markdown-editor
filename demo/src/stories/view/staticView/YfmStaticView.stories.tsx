import transform from '@diplodoc/transform/browser';
import {YfmStaticView, withCodeBlockActions} from '@gravity-ui/markdown-editor/view';
import type {StoryObj} from '@storybook/react';

import {markup} from '../../../defaults/content';
import '../../../defaults/preview-assets';
import {previewHighlighter} from '../../../defaults/preview-options';

const YFMViewer = withCodeBlockActions({
    lineWrappingButton: true,
})(YfmStaticView);

export const Story: StoryObj<typeof YFMViewer> = {
    args: {
        html: transform(markup, {
            highlighter: previewHighlighter,
            pluginConfiguration: {
                disable: ['underline', 'subscript'],
                options: {notes: {notesAutotitle: false}},
            },
        }).result.html,
    },
};
Story.storyName = 'Static view';

export default {
    title: 'View / YfmStaticView',
    component: YFMViewer,
};
