import type {PluginRuntime, TransformMeta} from './types';

/**
 * @internal
 * @deprecated Will be removed in the next major version.
 * Let `YfmMermaid` from `@gravity-ui/markdown-viewer-yfm-mermaid-extension` load the
 * runtime.
 */
export function useMermaidRuntime(meta: TransformMeta, runtime: PluginRuntime) {
    const script = runtime;

    if (meta?.script?.includes(script)) {
        import(/* webpackChunkName: "mermaid-runtime" */ '@diplodoc/mermaid-extension/runtime');
    }
}
