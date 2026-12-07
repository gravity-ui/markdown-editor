import {transform as yfmCut} from '@diplodoc/cut-extension';
import {transform as yfmFile} from '@diplodoc/file-extension';
import {transform as foldingHeadings} from '@diplodoc/folding-headings-extension';
import {transform as yfmHtmlBlock} from '@diplodoc/html-extension';
import {transform as latex} from '@diplodoc/latex-extension';
import {transform as mermaid} from '@diplodoc/mermaid-extension';
import {createNotesPlugin} from '@diplodoc/notes-extension/plugin';
import {transform as yfmPageConstructor} from '@diplodoc/page-constructor-extension/plugin/csr';
import {transform as yfmTabs} from '@diplodoc/tabs-extension';
import type {ConfiguredPlugin} from '@diplodoc/transform/browser';
import anchors from '@diplodoc/transform/plugins/anchors';
import checkbox from '@diplodoc/transform/plugins/checkbox';
import code from '@diplodoc/transform/plugins/code';
import deflist from '@diplodoc/transform/plugins/deflist';
import imsize from '@diplodoc/transform/plugins/imsize';
import meta from '@diplodoc/transform/plugins/meta';
import monospace from '@diplodoc/transform/plugins/monospace';
import sup from '@diplodoc/transform/plugins/sup';
import yfmTable from '@diplodoc/transform/plugins/table';
import type {YfmTablePluginOptions} from '@diplodoc/transform/plugins/table/types';
import video from '@diplodoc/transform/plugins/video';
import {type RenderPreviewParams, colorClassName} from '@gravity-ui/markdown-editor';
import {emojiDefs} from '@gravity-ui/markdown-editor/_/bundle/emoji.js';
import color from '@gravity-ui/markdown-editor/markdown-it/color';
import {bare as emoji} from '@gravity-ui/markdown-editor/markdown-it/emoji';
import ins from '@gravity-ui/markdown-editor/markdown-it/ins';
import mark from '@gravity-ui/markdown-editor/markdown-it/mark';
import sub from '@gravity-ui/markdown-editor/markdown-it/sub';
import {bannerPlugin, buttonPlugin} from '@gravity-ui/markdown-plugin-banner';

import {lineNumbersPlugin} from '../utils/line-numbers';

export const LATEX_RUNTIME = 'extension:latex';
export const MERMAID_RUNTIME = 'extension:mermaid';
export const YFM_HTML_BLOCK_RUNTIME = 'extension:yfm-html-block';
export const PAGE_CONSTRUCTOR_RUNTIME = 'extension:page-constructor';

export type GetPluginsOptions = {
    directiveSyntax?: RenderPreviewParams['directiveSyntax'];
    fuzzyLink?: boolean;
} & Pick<
    YfmTablePluginOptions,
    'table_ignoreSplittersInBlockMath' | 'table_ignoreSplittersInInlineMath'
>;

const notes = createNotesPlugin();

export function getPlugins(
    {directiveSyntax, fuzzyLink, ...options}: GetPluginsOptions = {},
    extraPlugins: readonly ConfiguredPlugin[] = [],
): ConfiguredPlugin[] {
    const plugins: ConfiguredPlugin[] = [
        {
            id: 'yfm-anchors',
            plugin: (md, opts) => anchors(md, {...opts, transformLink: (url) => url}),
        },
        {id: 'yfm-code', plugin: code},
        {
            id: 'yfm-cut',
            plugin: yfmCut({
                bundle: false,
                directiveSyntax: directiveSyntax?.mdPluginValueFor('yfmCut'),
            }),
        },
        {id: 'yfm-deflist', plugin: deflist},
        {
            id: 'yfm-file',
            plugin: yfmFile({
                bundle: false,
                directiveSyntax: directiveSyntax?.mdPluginValueFor('yfmFile'),
            }),
        },
        {id: 'yfm-imsize', plugin: (md) => md.use(imsize, {enableInlineStyling: true})},
        {id: 'yfm-meta', plugin: meta},
        {id: 'yfm-monospace', plugin: monospace},
        {id: 'yfm-notes', plugin: (md, opts) => notes(md, {...opts, notesAutotitle: true})},
        {id: 'yfm-sup', plugin: sup},
        {
            id: 'yfm-tabs',
            plugin: yfmTabs({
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
        },
        {id: 'yfm-video', plugin: (md) => video(md)},
        {
            id: 'yfm-table',
            plugin: (md, opts) =>
                yfmTable(md, {
                    ...opts,
                    table_ignoreSplittersInBlockCode: true,
                    table_ignoreSplittersInInlineCode: true,
                    table_ignoreSplittersInBlockMath: options.table_ignoreSplittersInBlockMath,
                    table_ignoreSplittersInInlineMath: options.table_ignoreSplittersInInlineMath,
                }),
        },
        {id: 'banner', plugin: bannerPlugin},
        {id: 'button', plugin: buttonPlugin},
        {id: 'emoji', plugin: (md) => md.use(emoji, {defs: emojiDefs})},
        {id: 'checkbox', plugin: (md) => checkbox(md)},
        {
            id: 'color',
            plugin: (md) => md.use(color, {escape: true, defaultClassName: colorClassName}),
        },
        {id: 'ins', plugin: ins},
        {
            id: 'latex',
            plugin: (md) =>
                md.use(latex({bundle: false, validate: false, runtime: LATEX_RUNTIME}), {
                    output: '',
                }),
        },
        {id: 'mark', plugin: mark},
        {
            id: 'mermaid',
            plugin: (md) =>
                md.use(mermaid({bundle: false, runtime: MERMAID_RUNTIME}), {output: ''}),
        },
        {
            id: 'page-constructor',
            plugin: yfmPageConstructor({bundle: false, runtime: PAGE_CONSTRUCTOR_RUNTIME}),
        },
        {id: 'sub', plugin: sub},
        {
            id: 'html',
            plugin: yfmHtmlBlock({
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
        },
        {id: 'folding-headings', plugin: foldingHeadings({bundle: false})},
        ...extraPlugins,
        {id: 'line-numbers', plugin: lineNumbersPlugin},
    ];

    if (fuzzyLink === false) {
        plugins.push({id: 'fuzzy-link', plugin: (md) => md.linkify.set({fuzzyLink: false})});
    }

    return plugins;
}
