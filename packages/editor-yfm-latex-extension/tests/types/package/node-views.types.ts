import type {NodeView} from '@gravity-ui/markdown-editor/pm/view.js';

import {
    LatexBlockNodeView,
    LatexInlineNodeView,
} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg';

export function shouldExposeBothLatexNodeViews() {
    const inline: NodeView = LatexInlineNodeView.prototype;
    const block: NodeView = LatexBlockNodeView.prototype;
    return {inline, block};
}
