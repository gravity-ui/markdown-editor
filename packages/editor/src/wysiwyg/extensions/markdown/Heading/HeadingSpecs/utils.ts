import type {SerializerNodeToken} from '#core';

import {headingLevelAttr} from './const';

type HeadingToMarkdownParams = {
    renderMarkup?: SerializerNodeToken;
    renderAttributes?: SerializerNodeToken;
};

const defaultMarkupRender: SerializerNodeToken = (state, node) =>
    state.write(state.repeat('#', node.attrs[headingLevelAttr]) + ' ');

export function headingToMarkdown({
    renderMarkup = defaultMarkupRender,
    renderAttributes,
}: HeadingToMarkdownParams = {}): SerializerNodeToken {
    return (...args) => {
        const [state, node] = args;
        renderMarkup(...args);
        const escapeHashOnlyHeading =
            node.content.content.every((child) => child.isText) &&
            /^#+[ \t\r\n]*$/.test(node.textContent);
        const inlineStart = state.out.length;
        state.renderInline(node, {atBlockStart: escapeHashOnlyHeading, textLineBreaks: 'space'});
        state.out = escapeClosingSequence(state.out, inlineStart);
        renderAttributes?.(...args);
        state.closeBlock(node);
    };
}

// A run of `#` after a space or a tab at the end of an ATX heading is a closing sequence,
// and the parser drops it. Escape its first `#` so that it stays in the heading text.
function escapeClosingSequence(out: string, inlineStart: number): string {
    const match = /[ \t]#+[ \t]*$/.exec(out.slice(inlineStart));
    if (!match) return out;

    const hashStart = inlineStart + match.index + 1;
    return out.slice(0, hashStart) + '\\' + out.slice(hashStart);
}
