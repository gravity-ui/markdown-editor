import {transform} from '@diplodoc/mermaid-extension';
import {generateEntityId} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';

import {MermaidConsts, defaultMermaidEntityId, mermaidNodeName} from './const';

export type MermaidSpecsOptions = {
    /** Register the view with builder.addNodeView() after the specs. */
    nodeView?: never;
};

const MermaidSpecsExtension: ExtensionAuto<MermaidSpecsOptions> = (builder) => {
    builder
        .configureMd((md) => md.use(transform({runtime: 'mermaid', bundle: false}), {output: '.'}))
        .addNodeSpec(mermaidNodeName, () => ({
            selectable: true,
            atom: true,
            group: 'block',
            attrs: {
                [MermaidConsts.NodeAttrs.content]: {default: ''},
                [MermaidConsts.NodeAttrs.class]: {default: 'mermaid'},
                [MermaidConsts.NodeAttrs.EntityId]: {default: defaultMermaidEntityId},
                [MermaidConsts.NodeAttrs.newCreated]: {default: null},
            },
            parseDOM: [],
            toDOM(node) {
                return ['div', node.attrs];
            },
            dnd: {props: {offset: [8, 1]}},
        }))
        .addMarkdownTokenParserSpec('mermaid', () => ({
            name: mermaidNodeName,
            type: 'node',
            getAttrs: ({content}) => ({
                [MermaidConsts.NodeAttrs.content]: content,
                [MermaidConsts.NodeAttrs.EntityId]: generateEntityId(mermaidNodeName),
            }),
        }))
        .addNodeSerializerSpec(mermaidNodeName, () => (state, node) => {
            const content: string = node.attrs[MermaidConsts.NodeAttrs.content] || '';

            state.write('```mermaid');
            state.ensureNewLine();
            state.text(content.trim(), false);
            state.ensureNewLine();
            state.write('```');
            state.ensureNewLine();
        });
};

export const MermaidSpecs: ExtensionAuto<MermaidSpecsOptions> & typeof MermaidConsts =
    Object.assign(MermaidSpecsExtension, MermaidConsts);
