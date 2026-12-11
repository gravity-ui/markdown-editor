import type {Extension} from '@gravity-ui/markdown-editor/cm/state.js';
import {keymap} from '@gravity-ui/markdown-editor/cm/view.js';

import {gptHotKeys} from '../constants';
import type {CommonAnswer, GptWidgetOptions} from '../types';

import {runMarkupGpt} from './commands/runMarkupGpt';
import {mGptPlugin} from './plugin';

export function mGptExtension<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
>(props: GptWidgetOptions<AnswerData, PromptData>) {
    const extensions: Extension[] = [
        mGptPlugin(props).extension,
        keymap.of([
            {
                key: gptHotKeys.openGptKey,
                run: runMarkupGpt,
            },
        ]),
    ];
    return extensions;
}
