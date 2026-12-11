import type {EditorView} from '@gravity-ui/markdown-editor/cm/view.js';

import {ShowMarkupGptEffect} from '../effects';

export const showMarkupGpt = (view: EditorView) => {
    view.dispatch({effects: [ShowMarkupGptEffect.of(null)]});
};
