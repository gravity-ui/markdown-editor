import type {Action, ExtensionBuilder} from '@gravity-ui/markdown-editor/core';
import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

import type {BannerUploadLimits} from '../../components/settings';
import {nodeUploadPlugin} from '../../plugins/NodeUploadPlugin';

import {WBannerImageNodeView} from './BannerImageNodeView';
import {WBannerNodeView} from './BannerNodeView';
import {BannerSpecs, bannerNodeName} from './BannerSpecs';
import {insertBanner} from './commands';
import {insertBannerAction} from './const';
import {bannerImageWindow} from './plugins/BannerImageWindowPlugin';
import {bannerLinePlugin} from './plugins/BannerLinePlugin';
import {bannerSelectionPlugin} from './plugins/BannerSelectionPlugin';
import {
    bannerArrowKeymap,
    bannerKeymap,
    bannerTitleTooltipPlugin,
    bannerTooltipPlugin,
} from './plugins/BannerTooltipPlugin';
import {bannerHtmlPastePlugin} from './plugins/bannerHtmlPastePlugin';
import {bannerInputPlugin} from './plugins/bannerInputPlugin';
import {bannerNormalizePlugin} from './plugins/bannerNormalizePlugin';
import {bannerTitlePastePlugin} from './plugins/bannerTitlePastePlugin';

import '@gravity-ui/markdown-plugin-banner/styles.css';

export type BannerOptions = BannerUploadLimits;

export const Banner = (builder: ExtensionBuilder, options: BannerOptions = {}) => {
    builder
        .use(BannerSpecs)
        .addNodeView(bannerNodeName, () => (node) => new WBannerNodeView(node))
        .addNodeView(
            bannerImageTokenName,
            ({markupParser}) =>
                (node, view, getPos, decorations) =>
                    new WBannerImageNodeView(node, view, getPos, decorations, {
                        ...options,
                        parser: markupParser,
                        fileUploadHandler: builder.context.get('fileUploadHandler'),
                    }),
        )
        .addPlugin((deps) =>
            bannerTooltipPlugin(deps, {
                ...options,
                fileUploadHandler: builder.context.get('fileUploadHandler'),
            }),
        )
        .addPlugin(bannerTitleTooltipPlugin)
        .addPlugin(bannerHtmlPastePlugin)
        .addPlugin(bannerNormalizePlugin)
        // Enter over the selected empty image opens its window before `bannerInputPlugin` ignores it.
        .addPlugin(bannerImageWindow.plugin, builder.Priority.Highest)
        .addPlugin(bannerInputPlugin, builder.Priority.Highest)
        .addPlugin(bannerTitlePastePlugin, builder.Priority.Highest)
        .addPlugin(nodeUploadPlugin)
        .addPlugin(bannerLinePlugin)
        .addPlugin(bannerSelectionPlugin)
        .addAction(insertBannerAction, () => ({isEnable: insertBanner, run: insertBanner}))
        // Blocks inside the banner handle Tab first.
        .addKeymap(bannerKeymap, builder.Priority.Low)
        .addKeymap(bannerArrowKeymap, builder.Priority.High);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [insertBannerAction]: Action;
        }
    }
}
