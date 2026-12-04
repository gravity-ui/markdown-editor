import {useMemo, useState} from 'react';

import '@diplodoc/folding-headings-extension/runtime';
import transform from '@diplodoc/transform/browser/minimal';
import {sanitize} from '@diplodoc/transform/sanitize';
import type {MarkdownItPluginCb} from '@diplodoc/transform/types';
import {GalleryProvider} from '@gravity-ui/components';
import type {MarkupString} from '@gravity-ui/markdown-editor';
import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';
import {
    FilesGallery,
    type FilesGallerySource,
    HeadingEditButtons,
    YfmCodeBlockActions,
} from '@gravity-ui/markdown-viewer/extensions';
import {
    YfmHtmlBlock,
    type YfmHtmlRuntimeConfig,
} from '@gravity-ui/markdown-viewer-yfm-html-extension';
import {YfmLatex} from '@gravity-ui/markdown-viewer-yfm-latex-extension';
import {YfmMermaid} from '@gravity-ui/markdown-viewer-yfm-mermaid-extension';
import {YfmPageConstructor} from '@gravity-ui/markdown-viewer-yfm-page-constructor-extension';
import {useDebounce} from 'react-use';

import {
    type GetPluginsOptions,
    LATEX_RUNTIME,
    MERMAID_RUNTIME,
    PAGE_CONSTRUCTOR_RUNTIME,
    YFM_HTML_BLOCK_RUNTIME,
    getPlugins,
} from '../defaults/md-plugins';
import '../defaults/preview-assets';
import {configurePreviewPlugins, previewHighlighter} from '../defaults/preview-options';
import useYfmHtmlBlockStyles from '../hooks/useYfmHtmlBlockStyles';
import {lineNumbersPlugin} from '../utils/line-numbers';

import '@diplodoc/folding-headings-extension/runtime/styles.css';
import '@gravity-ui/markdown-plugin-banner/styles.css';

export type SplitModePreviewProps = {
    pluginsOptions?: GetPluginsOptions;
    /** Appended to the default plugin set */
    extraPlugins?: MarkdownItPluginCb[];
    getValue: () => MarkupString;
    allowHTML?: boolean;
    breaks?: boolean;
    linkify?: boolean;
    linkifyTlds?: string | string[];
    htmlRuntimeConfig?: YfmHtmlRuntimeConfig;
    disableMarkdownItAttrs?: boolean;
    onHeadingEdit?: (line: number, source: MarkupString) => void;
};

export const SplitModePreview: React.FC<SplitModePreviewProps> = (props) => {
    const {
        pluginsOptions,
        extraPlugins,
        getValue,
        allowHTML,
        breaks,
        linkify,
        linkifyTlds,
        htmlRuntimeConfig,
        disableMarkdownItAttrs,
        onHeadingEdit,
    } = props;
    const {
        directiveSyntax,
        table_ignoreSplittersInBlockMath: ignoreSplittersInBlockMath,
        table_ignoreSplittersInInlineMath: ignoreSplittersInInlineMath,
    } = pluginsOptions ?? {};

    // Use option fields because callers build the options object on each render.
    const mdPlugins = useMemo(
        () =>
            configurePreviewPlugins([
                ...getPlugins({
                    directiveSyntax,
                    table_ignoreSplittersInBlockMath: ignoreSplittersInBlockMath,
                    table_ignoreSplittersInInlineMath: ignoreSplittersInInlineMath,
                }),
                ...(extraPlugins ?? []),
                lineNumbersPlugin,
            ]),
        [directiveSyntax, ignoreSplittersInBlockMath, ignoreSplittersInInlineMath, extraPlugins],
    );
    const [result, setResult] = useState<{
        html: string;
        failed?: boolean;
        meta?: {script?: string[]; style?: string[]};
        source: MarkupString;
    }>({html: '', source: ''});

    useDebounce(
        () => {
            const source = getValue();
            try {
                const {result: document} = transform(source, {
                    allowHTML,
                    breaks,
                    linkify,
                    linkifyTlds,
                    enableMarkdownAttrs: !disableMarkdownItAttrs,
                    highlighter: previewHighlighter,
                    pluginConfiguration: {plugins: mdPlugins},
                });
                const html = sanitize(document.html, undefined, {
                    cssWhiteList: document.additionalOptionsCssWhiteList,
                });
                setResult({html, meta: document.meta, source});
            } catch (error) {
                console.error(error);
                setResult({html: '', source, failed: true});
            }
        },
        200,
        [props],
    );

    const yfmHtmlBlockConfig = useYfmHtmlBlockStyles();

    if (result.failed) {
        return (
            <pre
                data-qa="demo-md-preview"
                className={cnYFM({'no-list-reset': true}, 'demo-preview')}
            >
                {result.source}
            </pre>
        );
    }

    return (
        <GalleryProvider>
            <MarkdownViewer
                qa="demo-md-preview"
                html={result.html}
                className={cnYFM({'no-list-reset': true}, 'demo-preview')}
            >
                {onHeadingEdit && (
                    <HeadingEditButtons
                        onClick={(_event, {line}) => {
                            if (result.source === getValue()) onHeadingEdit(line, result.source);
                        }}
                    />
                )}
                <YfmCodeBlockActions />
                <FilesGallery getCopyUrl={getGalleryUrl} getDownloadUrl={getGalleryUrl} />
                <YfmLatex meta={result.meta} runtime={LATEX_RUNTIME} />
                <YfmPageConstructor meta={result.meta} runtime={PAGE_CONSTRUCTOR_RUNTIME} />
                <YfmMermaid meta={result.meta} runtime={MERMAID_RUNTIME} />
                <YfmHtmlBlock
                    meta={result.meta}
                    runtime={YFM_HTML_BLOCK_RUNTIME}
                    config={yfmHtmlBlockConfig}
                    runtimeConfig={htmlRuntimeConfig}
                />
            </MarkdownViewer>
        </GalleryProvider>
    );
};

function getGalleryUrl({url}: FilesGallerySource) {
    return url;
}
