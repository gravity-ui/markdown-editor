import {transform} from '@diplodoc/latex-extension';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {CLASSNAMES, LatexNodeName, LatexToken} from './const';

export const LatexSpecsExtension: ExtensionAuto = (builder) => {
    builder.configureMd((md) => md.use(transform({bundle: false, validate: false}), {output: ''}));

    builder
        .addNodeSpec(LatexNodeName.Inline, () => ({
            group: 'inline math',
            content: 'text*',
            inline: true,
            marks: '',
            code: true,
            toDOM: () => [
                'span',
                {class: CLASSNAMES.Inline.Container},
                ['span', {class: CLASSNAMES.Inline.Sharp, contenteditable: 'false'}, '$'],
                ['span', {class: CLASSNAMES.Inline.Content}, 0],
                ['span', {class: CLASSNAMES.Inline.Sharp, contenteditable: 'false'}, '$'],
            ],
            parseDOM: [
                {
                    tag: `span.${CLASSNAMES.Inline.Content}, span.math-inline__content`,
                    priority: 200,
                },
            ],
        }))
        .addMarkdownTokenParserSpec(LatexToken.Inline, () => ({
            type: 'block',
            name: LatexNodeName.Inline,
            noCloseToken: true,
        }))
        .addNodeSerializerSpec(LatexNodeName.Inline, () => (state, node) => {
            state.text(`$${node.textContent}$`, false);
            state.closeBlock();
        });

    builder
        .addNodeSpec(LatexNodeName.Block, () => ({
            group: 'block math',
            content: 'text*',
            marks: '',
            code: true,
            toDOM: () => ['div', {class: CLASSNAMES.Block}, 0],
            parseDOM: [{tag: `div.${CLASSNAMES.Block}, div.math-block`, priority: 200}],
            selectable: true,
        }))
        .addMarkdownTokenParserSpec(LatexToken.Block, () => ({
            type: 'block',
            name: LatexNodeName.Block,
            noCloseToken: true,
        }))
        .addNodeSerializerSpec(LatexNodeName.Block, () => (state, node) => {
            state.text(`$$${node.textContent}$$\n\n`, false);
            state.closeBlock();
        });
};
