import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {bannerContentValues} from '@gravity-ui/markdown-plugin-banner';

import {directiveAttrs} from '../../../utils/directive';

import {bannerContentNodeName} from './const';

export const BannerContentSerializerSpecs: ExtensionAuto = (builder) => {
    builder.addNodeSerializerSpec(bannerContentNodeName, () => (state, node) => {
        state.write(`:::banner-content${directiveAttrs(bannerContentValues(node.attrs))}`);
        state.ensureNewLine();
        state.closeBlock(node);
        state.renderContent(node);
        state.write(':::');
        state.closeBlock(node);
    });
};
