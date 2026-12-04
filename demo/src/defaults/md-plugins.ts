import {transform as yfmCut} from '@diplodoc/cut-extension';
import {transform as yfmFile} from '@diplodoc/file-extension';
import {transform as foldingHeadings} from '@diplodoc/folding-headings-extension';
import {transform as yfmHtmlBlock} from '@diplodoc/html-extension';
import {transform as latex} from '@diplodoc/latex-extension';
import {transform as mermaid} from '@diplodoc/mermaid-extension';
import {transform as yfmPageConstructor} from '@diplodoc/page-constructor-extension/plugin/csr';
import {transform as yfmTabs} from '@diplodoc/tabs-extension';
import anchors from '@diplodoc/transform/plugins/anchors';
import checkbox from '@diplodoc/transform/plugins/checkbox';
import code from '@diplodoc/transform/plugins/code';
import deflist from '@diplodoc/transform/plugins/deflist';
import imsize from '@diplodoc/transform/plugins/imsize';
import meta from '@diplodoc/transform/plugins/meta';
import monospace from '@diplodoc/transform/plugins/monospace';
import notes from '@diplodoc/transform/plugins/notes';
import sup from '@diplodoc/transform/plugins/sup';
import yfmTable from '@diplodoc/transform/plugins/table';
import type {YfmTablePluginOptions} from '@diplodoc/transform/plugins/table/types';
import video from '@diplodoc/transform/plugins/video';
import type {MarkdownItPluginCb} from '@diplodoc/transform/types';
import {type RenderPreviewParams, colorClassName} from '@gravity-ui/markdown-editor';
import {emojiDefs} from '@gravity-ui/markdown-editor/_/bundle/emoji.js';
import color from '@gravity-ui/markdown-editor/markdown-it/color';
import {bare as emoji} from '@gravity-ui/markdown-editor/markdown-it/emoji';
import ins from '@gravity-ui/markdown-editor/markdown-it/ins';
import mark from '@gravity-ui/markdown-editor/markdown-it/mark';
import sub from '@gravity-ui/markdown-editor/markdown-it/sub';
import {bannerPlugin, buttonPlugin} from '@gravity-ui/markdown-plugin-banner';

export const LATEX_RUNTIME = 'extension:latex';
export const MERMAID_RUNTIME = 'extension:mermaid';
export const YFM_HTML_BLOCK_RUNTIME = 'extension:yfm-html-block';
export const PAGE_CONSTRUCTOR_RUNTIME = 'extension:page-constructor';

export type GetPluginsOptions = {
    directiveSyntax?: RenderPreviewParams['directiveSyntax'];
} & Pick<
    YfmTablePluginOptions,
    'table_ignoreSplittersInBlockMath' | 'table_ignoreSplittersInInlineMath'
>;

export function getPlugins({
    directiveSyntax,
    ...options
}: GetPluginsOptions = {}): MarkdownItPluginCb[] {
    const defaultPlugins: MarkdownItPluginCb[] = [
        (md, opts) => anchors(md, {...opts, transformLink: (url) => url}),
        code,
        yfmCut({
            bundle: false,
            directiveSyntax: directiveSyntax?.mdPluginValueFor('yfmCut'),
        }),
        deflist,
        yfmFile({
            bundle: false,
            directiveSyntax: directiveSyntax?.mdPluginValueFor('yfmFile'),
        }),
        (md) => md.use(imsize, {enableInlineStyling: true}),
        meta,
        monospace,
        (md, opts) => notes(md, {...opts, notesAutotitle: true}),
        sup,
        yfmTabs({
            bundle: false,
            features: {
                enabledVariants: {
                    regular: true,
                    radio: true,
                    dropdown: false,
                    accordion: false,
                },
            },
        }),
        (md) => video(md),
        (md, opts) =>
            yfmTable(md, {
                ...opts,
                table_ignoreSplittersInBlockCode: true,
                table_ignoreSplittersInInlineCode: true,
                table_ignoreSplittersInBlockMath: options.table_ignoreSplittersInBlockMath,
                table_ignoreSplittersInInlineMath: options.table_ignoreSplittersInInlineMath,
            }),
    ];
    const extendedPlugins: MarkdownItPluginCb[] = [
        ...defaultPlugins,
        bannerPlugin,
        buttonPlugin,
        (md) => md.use(emoji, {defs: emojiDefs}),
        (md) => checkbox(md),
        (md) => md.use(color, {escape: true, defaultClassName: colorClassName}),
        ins,
        (md) =>
            md.use(latex({bundle: false, validate: false, runtime: LATEX_RUNTIME}), {output: ''}),
        mark,
        (md) => md.use(mermaid({bundle: false, runtime: MERMAID_RUNTIME}), {output: ''}),
        yfmPageConstructor({bundle: false, runtime: PAGE_CONSTRUCTOR_RUNTIME}),
        sub,
        yfmHtmlBlock({
            bundle: false,
            sandbox: 'allow-same-origin',
            runtimeJsPath: YFM_HTML_BLOCK_RUNTIME,
            head: `
                        <base target="_blank" />
                        <style>
                            html, body {
                                margin: 0;
                                padding: 0;
                            }
                        </style>
                    `,
        }),
        foldingHeadings({bundle: false}),
    ];

    return extendedPlugins;
}
