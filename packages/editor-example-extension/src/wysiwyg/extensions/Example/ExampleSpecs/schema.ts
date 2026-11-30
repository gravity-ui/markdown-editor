import type {NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {exampleAttrs} from '@gravity-ui/markdown-plugin-example';

export const exampleSchema: NodeSpec = {
    group: 'block',
    content: 'block+',
    parseDOM: [{tag: 'div.' + exampleAttrs.class}],
    toDOM: () => ['div', exampleAttrs, 0],
};
