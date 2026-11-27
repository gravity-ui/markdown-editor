import type {StoryObj} from '@storybook/react';

import {WysiwygOnly as component} from './WysiwygOnly';

export const Default: StoryObj<typeof component> = {
    args: {mobile: false},
};
Default.storyName = 'WYSIWYG only';

export default {
    title: 'Examples / WYSIWYG only',
    component,
    parameters: {
        controls: {exclude: ['initialMarkup', 'viewWidth']},
    },
};
