import type {StoryObj} from '@storybook/react';

import {DynamicDirectivesDemo as component} from './Editor';

export const Story: StoryObj<typeof component> = {};
Story.storyName = 'Dynamic directives';

export default {
    title: 'Examples / Dynamic directives',
    component,
};
