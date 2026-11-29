import type {Meta, StoryObj} from '@storybook/react';

import {ExampleDemo} from './Example';
import {content} from './content';

const meta = {
    title: 'Extensions / Example',
    component: ExampleDemo,
    args: {initial: content},
} satisfies Meta<typeof ExampleDemo>;
export default meta;

export const Example: StoryObj<typeof meta> = {};
export const Markup: StoryObj<typeof meta> = {args: {mode: 'markup'}};
