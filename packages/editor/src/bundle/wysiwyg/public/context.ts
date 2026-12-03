import {useContext} from 'react';

import {WysiwygEditorContext} from '../../shared/ModeEditorProvider';

import type {MarkdownWysiwygEditorInstance} from './types';

/**
 * Pass the WYSIWYG instance from the editor hook or context, or null.
 * The standalone WYSIWYG View requires the original useMarkdownWysiwygEditor instance.
 */
export const MarkdownWysiwygEditorProvider = WysiwygEditorContext.Provider;

export function useMarkdownWysiwygEditorContext(): MarkdownWysiwygEditorInstance | null {
    return useContext(WysiwygEditorContext);
}
