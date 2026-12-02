import {useContext} from 'react';

import {MarkupEditorContext} from '../../shared/ModeEditorProvider';

import type {MarkdownMarkupEditorInstance} from './types';

/**
 * Pass the markup instance from the editor hook or context, or null.
 * The standalone markup View requires the original useMarkdownMarkupEditor instance.
 */
export const MarkdownMarkupEditorProvider = MarkupEditorContext.Provider;

export function useMarkdownMarkupEditorContext(): MarkdownMarkupEditorInstance | null {
    return useContext(MarkupEditorContext);
}
