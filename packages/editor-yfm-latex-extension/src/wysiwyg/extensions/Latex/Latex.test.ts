// @vitest-environment jsdom
import {getConfig} from '@gravity-ui/markdown-editor/_/i18n/configure.js';
import {DefaultSpecsPreset} from '@gravity-ui/markdown-editor/_/wysiwyg/presets/default-specs.js';
import {configure} from '@gravity-ui/markdown-editor/i18n';
import {DOMParser, type Node} from '@gravity-ui/markdown-editor/pm/model';
import {builders} from '@gravity-ui/markdown-editor/pm/test-builder';
import {ExtensionsManager, WysiwygEditor} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    ReactRenderStorage,
    ReactRendererExtension,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {BaseNode, BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it, onTestFinished} from 'vitest';

import {LatexExtension} from './Latex';
import {LatexInlineNodeView} from './LatexNodeView/LatexInlineNodeView';
import {LatexSpecsExtension} from './LatexSpecs/LatexSpecs';
import {LatexNodeName} from './LatexSpecs/const';
import {isLatexMode, parseLatexFormulas} from './utils';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(LatexSpecsExtension),
}).buildDeps();

const {doc, p, latexBlock, latexInline} = builders<'doc' | 'p' | 'latexBlock' | 'latexInline'>(
    schema,
    {
        doc: {nodeType: BaseNode.Doc},
        p: {nodeType: BaseNode.Paragraph},
        text: {nodeType: BaseNode.Text},
        latexBlock: {nodeType: LatexNodeName.Block},
        latexInline: {nodeType: LatexNodeName.Inline},
    },
);

describe('LaTeX extension', () => {
    it('should render inline and block formulas with their node views', () => {
        const callbacks = window.latexJsonp;
        window.latexJsonp = [];
        onTestFinished(() => {
            window.latexJsonp = callbacks;
        });
        const editor = new WysiwygEditor({
            initialContent: '$x$\n\n$$y\n$$',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(LatexExtension, {loadRuntimeScript: () => {}})
                    .use(ReactRendererExtension, new ReactRenderStorage()),
        });
        onTestFinished(() => editor.destroy());

        expect(
            editor.dom.querySelector(
                '.g-md-latex-nodeview_type_inline .g-md-latex-nodeview__preview .yfm-latex',
            ),
        ).toBeInstanceOf(HTMLSpanElement);
        expect(
            editor.dom.querySelector(
                '.g-md-latex-nodeview_type_block .g-md-latex-nodeview__preview .yfm-latex',
            ),
        ).toBeInstanceOf(HTMLParagraphElement);
    });

    it.each(['g-md-latex', 'math'])(
        'should parse formula content with %s HTML classes',
        (prefix) => {
            const html = document.createElement('div');
            html.innerHTML = `<p><span class="${prefix}-inline__content">x</span></p><div class="${prefix}-block">y</div>`;
            expect(DOMParser.fromSchema(schema).parse(html).toJSON()).toEqual(
                doc(p(latexInline('x')), latexBlock('y')).toJSON(),
            );
        },
    );

    it('should parse inline LaTeX', () =>
        same(
            'Inline LaTeX: $\\sqrt{3x-1}+(1+x)^2$',
            doc(p('Inline LaTeX: ', latexInline('\\sqrt{3x-1}+(1+x)^2'))),
        ));

    it('should parse block LaTeX', () => {
        const formula = `
\\begin{array}{c}

\\nabla \\times \\vec{\\mathbf{B}} -\\, \\frac1c\\, \\frac{\\partial\\vec{\\mathbf{E}}}{\\partial t} &
= \\frac{4\\pi}{c}\\vec{\\mathbf{j}}    \\nabla \\cdot \\vec{\\mathbf{E}} & = 4 \\pi \\rho \\\\

\\nabla \\times \\vec{\\mathbf{E}}\\, +\\, \\frac1c\\, \\frac{\\partial\\vec{\\mathbf{B}}}{\\partial t} & = \\vec{\\mathbf{0}} \\\\

\\nabla \\cdot \\vec{\\mathbf{B}} & = 0

\\end{array}
`.trim();
        same(`$$${formula}$$\n\n`, doc(latexBlock(formula)));
    });

    it.each([
        {lang: 'en', previousLang: 'ru', label: '(error)'},
        {lang: 'ru', previousLang: 'en', label: '(ошибка)'},
    ] as const)(
        'should render a formula error in the current $lang language and preserve its source',
        async ({lang, previousLang, label}) => {
            const initialLang = getConfig().lang;
            const initialCallbacks = window.latexJsonp;
            onTestFinished(() => {
                window.latexJsonp = initialCallbacks;
                configure({lang: initialLang ?? 'en'});
                configure({lang: initialLang});
            });
            configure({lang: previousLang});
            window.latexJsonp = [];

            const content = String.raw`\unknowncommand{$t{missing-key}} <x>`;
            const error = new Error('KaTeX parse diagnostic');
            const node = schema.nodes[LatexNodeName.Inline].create(null, schema.text(content));
            const view = new LatexInlineNodeView(node, {
                reactRenderer: new ReactRenderStorage(),
                loadRuntimeScript: () => {},
            });
            onTestFinished(() => view.destroy());

            const rendering = window.latexJsonp[0]({run: () => Promise.reject(error)});
            configure({lang});
            await rendering;

            const errorElement = view.dom.querySelector<HTMLElement>('.g-md-latex-nodeview__error');
            expect(errorElement?.innerText).toBe(`${label} ${content}`);
            expect(errorElement?.title).toBe(String(error));
            expect(errorElement?.children).toHaveLength(0);
        },
    );

    it('should keep a whitespace-only inline formula after NBSP indentation', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) => builder.use(DefaultSpecsPreset, {}).use(LatexSpecsExtension),
        }).buildDeps();
        const input = deps.markupParser.parse('&#32;   \u00a0$\u00a0$');
        const result = deps.markupParser.parse(deps.serializer.serialize(input));

        expect(result.toJSON()).toEqual(input.toJSON());
        expect(deps.markupParser.parse(deps.serializer.serialize(result)).toJSON()).toEqual(
            input.toJSON(),
        );
    });
});

