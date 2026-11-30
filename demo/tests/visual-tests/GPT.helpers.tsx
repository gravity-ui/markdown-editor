import {useMemo, useState} from 'react';

import type {GptWidgetOptions} from '@gravity-ui/markdown-editor-gpt-extension';

import * as stories from '../../src/stories/gpt/GPT.stories';

import {composeStories} from './utils/compose-stories';

const GptStories = composeStories(stories);

export function GptEditor({slow = false}: {slow?: boolean}) {
    const [applied, setApplied] = useState('');
    const [completed, setCompleted] = useState(0);
    const [updates, setUpdates] = useState(0);
    const options = useMemo<GptWidgetOptions>(() => {
        const request: NonNullable<GptWidgetOptions['onCustomPromptApply']> = async ({
            markup,
            customPrompt,
        }) => {
            await new Promise((resolve) => setTimeout(resolve, slow ? 1000 : 100));
            setCompleted((count) => count + 1);
            if (customPrompt === 'fail') throw new Error('Expected test failure');
            return {
                rawText:
                    customPrompt === 'long'
                        ? 'Long answer. '.repeat(600)
                        : markup.trim().toUpperCase(),
            };
        };
        return {
            answerRender: (answer) => <div>{answer.rawText}</div>,
            customPromptPlaceholder: 'Edit selected text',
            disabledPromptPlaceholder: 'Generate text',
            promptPresets: [{key: 'uppercase', display: 'Uppercase', data: 'uppercase'}],
            onCustomPromptApply: request,
            onPromptPresetClick: request,
            onTryAgain: async () => ({rawText: 'retried'}),
            onApplyResult: setApplied,
            onUpdate: () => setUpdates((count) => count + 1),
            onLike: async () => {},
        };
    }, [slow]);
    return (
        <>
            <GptStories.Compact initialMarkup="original text" options={options} />
            <output data-qa="gpt-applied" hidden>
                {applied}
            </output>
            <output data-qa="gpt-completed" hidden>
                {completed}
            </output>
            <output data-qa="gpt-updates" hidden>
                {updates}
            </output>
        </>
    );
}
