import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/toolbars';

import {wrapToLatexBlock} from '../../markup/commands/wrapToLatexBlock';
import {wrapToLatexInline} from '../../markup/commands/wrapToLatexInline';

export const latexInlineItemMarkup: ToolbarItemMarkup = {
    exec: (e) => wrapToLatexInline(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const latexBlockItemMarkup: ToolbarItemMarkup = {
    exec: (e) => wrapToLatexBlock(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
