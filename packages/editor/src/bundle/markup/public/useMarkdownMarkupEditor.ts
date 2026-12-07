import {type DependencyList, useMemo} from 'react';

import {createEditorRuntime} from '../../shared/createEditorRuntime';
import {useEditorLifecycle} from '../../shared/useEditorLifecycle';
import {MarkupEditorBinding} from '../binding';
import {useMarkupCore} from '../useMarkupCore';

import type {MarkdownMarkupEditorInstance, MarkdownMarkupEditorOptions} from './types';

export function useMarkdownMarkupEditor(
    options: MarkdownMarkupEditorOptions,
    deps: DependencyList = [],
): MarkdownMarkupEditorInstance {
    // The caller controls when options are captured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const runtime = useMemo(() => createEditorRuntime(options), deps);
    const core = useMarkupCore(runtime.options, runtime.events, runtime.getInitialMarkup);
    const owner = useMemo(
        () => new MarkupEditorBinding(runtime.options, runtime.events, core),
        [runtime, core],
    );

    useEditorLifecycle(owner);
    return owner.api;
}
