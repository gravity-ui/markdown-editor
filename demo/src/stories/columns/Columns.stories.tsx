import type {Meta, StoryObj} from '@storybook/react';

import {ColumnsExample} from './Columns';

export default {
    title: 'Extensions / Landing / Columns',
    component: ColumnsExample,
} satisfies Meta<typeof ColumnsExample>;
export const Columns: StoryObj<typeof ColumnsExample> = {};
export const ColumnsGridTemp: StoryObj<typeof ColumnsExample> = {
    name: 'Columns with grid (temp)',
    args: {grid: true},
};