describe('latex-paste-plugin utilities', () => {
    describe('isLatexMode', () => {
        it('should return true for tex/latex modes', () => {
            expect(isLatexMode('tex')).toBe(true);
            expect(isLatexMode('latex')).toBe(true);
            expect(isLatexMode('bibtex')).toBe(true);
        });

        it('should return false for non-latex modes', () => {
            expect(isLatexMode('javascript')).toBe(false);
            expect(isLatexMode('python')).toBe(false);
            expect(isLatexMode(undefined)).toBe(false);
        });
    });

    describe('parseLatexFormulas', () => {
        it('should split formulas by double newlines', () => {
            const input = 'E = mc^2\n\ne^{i\\pi} + 1 = 0';
            const result = parseLatexFormulas(input);
            expect(result).toEqual(['E = mc^2', 'e^{i\\pi} + 1 = 0']);
        });

        it('should preserve comment lines starting with %', () => {
            const input = `% Einstein equation
E = mc^2

% Euler formula
e^{i\\pi} + 1 = 0`;
            const result = parseLatexFormulas(input);
            expect(result).toEqual([
                '% Einstein equation\nE = mc^2',
                '% Euler formula\ne^{i\\pi} + 1 = 0',
            ]);
        });

        it('should return comments as formulas', () => {
            const input = '% Comment 1\n% Comment 2';
            const result = parseLatexFormulas(input);
            expect(result).toEqual(['% Comment 1\n% Comment 2']);
        });
    });
});

function same(text: string, expected: Node) {
    expect(parser.parse(text).toJSON()).toEqual(expected.toJSON());
    expect(serializer.serialize(expected)).toBe(text);
}
