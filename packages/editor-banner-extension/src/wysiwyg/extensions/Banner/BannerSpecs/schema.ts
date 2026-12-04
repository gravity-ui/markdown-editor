import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {BaseNode, headingNodeName} from '@gravity-ui/markdown-editor/specs';
import {
    bannerAttrs,
    bannerBackgroundDefaults,
    bannerClassName,
    bannerContentClassName,
    bannerContentTokenName,
    bannerDefaults,
    bannerFromAttrs,
    bannerImageAttrs,
    bannerImageClassName,
    bannerImageDefaults,
    bannerImageFrameClassName,
    bannerImageFromAttrs,
    bannerImageTokenName,
    bannerParts,
    bannerTitleAttrs,
    bannerTitleClassName,
    bannerTitleDefaults,
    bannerTitleFromAttrs,
    bannerTitleSizes,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {bannerActions, bannerContentActions, bannerNodeName} from './const';

const required = (part: string) => (part === BaseNode.Paragraph ? `${part}+` : part);
const optional = (part: string) => (part === BaseNode.Paragraph ? `${part}*` : `${part}?`);

// At least one part, in the order of `bannerParts`. `createAndFill` takes the first alternative,
// so an empty banner gets an empty paragraph where the cursor can stand.
const alternatives = bannerParts.map((part, start) =>
    [required(part), ...bannerParts.slice(start + 1).map(optional)].join(' '),
);
const paragraphFirst = bannerParts.indexOf(BaseNode.Paragraph);
const bannerContent = [
    alternatives[paragraphFirst],
    ...alternatives.filter((_, start) => start !== paragraphFirst),
].join(' | ');

export const BannerSchemaSpecs: ExtensionAuto = (builder) => {
    builder.addNodeSpec(bannerNodeName, () => ({
        group: 'block',
        content: bannerContent,
        defining: true,
        isolating: true,
        allowedActions: bannerActions,
        allowSelection: true,
        selectAll: 'node',
        attrs: {
            height: {default: bannerDefaults.height},
            width: {default: bannerDefaults.width},
            'bg-color': {default: bannerBackgroundDefaults['bg-color']},
            'bg-image': {default: bannerBackgroundDefaults['bg-image']},
            'bg-theme': {default: bannerBackgroundDefaults['bg-theme']},
            'bg-image-blur': {default: bannerBackgroundDefaults['bg-image-blur']},
        },
        parseDOM: [
            {
                tag: `div.${bannerClassName}`,
                getAttrs: (dom) => bannerFromAttrs((name) => dom.getAttribute(name)),
            },
        ],
        toDOM: (node) => ['div', bannerAttrs(node.attrs), 0],
    }));

    builder.addNodeSpec(bannerTitleTokenName, () => ({
        group: 'block',
        content: 'text*',
        isolating: true,
        marks: '',
        commandMenu: false,
        attrs: {
            size: {default: bannerTitleDefaults.size},
            color: {default: bannerTitleDefaults.color},
        },
        parseDOM: bannerTitleSizes.map((size) => ({
            tag: `h${size}.${bannerTitleClassName}`,
            // Before the regular headings.
            priority: 60,
            getAttrs: (dom) => bannerTitleFromAttrs((name) => dom.getAttribute(name)),
        })),
        toDOM: (node) => [`h${node.attrs.size}`, bannerTitleAttrs(node.attrs), 0],
    }));

    builder.addNodeSpec(bannerContentTokenName, () => ({
        group: 'block',
        content: builder.hasNodeSpec(headingNodeName)
            ? `(${BaseNode.Paragraph} | ${headingNodeName})+`
            : `${BaseNode.Paragraph}+`,
        isolating: true,
        allowedActions: bannerContentActions,
        parseDOM: [{tag: `div.${bannerContentClassName}`}],
        toDOM: () => ['div', {class: bannerContentClassName}, 0],
    }));

    builder.addNodeSpec(bannerImageTokenName, () => ({
        group: 'block',
        attrs: {
            src: {default: bannerImageDefaults.src},
            alt: {default: bannerImageDefaults.alt},
            title: {default: bannerImageDefaults.title},
        },
        parseDOM: [
            {
                tag: `img.${bannerImageClassName}`,
                priority: 60,
                getAttrs: (dom) => bannerImageFromAttrs((name) => dom.getAttribute(name)),
            },
        ],
        toDOM: (node) => [
            'div',
            {class: bannerImageFrameClassName},
            ['img', bannerImageAttrs(node.attrs)],
        ],
    }));
};
