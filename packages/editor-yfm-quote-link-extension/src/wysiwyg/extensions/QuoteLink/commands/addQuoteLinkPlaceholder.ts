import type {Command} from '@gravity-ui/markdown-editor/pm/state';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {addPlaceholder} from '../PlaceholderWidget/descriptor';

export const addQuoteLinkPlaceholder =
    (deps: ExtensionDeps): Command =>
    (state, dispatch) => {
        dispatch?.(addPlaceholder(state.tr, deps).scrollIntoView());
        return true;
    };
