import {createContext, useContext} from 'react';

import type {MarkdownWysiwygEditorInstance} from './types';

const WysiwygEditorContext = createContext<MarkdownWysiwygEditorInstance | null>(null);

/**
 * Pass the WYSIWYG instance from the editor hook or context, or null.
 * The standalone WYSIWYG View requires the original useMarkdownWysiwygEditor instance.
 */
export const MarkdownWysiwygEditorProvider = WysiwygEditorContext.Provider;

export function useMarkdownWysiwygEditorContext(): MarkdownWysiwygEditorInstance | null {
    return useContext(WysiwygEditorContext);
}
