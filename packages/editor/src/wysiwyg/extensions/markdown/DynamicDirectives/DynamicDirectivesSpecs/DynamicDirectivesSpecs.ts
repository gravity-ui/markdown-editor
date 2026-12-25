import type {MarkdownIt} from 'markdown-it';

import type {ExtensionAuto} from '#core';

import {directiveNodeName, directiveSourceAttr} from './const';

export const DynamicDirectivesSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd((md) => md.use(dynamicDirectivePlugin))
        .addNodeSpec(directiveNodeName, () => ({
            group: 'block',
            attrs: {[directiveSourceAttr]: {}},
            toDOM: (node) => [
                'div',
                {'data-dynamic-directive': ''},
                node.attrs[directiveSourceAttr],
            ],
            parseDOM: [
                {
                    tag: 'div[data-dynamic-directive]',
                    getAttrs(dom) {
                        const source = dom.textContent;
                        return source && parseDirective(source)
                            ? {[directiveSourceAttr]: source}
                            : false;
                    },
                },
            ],
        }))
        .addMarkdownTokenParserSpec(directiveNodeName, () => ({
            type: 'node',
            name: directiveNodeName,
            getAttrs: (token) => ({[directiveSourceAttr]: token.content}),
        }))
        .addNodeSerializerSpec(directiveNodeName, () => (state, node) => {
            state.write(node.attrs[directiveSourceAttr]);
            state.closeBlock(node);
        });
};

export function dynamicDirectivePlugin(md: MarkdownIt) {
    md.block.ruler.before(
        'paragraph',
        directiveNodeName,
        (state, start, _end, silent) => {
            if (state.sCount[start] - state.blkIndent >= 4) return false;
            const source = state.src.slice(
                state.bMarks[start] + state.tShift[start],
                state.eMarks[start],
            );
            if (!parseDirective(source)) return false;
            if (!silent) {
                const token = state.push(directiveNodeName, 'div', 0);
                token.content = source;
                token.map = [start, start + 1];
                Object.assign(state, {line: start + 1});
            }
            return true;
        },
        {alt: ['paragraph']},
    );
    const {rules} = md.renderer;
    rules[directiveNodeName] = (tokens, index) =>
        `<div data-dynamic-directive>${md.utils.escapeHtml(tokens[index].content)}</div>\n`;
}

export function parseDirective(source: string) {
    return /^::ext-([a-z][a-z0-9-]*)\[([^\r\n]*)\]$/.exec(source);
}
