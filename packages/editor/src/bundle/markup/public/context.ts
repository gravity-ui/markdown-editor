import {useContext} from 'react';

import {MarkupEditorContext} from '../../shared/ModeEditorProvider';

import type {MarkdownMarkupEditorInstance} from './types';

/** Pass the original useMarkdownMarkupEditor result as value, or null. Do not copy it. */
export const MarkdownMarkupEditorProvider = MarkupEditorContext.Provider;

export function useMarkdownMarkupEditorContext(): MarkdownMarkupEditorInstance | null {
    return useContext(MarkupEditorContext);
}
