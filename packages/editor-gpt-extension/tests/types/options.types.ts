import {createElement} from 'react';

import type {GptWidgetOptions} from '@gravity-ui/markdown-editor-gpt-extension';

import type {GptDialogProps, GptRequestData} from '../../src/types.js';

type Answer = {rawText: string; id: number};
type Prompt = {kind: 'correct'};
export function shouldPreserveTheDialogContract() {
    const options: GptWidgetOptions<Answer, Prompt> = {
        answerRender: (answer) => createElement('span', null, answer.id),
        onCustomPromptApply: async (request) => {
            const data: GptRequestData<Prompt> = request;
            return {rawText: data.markup, id: 1};
        },
    };
    const dialog: GptDialogProps<Answer, Prompt> = {
        ...options,
        markup: '',
        onApplyResult: () => {},
    };
    // @ts-expect-error The apply callback is required for a standalone dialog.
    const invalid: GptDialogProps<Answer, Prompt> = {...options, markup: ''};
    return {dialog, invalid};
}
