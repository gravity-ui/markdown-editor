import type {StoryObj} from '@storybook/react';

import {EditorInEditor as component} from './EditorInEditor';
import {initialContent} from './content';

export const Story: StoryObj<typeof component> = {args: {initial: initialContent}};
Story.storyName = 'Editor in editor';

export const Markup: StoryObj<typeof component> = {args: {initial: initialContent, mode: 'markup'}};

export default {
    component,
    title: 'Experiments / Editor in editor',
};
