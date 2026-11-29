import type {ParserToken} from '@gravity-ui/markdown-editor';
import type MarkdownIt from 'markdown-it';

import {editorFenceInfo} from '../../grammar';

import {editorInEditorNodeName} from './const';

export function parseEditorFences(md: MarkdownIt) {
    md.core.ruler.after('block', editorInEditorNodeName, (state) => {
        for (const token of state.tokens) {
            if (token.type === 'fence' && token.info.trim() === editorFenceInfo) {
                token.type = editorInEditorNodeName;
            }
        }
    });
    return md;
}

export const parser: ParserToken = {
    name: editorInEditorNodeName,
    type: 'node',
    getAttrs: (token) => ({markup: token.content.replace(/\n$/, '')}),
};
