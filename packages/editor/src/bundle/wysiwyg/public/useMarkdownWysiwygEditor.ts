import {type DependencyList, useMemo} from 'react';

import {captureStandaloneOptions} from '../../shared/captureStandaloneOptions';
import {useEditorLifecycle} from '../../shared/useEditorLifecycle';
import {WysiwygEditorBinding} from '../binding';
import {useWysiwygCore} from '../useWysiwygCore';

import type {MarkdownWysiwygEditorInstance, MarkdownWysiwygEditorOptions} from './types';

export function useMarkdownWysiwygEditor(
    options: MarkdownWysiwygEditorOptions,
    deps: DependencyList = [],
): MarkdownWysiwygEditorInstance {
    // The caller controls when options are captured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const captured = useMemo(() => captureStandaloneOptions(options), deps);
    const core = useWysiwygCore(captured.options, captured.events, captured.getInitialMarkup);
    const owner = useMemo(
        () => new WysiwygEditorBinding(captured.options, captured.events, core),
        [captured, core],
    );

    useEditorLifecycle(owner);
    return owner.api;
}
