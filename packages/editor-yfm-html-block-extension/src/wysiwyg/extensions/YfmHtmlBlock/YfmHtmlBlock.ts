import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';
import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {WYfmHtmlBlockNodeView} from './YfmHtmlBlockNodeView/YfmHtmlBlockNodeView';
import {
    YfmHtmlBlockSpecs,
    type YfmHtmlBlockSpecsOptions,
} from './YfmHtmlBlockSpecs/YfmHtmlBlockSpecs';
import {yfmHtmlBlockNodeName} from './YfmHtmlBlockSpecs/const';
import {addYfmHtmlBlock} from './actions';

export interface YfmHtmlBlockOptions extends YfmHtmlBlockSpecsOptions {
    /** Provides styles and classes for the preview iframe. No custom configuration by default. */
    useConfig?: () => IHTMLIFrameElementConfig | undefined;
    /** Controls automatic saving. Defaults to saving after 500 ms. */
    autoSave?: {
        /** Save changes automatically when enabled. Defaults to true when autoSave is omitted. */
        enabled: boolean;
        /** Time in milliseconds after the last edit before saving. Defaults to 500. */
        delay?: number;
    };
}

export const YfmHtmlBlockAction = 'createYfmHtmlBlock';

export const YfmHtmlBlock: ExtensionAuto<YfmHtmlBlockOptions> = (builder, options) => {
    const {useConfig: _, ...specOptions} = options;
    builder
        .use(YfmHtmlBlockSpecs, specOptions)
        .addNodeView(
            yfmHtmlBlockNodeName,
            () => (node, view, getPos) => new WYfmHtmlBlockNodeView({node, view, getPos, options}),
        )
        .addAction(YfmHtmlBlockAction, () => addYfmHtmlBlock);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [YfmHtmlBlockAction]: Action;
        }
    }
}
