import type {ReactNode} from 'react';

import {contentTransformer} from '@gravity-ui/page-constructor/server';
import {Provider} from '@gravity-ui/uikit';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it, vi} from 'vitest';

import {type TransformerOptions, YfmPageConstructorPreview} from './YfmPageConstructorPreview';

vi.mock('@gravity-ui/page-constructor', () => ({
    PageConstructorProvider: ({
        children,
        locale,
    }: {
        children: ReactNode;
        locale: {lang: string};
    }) => <div lang={locale.lang}>{children}</div>,
    PageConstructor: () => null,
}));
vi.mock('@gravity-ui/page-constructor/server', () => ({
    contentTransformer: vi.fn(() => ({blocks: []})),
}));

it.each([
    {options: false, expected: 'en'},
    {options: {}, expected: 'en'},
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
