import type {StoryObj} from '@storybook/react';

import {CodeBlockDemo as component} from './CodeBlock';

export const Story: StoryObj<typeof component> = {
    args: {
        lineWrappingToggle: false,
        lineNumbersByDefault: false,
    },
};
Story.storyName = 'Code block';

export default {
    title: 'Examples / Code block',
    component,
};
