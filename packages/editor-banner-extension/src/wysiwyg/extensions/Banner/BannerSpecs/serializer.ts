import {isNodeEmpty} from '@gravity-ui/markdown-editor/_/utils/nodes.js';
import {getPlaceholderContent} from '@gravity-ui/markdown-editor/_/utils/placeholder.js';
import type {ExtensionAuto, SerializerState} from '@gravity-ui/markdown-editor/core';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    bannerActionsTokenName,
    bannerBackground,
    bannerBackgroundValues,
    bannerContentTokenName,
    bannerDimensions,
    bannerImageTokenName,
    bannerImageValues,
    bannerLayoutValues,
    bannerTitleTokenName,
    bannerTitleValues,
} from '@gravity-ui/markdown-plugin-banner';

import {
    directiveAttrs,
    encodeDirectiveText,
    escapeLabel,
    escapeQuoted,
    singleLine,
} from '../../../utils/directive';

import {bannerNodeName} from './const';

export const BannerSerializerSpecs: ExtensionAuto = (builder) => {
    builder.addNodeSerializerSpec(bannerNodeName, () => (state, node) => {
        const attrs = {
            ...bannerDimensions(node.attrs),
            ...bannerLayoutValues(node.attrs),
            ...bannerBackgroundValues(bannerBackground(node.attrs)),
        };
        writeContainer(state, node, `:::banner${directiveAttrs(attrs)}`);
    });

    builder.addNodeSerializerSpec(bannerTitleTokenName, () => (state, node, parent) => {
        const attrs = directiveAttrs(bannerTitleValues(node.attrs));
        const label = escapeLabel(singleLine(node.textContent || placeholderOf(node, parent)));
        state.write(`::banner-title[${label}]${attrs}`);
        state.closeBlock(node);
    });

    builder.addNodeSerializerSpec(bannerContentTokenName, () => (state, node, parent) => {
        writeContainer(
            state,
            node,
            ':::banner-content',
            isNodeEmpty(node) ? placeholderOf(node, parent) : '',
        );
    });

    builder.addNodeSerializerSpec(bannerActionsTokenName, () => (state, node) => {
        const buttons = node.children.filter((child) => !child.isText);
        if (!buttons.length) return;
        state.write(':::banner-actions');
        state.ensureNewLine();
        buttons.forEach((button, index) => {
            if (index) state.write(' ');
            state.render(button, node, index);
        });
        state.ensureNewLine();
        state.write(':::');
        state.closeBlock(node);
    });

    builder.addNodeSerializerSpec(bannerImageTokenName, () => (state, node) => {
        const {src = '', alt = '', title} = bannerImageValues(node.attrs);
        const label = escapeLabel(encodeDirectiveText(alt));
        const url = encodeDirectiveText(src);
        const destination = /[\s()'"<>\\]/.test(url) ? `<${url.replace(/[<>\\]/g, '\\$&')}>` : url;
        const tooltip = title ? ` "${escapeQuoted(title)}"` : '';
        state.write(`::banner-image[${label}](${destination}${tooltip})`);
        state.closeBlock(node);
    });
};

function placeholderOf(node: Node, parent: Node): string {
    return getPlaceholderContent(node, parent) ?? '';
}

function writeContainer(state: SerializerState, node: Node, opening: string, placeholder = '') {
    state.write(opening);
    state.ensureNewLine();
    state.closeBlock(node);
    if (placeholder) {
        state.text(placeholder);
        state.closeBlock(node);
    } else {
        state.renderContent(node);
    }
    state.write(':::');
    state.closeBlock(node);
}
