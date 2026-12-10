// @vitest-environment jsdom
import {
    BaseNode,
    BaseSchemaSpecs,
    ExtensionsManager,
    type Parser,
    type Serializer,
} from '@gravity-ui/markdown-editor';
import {configure, getConfig} from '@gravity-ui/markdown-editor/_/configure.js';
import {DefaultSpecsPreset} from '@gravity-ui/markdown-editor/_/presets/default-specs.js';
import {ReactRenderStorage} from '@gravity-ui/markdown-editor/extensions';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {builders} from '@gravity-ui/markdown-editor/pm/test-builder';
import {describe, expect, it, onTestFinished} from 'vitest';

import {MathNode, MathSpecs} from './MathSpecs';
import {isLatexMode, parseLatexFormulas} from './utils';
import {MathInlineNodeView} from './view-and-edit';

function createMarkupChecker({parser, serializer}: {parser: Parser; serializer: Serializer}) {
    return {
        same(text: string, doc: Node) {
            expect(parser.parse(text).toJSON()).toEqual(doc.toJSON());
            expect(serializer.serialize(doc)).toBe(text);
        },
    };
}

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(MathSpecs),
}).buildDeps();

const {doc, p, mathB, mathI} = builders<'doc' | 'p' | 'mathB' | 'mathI'>(schema, {
    doc: {nodeType: BaseNode.Doc},
    p: {nodeType: BaseNode.Paragraph},
    text: {nodeType: BaseNode.Text},
    mathB: {nodeType: MathNode.Block},
    mathI: {nodeType: MathNode.Inline},
});

const {same} = createMarkupChecker({parser, serializer});

describe('Math extension', () => {
    it('should parse inline math', () =>
        same(
            'Inline math: $\\sqrt{3x-1}+(1+x)^2$',
            doc(p('Inline math: ', mathI('\\sqrt{3x-1}+(1+x)^2'))),
        ));

    it('should parse block math', () => {
        const formula = `
\\begin{array}{c}

\\nabla \\times \\vec{\\mathbf{B}} -\\, \\frac1c\\, \\frac{\\partial\\vec{\\mathbf{E}}}{\\partial t} &
= \\frac{4\\pi}{c}\\vec{\\mathbf{j}}    \\nabla \\cdot \\vec{\\mathbf{E}} & = 4 \\pi \\rho \\\\

\\nabla \\times \\vec{\\mathbf{E}}\\, +\\, \\frac1c\\, \\frac{\\partial\\vec{\\mathbf{B}}}{\\partial t} & = \\vec{\\mathbf{0}} \\\\

\\nabla \\cdot \\vec{\\mathbf{B}} & = 0

\\end{array}
`.trim();
        same(`$$${formula}$$\n\n`, doc(mathB(formula)));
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
            const node = schema.nodes[MathNode.Inline].create(null, schema.text(content));
            const view = new MathInlineNodeView(node, {
                reactRenderer: new ReactRenderStorage(),
                loadRuntimeScript: () => {},
            });
            onTestFinished(() => view.destroy());

            const rendering = window.latexJsonp[0]({run: () => Promise.reject(error)});
            configure({lang});
            await rendering;

            const errorElement = view.dom.querySelector<HTMLElement>('.math-error');
            expect(errorElement?.innerText).toBe(`${label} ${content}`);
            expect(errorElement?.title).toBe(String(error));
            expect(errorElement?.children).toHaveLength(0);
        },
    );

    it('should keep a whitespace-only inline formula after NBSP indentation', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) => builder.use(DefaultSpecsPreset, {}).use(MathSpecs),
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
