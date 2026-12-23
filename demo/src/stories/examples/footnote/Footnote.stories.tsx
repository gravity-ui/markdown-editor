import type {StoryObj} from '@storybook/react';

import {PlaygroundMini as component} from '../../../components/PlaygroundMini';
import {args} from '../../../defaults/args';

const markup = `
&nbsp;

## Footnotes on Diplodoc terms

The rate is 15%[*](*rate).

Read the [release notes](*notes) before the update.

The second reference to the rate[*](*rate) opens the same definition.

[*rate]: The rate applies from **January**. See the [pricing page](https://example.com).

[*notes]: The notes list every change in this version.
`.trim();

export const Story: StoryObj<typeof component> = {
    args: {
        ...args,
        initial: markup,
        initialEditor: 'markup',
        initialSplitModeEnabled: true,
        splitModeOrientation: 'horizontal',
        stickyToolbar: false,
    },
};
Story.storyName = 'Footnote';

export default {
    title: 'Examples / Footnote',
    component,
};
