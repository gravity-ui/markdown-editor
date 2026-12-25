import type {MarkdownIt} from 'markdown-it';

import type {ExtensionAuto} from '#core';

import {directiveNodes, directiveSourceAttr} from './const';
import {findClose, parseDirective, readHeader} from './directive';

export const DynamicDirectivesSpecs: ExtensionAuto = (builder) => {
    builder.configureMd((md) => md.use(dynamicDirectivePlugin));
    for (const [group, name] of Object.entries(directiveNodes)) {
        const inline = group === 'inline';
        const tag = inline ? 'span' : 'div';
        builder
            .addNodeSpec(name, () => ({
                group,
                inline,
                attrs: {[directiveSourceAttr]: {}},
                toDOM: (node) => [
                    tag,
                    {'data-dynamic-directive': ''},
                    node.attrs[directiveSourceAttr],
                ],
                parseDOM: [
                    {
                        tag: tag + '[data-dynamic-directive]',
                        getAttrs(dom) {
                            const source = dom.textContent;
                            const directive = source && parseDirective(source);
                            return directive && (directive.kind === 'inline') === inline
                                ? {[directiveSourceAttr]: source}
                                : false;
                        },
                    },
                ],
            }))
            .addMarkdownTokenParserSpec(name, () => ({
                type: 'node',
                name,
                getAttrs: (token) => ({[directiveSourceAttr]: token.content}),
            }))
            .addNodeSerializerSpec(name, () => (state, node) => {
                state.text(node.attrs[directiveSourceAttr], false);
                if (!inline) state.closeBlock(node);
            });
    }
};

export function dynamicDirectivePlugin(md: MarkdownIt) {
    md.inline.ruler.push(directiveNodes.inline, (state, silent) => {
        const {src, pos, posMax} = state;
        if (src[pos] !== ':' || src[pos - 1] === ':' || src[pos + 1] === ':') return false;
        const directive = readHeader(src.slice(pos, posMax));
        if (!directive) return false;
        if (!silent) {
            const token = state.push(directiveNodes.inline, 'span', 0);
            token.content = directive.source;
        }
        Object.assign(state, {pos: pos + directive.source.length});
        return true;
    });
    md.block.ruler.before(
        'paragraph',
        directiveNodes.block,
        (state, start, end, silent) => {
            const indent = state.sCount[start];
            if (indent - state.blkIndent >= 4) return false;
            if (!state.src.startsWith('::', state.bMarks[start] + state.tShift[start]))
                return false;
            const directive = readHeader(state.getLines(start, start + 1, indent, false));
            if (!directive) return false;
            let last = start;
            if (directive.kind === 'container') {
                last = findClose(start + 1, end, (line) => {
                    if (state.sCount[line] < state.blkIndent && !state.isEmpty(line))
                        return undefined;
                    return state.getLines(line, line + 1, indent, false);
                });
            }
            if (last === -1) return false;
            if (!silent) {
                const token = state.push(directiveNodes.block, 'div', 0);
                token.content = state.getLines(start, last + 1, indent, false);
                token.map = [start, last + 1];
                Object.assign(state, {line: last + 1});
            }
            return true;
        },
        {alt: ['paragraph']},
    );
    const {rules} = md.renderer;
    rules[directiveNodes.block] = (tokens, index) =>
        `<div data-dynamic-directive>${md.utils.escapeHtml(tokens[index].content)}</div>\n`;
    rules[directiveNodes.inline] = (tokens, index) =>
        `<span data-dynamic-directive>${md.utils.escapeHtml(tokens[index].content)}</span>`;
}
