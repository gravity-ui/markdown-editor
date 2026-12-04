import type {ResolvedPos, Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    BaseNode,
    boldMarkName,
    codeMarkName,
    colorMarkName,
    italicMarkName,
    linkMarkName,
    monospaceMarkName,
    strikeMarkName,
    underlineMarkName,
} from '@gravity-ui/markdown-editor/specs';
import {type BannerContentFormat, bannerContentFormats} from '@gravity-ui/markdown-plugin-banner';

export const bannerNodeName = 'banner';
export const bannerNodeType = (schema: Schema) => schema.nodes[bannerNodeName];

export const isButtonRow = ($pos: ResolvedPos) =>
    $pos.parent.type.name === BaseNode.Paragraph && $pos.node(-1).type.name === bannerNodeName;

export const bannerActions = ['undo', 'redo'];

// The editor mark and actions of each description format of the plugin.
const contentFormats: Record<BannerContentFormat, {mark: string; actions: string[]}> = {
    link: {mark: linkMarkName, actions: ['link', 'addLink']},
    strong: {mark: boldMarkName, actions: ['bold']},
    em: {mark: italicMarkName, actions: ['italic']},
    ins: {mark: underlineMarkName, actions: ['underline']},
    s: {mark: strikeMarkName, actions: ['strike']},
    code_inline: {mark: codeMarkName, actions: ['code']},
    monospace: {mark: monospaceMarkName, actions: ['mono']},
    color: {mark: colorMarkName, actions: ['colorify']},
};

export const bannerContentActions = [
    ...bannerActions,
    'toParagraph',
    'toH1',
    'toH2',
    'toH3',
    'toH4',
    'toH5',
    'toH6',
    ...bannerContentFormats.flatMap((format) => contentFormats[format].actions),
];

export const bannerContentMarks = bannerContentFormats.map((format) => contentFormats[format].mark);
