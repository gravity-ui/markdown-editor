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
    bannerLayoutDefaults,
    bannerTitleAttrs,
    bannerTitleClassName,
    bannerTitleDefaults,
    bannerTitleFromAttrs,
    bannerTitleSizes,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../i18n';
import {bannerContentMarks} from '../const';

import {bannerNodeName} from './const';

const title = bannerTitleTokenName;
const description = bannerContentTokenName;
const paragraph = BaseNode.Paragraph;
const image = bannerImageTokenName;

// At least one part, in display order. `createAndFill` takes the first alternative,
// so an empty banner gets an empty paragraph where the cursor can stand.
const bannerContent = [
    `${paragraph}+ ${image}?`,
    `${title} ${description}? ${paragraph}* ${image}?`,
    `${description} ${paragraph}* ${image}?`,
    image,
].join(' | ');

export const BannerSchemaSpecs: ExtensionAuto = (builder) => {
    const placeholder = builder.context.get('placeholder');

    builder.addNodeSpec(bannerNodeName, () => ({
        group: 'block',
        content: bannerContent,
        defining: true,
        isolating: true,
        marks: '',
        allowSelection: true,
        selectAll: 'node',
        // An arrow key leaves the banner instead of a line between its parts.
        gapcursor: false,
        attrs: {
            height: {default: bannerDefaults.height},
            width: {default: bannerDefaults.width},
            halign: {default: bannerLayoutDefaults.halign},
            valign: {default: bannerLayoutDefaults.valign},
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
        placeholder: {
            content: placeholder?.[bannerTitleTokenName] ?? (() => i18n('title-placeholder')),
            alwaysVisible: true,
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
        marks: bannerContentMarks.filter((mark) => builder.hasMarkSpec(mark)).join(' '),
        placeholder: {
            content: placeholder?.[bannerContentTokenName] ?? (() => i18n('content-placeholder')),
            alwaysVisible: true,
        },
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
