import {
    type EditorState,
    NodeSelection,
    Plugin,
    PluginKey,
} from '@gravity-ui/markdown-editor/pm/state.js';

import {bannerNodeType} from '../../BannerSpecs';

const key = new PluginKey<boolean>('banner-selection');

/** Whether the selection replaced a selected banner, as the one the core tooltip makes. */
export const wasBannerSelected = (state: EditorState) => Boolean(key.getState(state));

export const bannerSelectionPlugin = () =>
    new Plugin<boolean>({
        key,
        state: {
            init: () => false,
            apply: (tr, value, {selection, schema}) =>
                tr.selectionSet
                    ? selection instanceof NodeSelection &&
                      selection.node.type === bannerNodeType(schema)
                    : value,
        },
    });
