import {type PropsWithChildren, createContext} from 'react';

import type {MarkdownMarkupEditorInstance} from '../markup/public/types';
import type {MarkdownWysiwygEditorInstance} from '../wysiwyg/public/types';

/** @internal */
export const MarkupEditorContext = createContext<MarkdownMarkupEditorInstance | null>(null);

/** @internal */
export const WysiwygEditorContext = createContext<MarkdownWysiwygEditorInstance | null>(null);

/** @internal */
export function ModeEditorProvider({
    markup,
    wysiwyg,
    children,
}: PropsWithChildren<{
    markup?: MarkdownMarkupEditorInstance;
    wysiwyg?: MarkdownWysiwygEditorInstance;
}>) {
    return (
        <WysiwygEditorContext.Provider value={wysiwyg ?? null}>
            <MarkupEditorContext.Provider value={markup ?? null}>
                {children}
            </MarkupEditorContext.Provider>
        </WysiwygEditorContext.Provider>
    );
}
