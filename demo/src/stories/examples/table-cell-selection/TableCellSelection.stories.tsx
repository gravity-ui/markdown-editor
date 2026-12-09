import type {StoryObj} from '@storybook/react';

import {TableCellSelectionDemo as component} from './TableCellSelection';

export const Story: StoryObj<typeof component> = {
    args: {controls: true, cellBackground: true},
};
Story.storyName = 'Table cell selection';

export default {
    title: 'Examples / Table cell selection',
    component,
    parameters: {controls: {include: ['controls', 'cellBackground']}},
};
