import {join} from 'node:path';

import {REPO_ROOT} from '../repo-root.mjs';

/**
 * Packages with extension pages.
 * `discovery` lists extension directories: `categories` reads every directory of a category,
 * `extensions` names each directory and its export.
 * `entries` are the package exports that re-export extensions; the first matching entry is used.
 */
export const EDITOR_PACKAGE = {
    name: '@gravity-ui/markdown-editor',
    dir: 'packages/editor',
    title: 'the editor',
    tsconfig: 'tsconfig.json',
    discovery: {
        categories: ['additional', 'base', 'behavior', 'markdown', 'yfm'],
        categoriesDir: 'wysiwyg/extensions',
        exclude: [
            'BaseInputRules',
            'BaseKeymap',
            'BaseStyles',
            'BehaviorPreset',
            'ReactRendererExtension',
            'SharedState',
            'TabFocusMode',
        ],
    },
    entries: [
        {subpath: '/wysiwyg/extensions/specs', file: 'wysiwyg/extensions/specs.ts'},
        {subpath: '/wysiwyg/extensions', file: 'wysiwyg/extensions/index.ts'},
    ],
    deepSubpath: '/_/',
    toolbarFiles: ['common/toolbars/view/items.tsx', 'wysiwyg/toolbars/items.tsx'],
    directiveFile: 'common/utils/directive.ts',
};

const GPT_PACKAGE = {
    name: '@gravity-ui/markdown-editor-gpt-extension',
    dir: 'packages/editor-gpt-extension',
    title: 'the GPT extension',
    discovery: {
        extensions: [{dir: 'wysiwyg/extensions/GPT', name: 'GPT'}],
    },
    entries: [{subpath: '/wysiwyg', file: 'wysiwyg/index.ts'}],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

export const PAGE_CONSTRUCTOR_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-page-constructor-extension',
    dir: 'packages/editor-yfm-page-constructor-extension',
    title: 'the page constructor extension',
    discovery: {
        extensions: [
            {dir: 'extension', name: 'YfmPageConstructorExtension'},
            {dir: 'extension/YfmPageConstructorSpecs', name: 'YfmPageConstructorSpecsExtension'},
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['extension/toolbar.ts'],
};

export const MERMAID_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-mermaid-extension',
    dir: 'packages/editor-yfm-mermaid-extension',
    title: 'the Mermaid extension',
    discovery: {
        extensions: [
            {dir: 'wysiwyg/extensions/Mermaid', name: 'Mermaid'},
            {dir: 'wysiwyg/extensions/Mermaid/MermaidSpecs', name: 'MermaidSpecs'},
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

export const QUOTE_LINK_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-quote-link-extension',
    dir: 'packages/editor-yfm-quote-link-extension',
    title: 'the quote link extension',
    discovery: {
        extensions: [
            {dir: 'wysiwyg/extensions/QuoteLink', name: 'QuoteLink'},
            {dir: 'wysiwyg/extensions/QuoteLink/QuoteLinkSpecs', name: 'QuoteLinkSpecs'},
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

export const FOLDING_HEADING_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-folding-heading-extension',
    dir: 'packages/editor-yfm-folding-heading-extension',
    title: 'the folding heading extension',
    discovery: {
        extensions: [
            {dir: 'wysiwyg/extensions/FoldingHeading', name: 'FoldingHeading'},
            {
                dir: 'wysiwyg/extensions/FoldingHeading/FoldingHeadingSpecs',
                name: 'FoldingHeadingSpecs',
            },
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

export const LATEX_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-latex-extension',
    dir: 'packages/editor-yfm-latex-extension',
    title: 'the LaTeX extension',
    discovery: {
        extensions: [
            {dir: 'wysiwyg/extensions/Latex', name: 'LatexExtension'},
            {dir: 'wysiwyg/extensions/Latex/LatexSpecs', name: 'LatexSpecsExtension'},
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

export const HTML_BLOCK_PACKAGE = {
    name: '@gravity-ui/markdown-editor-yfm-html-block-extension',
    dir: 'packages/editor-yfm-html-block-extension',
    title: 'the HTML block extension',
    discovery: {
        extensions: [
            {dir: 'wysiwyg/extensions/YfmHtmlBlock', name: 'YfmHtmlBlock'},
            {dir: 'wysiwyg/extensions/YfmHtmlBlock/YfmHtmlBlockSpecs', name: 'YfmHtmlBlockSpecs'},
        ],
    },
    entries: [
        {subpath: '', file: 'index.ts'},
        {subpath: '/wysiwyg', file: 'wysiwyg/index.ts'},
        {subpath: '/wysiwyg/specs', file: 'wysiwyg/specs.ts'},
    ],
    toolbarFiles: ['toolbar/view/items.ts', 'toolbar/wysiwyg/items.ts'],
};

/** Places package directories under a root directory. */
export function packagesAt(root, packages) {
    return packages.map((descriptor) => ({...descriptor, dir: join(root, descriptor.dir)}));
}

/** Packages of the repository. */
export const REPO_PACKAGES = packagesAt(REPO_ROOT, [
    EDITOR_PACKAGE,
    GPT_PACKAGE,
    PAGE_CONSTRUCTOR_PACKAGE,
    MERMAID_PACKAGE,
    QUOTE_LINK_PACKAGE,
    FOLDING_HEADING_PACKAGE,
    LATEX_PACKAGE,
    HTML_BLOCK_PACKAGE,
]);

/** Returns the `src` directory of a package. */
export function sourceDir(descriptor) {
    return join(descriptor.dir, 'src');
}

/** Finds the package that contains a file. */
export function packageOf(packages, fileName) {
    return packages.find((descriptor) => fileName.startsWith(sourceDir(descriptor) + '/')) ?? null;
}
