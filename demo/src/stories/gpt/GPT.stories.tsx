import type {StoryObj} from '@storybook/react';

import {GPT as component} from './GPT';

export const Story: StoryObj<typeof component> = {};
Story.storyName = 'GPT';

export const Compact: StoryObj<typeof component> = {args: {compact: true}};

export default {
    title: 'Experiments / GPT',
    component,
};
