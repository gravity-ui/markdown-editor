export type {TransformMeta} from '../../types';

// TODO: import runtime type from @diplodoc/latex-extension
/**
 * @deprecated Will be removed in the next major version.
 * Use `YfmLatexRuntime` from `@gravity-ui/markdown-viewer-yfm-latex-extension`.
 */
export type PluginRuntime =
    | string
    | {
          script: string;
          style: string;
      };
