import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state.js';

import * as root from '@gravity-ui/markdown-editor-yfm-latex-extension';
import * as markup from '@gravity-ui/markdown-editor-yfm-latex-extension/markup';

export function shouldProvideMarkupCommands() {
    const inline: StateCommand = markup.wrapToLatexInline;
    const block: StateCommand = markup.wrapToLatexBlock;
    const rootInline: StateCommand = root.wrapToLatexInline;
    const rootBlock: StateCommand = root.wrapToLatexBlock;
    // @ts-expect-error A markup command requires editor state and dispatch.
    markup.wrapToLatexInline();
    return {inline, block, rootInline, rootBlock};
}
