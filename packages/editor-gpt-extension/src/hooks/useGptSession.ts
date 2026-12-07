import {useCallback, useLayoutEffect, useRef, useState} from 'react';

import type {CommonAnswer, GptDialogProps, GptRequestData} from '../types';

const requestTimeoutMs = 60_000;

export type SessionState<Answer, Prompt> =
    | {status: 'idle'; request?: GptRequestData<Prompt>}
    | {status: 'loading'; request: GptRequestData<Prompt>}
    | {status: 'success'; request: GptRequestData<Prompt>; answer: Answer}
    | {status: 'error'; request: GptRequestData<Prompt>};

export type SessionOptions<A extends CommonAnswer, P> = Pick<
    GptDialogProps<A, P>,
    | 'markup'
    | 'onCustomPromptApply'
    | 'onPromptPresetClick'
    | 'onTryAgain'
    | 'onApplyResult'
    | 'onUpdate'
>;

export function useGptSession<A extends CommonAnswer, P>(options: SessionOptions<A, P>) {
    const [state, setState] = useState<SessionState<A, P>>({status: 'idle'});
    const [customPrompt, setCustomPrompt] = useState('');
    const revision = useRef(0);
    const mounted = useRef(true);
    const cancelPending = useRef<() => void>();

    const invalidate = useCallback(() => {
        revision.current++;
        cancelPending.current?.();
        cancelPending.current = undefined;
    }, []);

    useLayoutEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            invalidate();
        };
    }, [invalidate]);

    const {markup, onCustomPromptApply, onPromptPresetClick, onTryAgain, onApplyResult, onUpdate} =
        options;

    const request = useCallback(
        async (
            handler: SessionOptions<A, P>['onCustomPromptApply'],
            data: GptRequestData<P>,
            previousAnswer?: A,
        ) => {
            // Synchronous guard also covers double clicks before React renders loading.
            if (!handler || cancelPending.current || !mounted.current) return;
            const current = ++revision.current;
            let timer: ReturnType<typeof setTimeout> | undefined;
            const deadline = new Promise<undefined>((resolve, reject) => {
                cancelPending.current = () => resolve(undefined);
                timer = setTimeout(
                    () => reject(new Error('GPT request timed out')),
                    requestTimeoutMs,
                );
            });
            setState({status: 'loading', request: data});
            let answer: A | undefined;
            let failed = false;
            try {
                answer = await Promise.race([handler(data), deadline]);
            } catch (error) {
                console.error(error);
                failed = true;
            } finally {
                clearTimeout(timer);
            }
            if (!mounted.current || current !== revision.current) return;
            cancelPending.current = undefined;
            const visibleAnswer = answer ?? previousAnswer;
            if (failed) setState({status: 'error', request: data});
            else if (visibleAnswer === undefined) setState({status: 'idle', request: data});
            else setState({status: 'success', request: data, answer: visibleAnswer});
            onUpdate?.(answer);
        },
        [onUpdate],
    );

    const submitCustom = useCallback(async () => {
        if (customPrompt.trim()) await request(onCustomPromptApply, {markup, customPrompt});
    }, [customPrompt, markup, onCustomPromptApply, request]);
    const submitPreset = useCallback(
        (promptData?: P) => request(onPromptPresetClick, {markup, promptData}),
        [markup, onPromptPresetClick, request],
    );
    const retry = useCallback(async () => {
        if (!state.request) return;
        const previousAnswer = state.status === 'success' ? state.answer : undefined;
        await request(onTryAgain, state.request, previousAnswer);
    }, [onTryAgain, request, state]);
    const reset = useCallback(() => {
        invalidate();
        setState({status: 'idle'});
        setCustomPrompt('');
        onUpdate?.(undefined);
    }, [onUpdate, invalidate]);
    const apply = useCallback(() => {
        if (state.status === 'success' && !cancelPending.current)
            onApplyResult(state.answer.rawText);
    }, [onApplyResult, state]);

    return {state, customPrompt, setCustomPrompt, submitCustom, submitPreset, retry, reset, apply};
}
