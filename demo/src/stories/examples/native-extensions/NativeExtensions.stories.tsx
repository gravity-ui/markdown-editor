import type {StoryObj} from '@storybook/react';

import {NativeExtensionsDemo as component} from './Editor';

export const Story: StoryObj<typeof component> = {};
Story.storyName = 'Native extensions';

export default {
    title: 'Examples / Native extensions',
    component,
};
