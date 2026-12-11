import {isDefaultOrEmptySelection} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {type GptWidgetMeta, pluginKey} from '../plugins/GptWidgetPlugin/plugin-key';

export const runGpt: Command = (state, dispatch) => {
    if (!isDefaultOrEmptySelection(state.selection)) return false;

    const {selection: sel} = state;

    const meta: GptWidgetMeta = {action: 'show', from: sel.from, to: sel.to};
    const tr = state.tr.setMeta(pluginKey, meta);

    dispatch?.(tr.setSelection(TextSelection.create(tr.doc, sel.to)));

    return true;
};
