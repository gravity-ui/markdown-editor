import type {PluginOptions} from '@diplodoc/html-extension';

export type {TransformMeta} from '../../types';

/**
 * @deprecated Will be removed in the next major version.
 * Use `YfmHtmlBlockRuntime` from `@gravity-ui/markdown-viewer-yfm-html-extension`.
 */
export type PluginRuntime = PluginOptions['runtimeJsPath'];
