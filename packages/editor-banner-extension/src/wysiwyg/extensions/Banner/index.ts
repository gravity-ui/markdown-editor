import type {Action, ExtensionBuilder} from '@gravity-ui/markdown-editor/core';
import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

import type {BannerUploadLimits} from '../../components/settings';
import {nodeUploadPlugin} from '../../plugins/NodeUploadPlugin';

import {WBannerImageNodeView} from './BannerImageNodeView';
import {WBannerNodeView} from './BannerNodeView';
import {BannerSpecs, bannerNodeName} from './BannerSpecs';
import {insertBanner} from './commands';
import {insertBannerAction} from './const';
import {
    bannerKeymap,
    bannerTitleTooltipPlugin,
    bannerTooltipPlugin,
} from './plugins/BannerTooltipPlugin';
import {bannerInputPlugin} from './plugins/bannerInputPlugin';
import {bannerNormalizePlugin} from './plugins/bannerNormalizePlugin';
import {bannerPastePlugin} from './plugins/bannerPastePlugin';
import {bannerSplitGuardPlugin} from './plugins/bannerSplitGuardPlugin';

import '@gravity-ui/markdown-plugin-banner/styles.css';

export type BannerOptions = BannerUploadLimits;

export const Banner = (builder: ExtensionBuilder, options: BannerOptions = {}) => {
    builder
        .use(BannerSpecs)
        .addNodeView(bannerNodeName, () => (node) => new WBannerNodeView(node))
        .addNodeView(
            bannerImageTokenName,
            ({markupParser}) =>
                (node, view, getPos) =>
                    new WBannerImageNodeView(node, view, getPos, {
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
        .addPlugin(bannerSplitGuardPlugin)
        .addPlugin(bannerNormalizePlugin)
        .addPlugin(bannerInputPlugin, builder.Priority.Highest)
        .addPlugin(bannerPastePlugin, builder.Priority.Highest)
        .addPlugin(nodeUploadPlugin)
        .addAction(insertBannerAction, () => ({isEnable: insertBanner, run: insertBanner}))
        // Blocks inside the banner handle Tab first.
        .addKeymap(bannerKeymap, builder.Priority.Low);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [insertBannerAction]: Action;
        }
    }
}
