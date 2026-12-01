import {createContext, useContext} from 'react';

import type {MarkdownMarkupEditorInstance} from './types';

const MarkupEditorContext = createContext<MarkdownMarkupEditorInstance | null>(null);

/** Pass the original useMarkdownMarkupEditor result as value, or null. Do not copy it. */
export const MarkdownMarkupEditorProvider = MarkupEditorContext.Provider;

export function useMarkdownMarkupEditorContext(): MarkdownMarkupEditorInstance | null {
    return useContext(MarkupEditorContext);
}
