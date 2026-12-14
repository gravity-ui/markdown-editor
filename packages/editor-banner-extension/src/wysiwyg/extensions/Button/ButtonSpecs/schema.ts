import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    bannerActionsTokenName,
    buttonAttrs,
    buttonClassName,
    buttonDefaults,
    buttonFromAttrs,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../i18n';

import {ButtonNodeAttr, buttonNodeName} from './const';
import {buttonLabel} from './utils';

export const ButtonSchemaSpecs: ExtensionAuto = (builder) => {
    const placeholder = builder.context.get('placeholder')?.[buttonNodeName];
    // Without a group, a button stands only where a content expression names it.
    builder.addNodeSpec(buttonNodeName, () => ({
        inline: true,
        atom: true,
        selectable: true,
        attrs: {
            [ButtonNodeAttr.Href]: {default: buttonDefaults.href},
            [ButtonNodeAttr.Title]: {default: buttonDefaults.title},
            [ButtonNodeAttr.View]: {default: buttonDefaults.view},
            [ButtonNodeAttr.Color]: {default: buttonDefaults.color},
            [ButtonNodeAttr.Target]: {default: buttonDefaults.target},
            [ButtonNodeAttr.Label]: {default: ''},
        },
        placeholder: {content: placeholder ?? (() => i18n('button-placeholder'))},
        parseDOM: [
            {
                tag: `a.${buttonClassName}`,
                context: `${bannerActionsTokenName}/`,
                priority: 60,
                getAttrs: (dom) => ({
                    ...buttonFromAttrs((name) => dom.getAttribute(name)),
                    [ButtonNodeAttr.Label]: dom.textContent?.trim() ?? '',
                }),
            },
        ],
        leafText: buttonLabel,
        toDOM: (node) => ['a', buttonAttrs(node.attrs), node.attrs[ButtonNodeAttr.Label]],
    }));
};
