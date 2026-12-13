// @vitest-environment jsdom

import type {ReactNode} from 'react';

import {PageConstructor} from '@gravity-ui/page-constructor';
import {contentTransformer} from '@gravity-ui/page-constructor/server';
import {Provider, ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {expect, it, onTestFinished, vi} from 'vitest';

import {type TransformerOptions, YfmPageConstructorPreview} from './YfmPageConstructorPreview';

vi.mock('@gravity-ui/page-constructor', () => ({
    PageConstructorProvider: ({
        children,
        locale,
    }: {
        children: ReactNode;
        locale: {lang: string};
    }) => <div lang={locale.lang}>{children}</div>,
    PageConstructor: vi.fn(() => <iframe title="form" />),
}));
vi.mock('@gravity-ui/page-constructor/server', () => ({
    contentTransformer: vi.fn(() => ({blocks: []})),
}));

it.each([
    {options: false, expected: 'en'},
    {options: {lang: 'ru'}, expected: 'ru'},
] satisfies {options: TransformerOptions; expected: string}[])(
    'should pass $expected to Page Constructor with transformer options $options',
    ({options, expected}) => {
        vi.mocked(contentTransformer).mockClear();
        const html = renderToStaticMarkup(
            <Provider lang="en">
                <YfmPageConstructorPreview text="blocks: []" transformerOptions={options} />
            </Provider>,
        );
        expect(html).toContain(`lang="${expected}"`);
        if (options === false) expect(contentTransformer).not.toHaveBeenCalled();
        else
            expect(contentTransformer).toHaveBeenCalledWith(
                expect.objectContaining({options: {lang: expected}}),
            );
    },
);

it('should keep the embedded form when the preview language stays the same', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const {lang} = getConfig();
    const container = document.createElement('div');
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        configure({lang});
        vi.unstubAllGlobals();
    });
    vi.mocked(PageConstructor).mockClear();
    act(() =>
        root.render(
            <ThemeProvider>
                <YfmPageConstructorPreview text="blocks: []" transformerOptions={false} />
            </ThemeProvider>,
        ),
    );
    expect(container.querySelector('iframe')).not.toBeNull();
    act(() => configure({lang}));
    expect(PageConstructor).toHaveBeenCalledTimes(1);
});
