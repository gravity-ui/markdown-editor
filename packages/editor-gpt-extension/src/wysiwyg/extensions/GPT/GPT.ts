import {getReactRendererFromState} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/ReactRenderer/ReactRenderer.js';
import type {Action, ExtensionBuilder} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {gptHotKeys} from '../../../constants';
import type {CommonAnswer, GptWidgetOptions} from '../../../types';

import {runGpt} from './commands/runGpt';
import {gptActionName} from './const';
import {gptWidgetPlugin} from './plugins/GptWidgetPlugin/GptWidgetPlugin';

export const gptExtension = <
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
>(
    builder: ExtensionBuilder,
    options: GptWidgetOptions<AnswerData, PromptData>,
) => {
    builder.addAction(gptActionName, () => ({
        isActive: () => false,
        isEnable: runGpt,
        run: runGpt,
    }));
    builder.addPlugin(({serializer, markupParser}) => {
        return gptWidgetPlugin({
            ...options,
            getRenderer: getReactRendererFromState,
            serializer,
            parser: markupParser,
        });
    });
    builder.addKeymap(
        () => ({
            [gptHotKeys.openGptKey]: runGpt,
        }),
        builder.Priority.VeryLow,
    );
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [gptActionName]: Action<{}>;
        }
    }
}
