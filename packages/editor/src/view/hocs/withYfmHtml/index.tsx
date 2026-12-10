import {type ComponentType, type RefAttributes, forwardRef, useEffect} from 'react';

import type {HTMLRuntimeConfig} from '@diplodoc/html-extension';
import {useDiplodocEmbeddedContentController} from '@diplodoc/html-extension/react';
import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';

import type {PluginRuntime, TransformMeta} from '../withMermaid/types';

import {useYfmHtmlBlockRuntime} from './useYfmHtmlBlockRuntime';

export {DEFAULT_HTML_RUNTIME_CONFIG} from './useYfmHtmlBlockRuntime';

/**
 * @deprecated Will be removed in the next major version.
 * Use the `runtime` prop of `YfmHtmlBlock` from
 * `@gravity-ui/markdown-viewer-yfm-html-extension`.
 */
export type WithYfmHtmlBlockOptions = {
    runtime: PluginRuntime;
};

/**
 * @deprecated Will be removed in the next major version.
 * Use `YfmHtmlBlockProps` from `@gravity-ui/markdown-viewer-yfm-html-extension`.
 */
export type WithYfmHtmlBlockProps = {
    meta: TransformMeta;
    yfmHtmlBlockConfig?: IHTMLIFrameElementConfig;
    /** Works only with html-extension dep version 2.7.1 and higher  */
    htmlRuntimeConfig?: HTMLRuntimeConfig;
};

/**
 * @deprecated Will be removed in the next major version.
 * Render `YfmHtmlBlock` from `@gravity-ui/markdown-viewer-yfm-html-extension` inside
 * `MarkdownViewer`.
 */
export function withYfmHtmlBlock(opts: WithYfmHtmlBlockOptions) {
    return <T extends {html: string}>(
        Component: ComponentType<T & RefAttributes<HTMLDivElement>>,
    ) =>
        forwardRef<HTMLDivElement, T & WithYfmHtmlBlockProps>(function WithYfmHtml(props, ref) {
            const {meta, html, yfmHtmlBlockConfig, htmlRuntimeConfig} = props;

            useYfmHtmlBlockRuntime(meta, opts.runtime, htmlRuntimeConfig);

            const yfmHtmlBlock = useDiplodocEmbeddedContentController();

            useEffect(() => {
                if (yfmHtmlBlock) {
                    if (yfmHtmlBlockConfig) {
                        yfmHtmlBlock.setConfig(yfmHtmlBlockConfig);
                    }
                    yfmHtmlBlock.initialize();
                }
            }, [yfmHtmlBlock, html, yfmHtmlBlockConfig]);

            return <Component {...props} ref={ref} />;
        });
}
