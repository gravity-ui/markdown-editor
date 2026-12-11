import type {Node} from 'prosemirror-model';

import type {ExtensionAuto, SerializerNodeToken} from '#core';
import {isNodeEmpty} from 'src/wysiwyg/utils/nodes';

import {CutAttr, CutNode} from './const';

function getSerializerTokens({
    directiveSyntax,
}: {
    directiveSyntax?: WysiwygEditor.Context['directiveSyntax'];
}): Record<CutNode, SerializerNodeToken> {
    const isDirectiveCut = (node: Node): boolean | undefined => {
        return directiveSyntax?.shouldSerializeToDirective('yfmCut', node.attrs[CutAttr.Markup]);
    };

    return {
        [CutNode.Cut]: (state, node) => {
            state.renderContent(node);
            state.write(isDirectiveCut(node) ? ':::' : '{% endcut %}');
            state.closeBlock(node);
        },

        [CutNode.CutTitle]: (state, node, parent) => {
            if (isDirectiveCut(parent)) {
                state.write(':::cut [');
                state.renderInline(node, {textLineBreaks: 'space'});
                state.write(']');
                state.ensureNewLine();
                state.closeBlock();
                return;
            }

            state.write('{% cut "');
            state.renderInline(node, {textLineBreaks: 'space'});
            state.write('" %}\n');
            state.write('\n');
            state.closeBlock();
        },

        [CutNode.CutContent]: (state, node, parent) => {
            if (isDirectiveCut(parent)) {
                state.renderContent(node);
                return;
            }

            if (!isNodeEmpty(node)) state.renderInline(node);
        },
    };
}

export const YfmCutSerializerSpecs: ExtensionAuto = (builder) => {
    const serializerTokens = getSerializerTokens({
        directiveSyntax: builder.context.get('directiveSyntax'),
    });

    builder
        .addNodeSerializerSpec(CutNode.Cut, () => serializerTokens[CutNode.Cut])
        .addNodeSerializerSpec(CutNode.CutTitle, () => serializerTokens[CutNode.CutTitle])
        .addNodeSerializerSpec(CutNode.CutContent, () => serializerTokens[CutNode.CutContent]);
};
