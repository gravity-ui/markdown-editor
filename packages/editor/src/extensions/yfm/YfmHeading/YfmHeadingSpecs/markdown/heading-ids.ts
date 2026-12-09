import {getCustomIds, removeCustomIds} from '@diplodoc/transform/plugins/anchors/custom-id';
import type {MarkdownIt} from 'markdown-it';

export const headingIdsPlugin = (md: MarkdownIt) => {
    md.core.ruler.push('heading-attrs', (state) => {
        const {tokens} = state;

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            if (token.type !== 'heading_open') continue;

            const inlineToken = tokens[i + 1];
            if (inlineToken?.type !== 'inline') continue;

            const customIds = getCustomIds(inlineToken.content);
            if (customIds) {
                const id = customIds[0];
                token.attrSet('id', id);
                removeCustomIds(inlineToken);
            }
        }
    });
};
