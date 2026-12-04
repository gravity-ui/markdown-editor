import {composeStories} from '@storybook/react';

import * as stories from '../../../src/stories/examples/table-cell-selection/TableCellSelection.stories';

export const {Story: TableCellSelection} = composeStories(stories);
