import {type ComponentType, type RefAttributes, forwardRef, useEffect} from 'react';

import {useLatex} from '@diplodoc/latex-extension/react';

import type {PluginRuntime, TransformMeta} from './types';
import {useLatexRuntime} from './useLatexRuntime';

/**
 * @deprecated Will be removed in the next major version.
 * Use the `runtime` prop of `YfmLatex` from
 * `@gravity-ui/markdown-viewer-yfm-latex-extension`.
 */
export type WithLatexOptions = {
    runtime: PluginRuntime;
};

/**
 * @deprecated Will be removed in the next major version.
 * Use `YfmLatexProps` from `@gravity-ui/markdown-viewer-yfm-latex-extension`.
 */
export type WithLatexProps = {
    meta: TransformMeta;
};

/**
 * @deprecated Will be removed in the next major version.
 * Render `YfmLatex` from `@gravity-ui/markdown-viewer-yfm-latex-extension` inside
 * `MarkdownViewer`.
 */
export function withLatex(opts: WithLatexOptions) {
    return <T extends {html: string}>(
        Component: ComponentType<T & RefAttributes<HTMLDivElement>>,
    ) =>
        forwardRef<HTMLDivElement, T & WithLatexProps>(function WithLatex(props, ref) {
            const {meta, html} = props;

            const renderLatex = useLatex();

            useLatexRuntime(meta, opts.runtime);

            useEffect(() => {
                renderLatex({throwOnError: false});
            }, [html, renderLatex]);

            return <Component {...props} ref={ref} />;
        });
}
