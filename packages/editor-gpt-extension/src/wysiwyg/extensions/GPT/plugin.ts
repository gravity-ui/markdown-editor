import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

import type {CommonAnswer} from '../../../components/ErrorScreen/types';
import {WIDGET_DECO_CLASS_NAME, WIDGET_DECO_SPEC_FLAG} from '../../../constants';
import {isEmptyGptPrompts} from '../../../utils';

import {pluginKey} from './plugin-key';
import type {GptWidgetMeta} from './plugin-key';
import type {GptWidgetDecoViewParams} from './view';
import {GptWidgetDecoView} from './view';

export {pluginKey};
export type {GptWidgetMeta};

export const gptWidgetPlugin = <
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
>(
    params: GptWidgetDecoViewParams<AnswerData, PromptData>,
): Plugin => {
    return new Plugin({
        key: pluginKey,
        state: {
            init: () => DecorationSet.empty,
            apply: (tr, decos) => {
                const meta = tr.getMeta(pluginKey) as GptWidgetMeta | undefined;
                const paramsGpt = params;

                if (meta?.action === 'show') {
                    paramsGpt.disablePromptPresets = false;

                    if (meta.to === meta.from) {
                        const spanElem = document.createElement('span');
                        spanElem.className = WIDGET_DECO_CLASS_NAME;
                        spanElem.textContent = ' ';

                        paramsGpt.disablePromptPresets = true;

                        if (isEmptyGptPrompts(paramsGpt, true)) return DecorationSet.empty;

                        return DecorationSet.create(tr.doc, [
                            Decoration.widget(meta.from, spanElem, {
                                [WIDGET_DECO_SPEC_FLAG]: true,
                            }),
                        ]);
                    }

                    if (isEmptyGptPrompts(paramsGpt, false)) return DecorationSet.empty;

                    return DecorationSet.create(tr.doc, [
                        Decoration.inline(
                            meta.from,
                            meta.to,
                            {nodeName: 'span', class: WIDGET_DECO_CLASS_NAME},
                            {[WIDGET_DECO_SPEC_FLAG]: true},
                        ),
                    ]);
                }

                if (meta?.action === 'hide') {
                    paramsGpt.disablePromptPresets = false;

                    return DecorationSet.empty;
                }

                return decos.map(tr.mapping, tr.doc);
            },
        },
        props: {
            decorations: (state) => pluginKey.getState(state),
        },
        view: (view) => new GptWidgetDecoView(view, params),
    });
};
