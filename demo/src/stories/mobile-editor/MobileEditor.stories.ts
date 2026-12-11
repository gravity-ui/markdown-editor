import type {StoryObj} from '@storybook/react';

import {MobileEditor as component} from './MobileEditor';

export const Story: StoryObj<typeof component> = {parameters: {mobile: true}};
Story.storyName = 'Mobile editor';

export default {
    title: 'Experiments / Mobile editor',
    component,
};
