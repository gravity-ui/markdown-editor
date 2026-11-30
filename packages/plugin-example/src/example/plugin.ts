import {directiveParser, registerContainerDirective} from '@diplodoc/directive';
import type {PluginSimple} from 'markdown-it';

import {exampleAttrs} from './attrs';
import {exampleTokenName} from './const';

export const examplePlugin: PluginSimple = (md) => {
    md.use(directiveParser());
    registerContainerDirective(md, {
        name: exampleTokenName,
        match: ({attrs, dests, inlineContent, contentTitle}) =>
            !attrs && !dests && !inlineContent && !contentTitle,
        container: {tag: 'div', token: exampleTokenName, attrs: exampleAttrs},
    });
};
