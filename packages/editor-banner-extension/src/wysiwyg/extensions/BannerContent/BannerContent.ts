import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {chainCommands} from '@gravity-ui/markdown-editor/pm/commands';

import {selectionInsidePlugin} from '../../plugins/SelectionInsidePlugin';

import {bannerContentNodeType} from './BannerContentSpecs';
import {
    clearBannerContent,
    keepEmptyBannerContentText,
    stopAtBannerContentEnd,
    stopAtBannerContentStart,
} from './commands';
import {bannerContentTooltip} from './plugins/BannerContentTooltipPlugin';

export const BannerContent: ExtensionAuto = (builder) => {
    const tooltip = bannerContentTooltip();
    builder
        .addPlugin(tooltip.plugin)
        .addPlugin(() => selectionInsidePlugin(bannerContentNodeType))
        .addKeymap(
            () => ({
                Enter: keepEmptyBannerContentText,
                Backspace: chainCommands(clearBannerContent, stopAtBannerContentStart),
                Delete: chainCommands(clearBannerContent, stopAtBannerContentEnd),
            }),
            builder.Priority.High,
        )
        .addKeymap(
            () => ({Tab: tooltip.focus(), 'Shift-Tab': tooltip.focus(true)}),
            builder.Priority.VeryHigh,
        );
};
