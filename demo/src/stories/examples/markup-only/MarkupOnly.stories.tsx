import type {StoryObj} from '@storybook/react';

import {MarkupOnly as component} from './MarkupOnly';

export const Default: StoryObj<typeof component> = {
    args: {
        mobile: false,
        splitModeEnabled: false,
        enableSubmitInPreview: true,
        hidePreviewAfterSubmit: false,
    },
};
Default.storyName = 'Markup only';

export default {
    title: 'Examples / Markup only',
    component,
    argTypes: {onSubmit: {action: 'submit'}},
    parameters: {
        controls: {exclude: ['initialMarkup', 'viewWidth', 'onSubmit']},
    },
};
