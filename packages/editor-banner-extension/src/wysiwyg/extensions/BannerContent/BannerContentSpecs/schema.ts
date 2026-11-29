import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {
    bannerContentAttrs,
    bannerContentClassName,
    bannerContentDefaults,
    bannerContentFromAttrs,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../i18n';
import {attrSpecs, placeholderSpec} from '../../../utils/schema';

import {bannerContentNodeName} from './const';

export const BannerContentSchemaSpecs: ExtensionAuto = (builder) => {
    const placeholder = placeholderSpec(builder, bannerContentNodeName, () =>
        i18n('content-placeholder'),
    );
    builder.addNodeSpec(bannerContentNodeName, () => ({
        group: 'block',
        content: 'block+',
        defining: true,
        isolating: true,
        selectAll: 'content',
        complex: 'leaf',
        attrs: attrSpecs(bannerContentDefaults),
        parseDOM: [
            {
                tag: `div.${bannerContentClassName}`,
                getAttrs: (dom) => bannerContentFromAttrs((name) => dom.getAttribute(name)),
            },
        ],
        toDOM: (node) => ['div', bannerContentAttrs(node.attrs), 0],
        placeholder,
    }));
};
