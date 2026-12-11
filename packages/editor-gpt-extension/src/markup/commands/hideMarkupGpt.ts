import type {EditorView} from '@gravity-ui/markdown-editor/cm/view.js';

import {HideMarkupGptEffect} from '../effects';

export const hideMarkupGpt = (view: EditorView) => {
    view.dispatch({effects: [HideMarkupGptEffect.of(null)]});
};
