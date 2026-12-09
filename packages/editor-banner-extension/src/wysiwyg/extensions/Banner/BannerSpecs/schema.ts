import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {BaseNode, headingNodeName} from '@gravity-ui/markdown-editor/specs';
import {
    bannerActionsClassName,
    bannerActionsTokenName,
    bannerAttrs,
    bannerBackgroundDefaults,
    bannerButtonLimit,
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
import {buttonNodeName} from '../../Button/ButtonSpecs/const';

import {bannerNodeName} from './const';

export const BannerSchemaSpecs: ExtensionAuto = (builder) => {
    const placeholder = builder.context.get('placeholder');

    builder.addNodeSpec(bannerNodeName, () => ({
        group: 'block',
        content: 'block+',
        defining: true,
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
        // The design allows only paragraphs and headings in the description.
        content: builder.hasNodeSpec(headingNodeName)
            ? `(${BaseNode.Paragraph} | ${headingNodeName})+`
            : `${BaseNode.Paragraph}+`,
        isolating: true,
        // The command menu offers only what the description accepts.
        commandMenu: [
            'paragraph',
            'heading1',
            'heading2',
            'heading3',
            'heading4',
            'heading5',
            'heading6',
            'link',
        ],
        placeholder: {
            content: placeholder?.[bannerContentTokenName] ?? (() => i18n('content-placeholder')),
            alwaysVisible: true,
        },
        parseDOM: [{tag: `div.${bannerContentClassName}`}],
        toDOM: () => ['div', {class: bannerContentClassName}, 0],
    }));

    builder.addNodeSpec(bannerActionsTokenName, () => {
        const group = 'block';
        const attrs = {class: bannerActionsClassName};
        // Without buttons the actions are a leaf: the content expression names the button node.
        if (!builder.hasNodeSpec(buttonNodeName)) return {group, toDOM: () => ['div', attrs]};
        return {
            group,
            content: `${buttonNodeName}{0,${bannerButtonLimit}}`,
            isolating: true,
            marks: '',
            parseDOM: [{tag: `div.${bannerActionsClassName}`}],
            toDOM: () => ['div', attrs, 0],
        };
    });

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
