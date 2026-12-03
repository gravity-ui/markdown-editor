import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {
    bannerAttrs,
    bannerBackgroundDefaults,
    bannerBodyClassName,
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
    bannerLayoutClassName,
    bannerLayoutDefaults,
    bannerTitleAttrs,
    bannerTitleClassName,
    bannerTitleDefaults,
    bannerTitleFromAttrs,
    bannerTitleSizes,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../i18n';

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
                contentElement: (dom) => bannerBody(dom as HTMLElement),
            },
        ],
        toDOM: (node) => [
            'div',
            {class: bannerLayoutClassName},
            ['div', bannerAttrs(node.attrs), ['div', {class: bannerBodyClassName}, 0]],
        ],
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
        content: 'block+',
        isolating: true,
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

/** HTML without the body element holds the parts in the banner itself. */
function bannerBody(dom: HTMLElement): HTMLElement {
    return dom.querySelector<HTMLElement>(`:scope > .${bannerBodyClassName}`) ?? dom;
}
