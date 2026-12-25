import type {StoryObj} from '@storybook/react';

import {DynamicExtensionsExample as component} from './DynamicExtensions';

export const Story: StoryObj<typeof component> = {
    args: {},
};
Story.storyName = 'Dynamic Extensions';

export default {
    title: 'Examples / Dynamic Extensions',
    component,
};
