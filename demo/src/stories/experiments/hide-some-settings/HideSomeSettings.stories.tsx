import type {StoryObj} from '@storybook/react';

import {HideSomeSettingsDemo as component} from './HideSomeSettings';

export const Story: StoryObj<typeof component> = {
    args: {settings: ['toolbar']},
};
Story.storyName = 'Hide some settings';

export default {
    title: 'Experiments / HideSomeSettings',
    component,
};
