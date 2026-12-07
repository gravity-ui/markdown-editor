import type {StoryObj} from '@storybook/react';

import {DualModeExample, MarkupOnlyExample} from './ModeContexts';

export const DualMode: StoryObj = {};
export const MarkupOnly: StoryObj = {render: MarkupOnlyExample};

export default {
    title: 'Examples / Mode contexts',
    component: DualModeExample,
};
