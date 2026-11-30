import {keymap} from '@gravity-ui/markdown-editor/cm/view';

import type {CommonAnswer} from '../components/ErrorScreen/types';
import {gptHotKeys} from '../constants';
import type {GptWidgetOptions} from '../types';

import {runMarkupGpt} from './commands/gpt';
import {mGptPlugin} from './plugin';

export {mGptToolbarItem} from '../toolbar/markup/legacy';
export {showMarkupGpt, hideMarkupGpt} from './commands/gpt';

export function mGptExtension<
    AnswerData extends CommonAnswer = CommonAnswer,
    PromptData extends unknown = unknown,
>(props: GptWidgetOptions<AnswerData, PromptData>) {
    return [
        mGptPlugin(props).extension,
        keymap.of([
            {
                key: gptHotKeys.openGptKey,
                run: runMarkupGpt,
            },
        ]),
    ];
}
