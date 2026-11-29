import type {NodeSpec} from '@gravity-ui/markdown-editor/pm/model';

import {markupAttr} from './const';

export const schema: NodeSpec = {
    group: 'block',
    atom: true,
    attrs: {markup: {default: ''}},
    toDOM: (node) => ['div', {[markupAttr]: node.attrs.markup}],
    parseDOM: [
        {
            tag: `div[${markupAttr}]`,
            getAttrs: (dom) => ({markup: dom.getAttribute(markupAttr)}),
        },
    ],
};
