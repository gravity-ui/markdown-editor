import type {Command} from '@gravity-ui/markdown-editor/cm/view';

import {showMarkupGpt} from './showMarkupGpt';

export const runMarkupGpt: Command = (view) => {
    if (view) showMarkupGpt(view);

    return true;
};
