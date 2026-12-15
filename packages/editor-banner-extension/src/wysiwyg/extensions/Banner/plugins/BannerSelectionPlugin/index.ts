import {
    type EditorState,
    NodeSelection,
    Plugin,
    PluginKey,
    Selection,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerContentClassName, bannerTitleClassName} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeType} from '../../BannerSpecs';

const textSelector = `.${bannerTitleClassName}, .${bannerContentClassName}`;
const key = new PluginKey<boolean>('banner-selection');

/** Whether the selection replaced a selected banner, as the one the core tooltip makes. */
export const wasBannerSelected = (state: EditorState) => Boolean(key.getState(state));

export const bannerSelectionPlugin = () =>
    new Plugin<boolean>({
        key,
        props: {
            handleDOMEvents: {
                mousedown(view, event) {
                    const {selection, doc} = view.state;
                    if (selection.empty || event.button !== 0 || event.shiftKey) return;
                    const {target, clientX, clientY} = event;
                    if (!(target instanceof Element) || !target.closest(textSelector)) return;

                    const hit = view.posAtCoords({left: clientX, top: clientY});
                    if (!hit || hit.pos < selection.from || hit.pos > selection.to) return;
                    view.dispatch(view.state.tr.setSelection(Selection.near(doc.resolve(hit.pos))));
                },
            },
        },
        state: {
            init: () => false,
            apply: (tr, value, {selection, schema}) =>
                tr.selectionSet
                    ? selection instanceof NodeSelection &&
                      selection.node.type === bannerNodeType(schema)
                    : value,
        },
    });
