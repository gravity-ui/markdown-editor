import type {NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {exampleAttrs} from '@gravity-ui/markdown-plugin-example';

export const exampleSchema: NodeSpec = {
    group: 'block',
    content: 'text*',
    marks: '',
    parseDOM: [{tag: 'p.' + exampleAttrs.class, priority: 60, preserveWhitespace: 'full'}],
    toDOM: () => ['p', exampleAttrs, 0],
};
