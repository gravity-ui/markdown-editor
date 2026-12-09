import {afterEach, describe, expect, it, vi} from 'vitest';

import {configure, getConfig} from 'src/configure';
import {ExtensionsManager} from 'src/core';
import {ReactRenderStorage} from 'src/modules/react-renderer';

import {BaseSchemaSpecs} from '../../base/specs';

import {MathNode, MathSpecs} from './MathSpecs';
import {MathInlineNodeView} from './view-and-edit';

const {schema} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(MathSpecs),
}).buildDeps();

describe('Math node view errors', () => {
    const initialLang = getConfig().lang;
    const initialCallbacks = window.latexJsonp;
    const views = new Set<MathInlineNodeView>();

    afterEach(() => {
        for (const view of views) view.destroy();
        views.clear();
        window.latexJsonp = initialCallbacks;
        configure({lang: initialLang ?? 'en'});
        configure({lang: initialLang});
    });

    it.each([
        {lang: 'en', previousLang: 'ru', label: '(error)'},
        {lang: 'ru', previousLang: 'en', label: '(ошибка)'},
    ] as const)(
        'should render a formula error in the current $lang language and preserve its source',
        async ({lang, previousLang, label}) => {
            configure({lang: previousLang});
            window.latexJsonp = [];
            const content = String.raw`\unknowncommand{$t{missing-key}} <x>`;
            const error = new Error('KaTeX parse diagnostic');
            const view = new MathInlineNodeView(
                schema.nodes[MathNode.Inline].create(null, schema.text(content)),
                {
                    reactRenderer: new ReactRenderStorage(),
                    loadRuntimeScript: () => {},
                },
            );
            views.add(view);

            const rendering = window.latexJsonp[0]({run: vi.fn().mockRejectedValue(error)});
            configure({lang});
            await rendering;

            const errorElement = view.dom.querySelector<HTMLElement>('.math-error');
            expect(errorElement?.innerText).toBe(`${label} ${content}`);
            expect(errorElement?.title).toBe(String(error));
            expect(errorElement?.children).toHaveLength(0);
        },
    );
});
