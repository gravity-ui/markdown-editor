import {afterEach, describe, expect, it} from 'vitest';

import {configure, getConfig} from 'src/configure';

import {localizeErrorMessage} from './localize-error-message';

describe('localizeErrorMessage', () => {
    const initialLang = getConfig().lang;

    afterEach(() => {
        configure({lang: initialLang ?? 'en'});
        configure({lang: initialLang});
    });

    it.each([
        {lang: 'en', hint: 'Unable to parse your markup. Please check for errors.'},
        {lang: 'ru', hint: 'Не удалось разобрать разметку. Проверьте её на ошибки.'},
    ] as const)(
        'should use the selected $lang language and preserve the original error details',
        ({lang, hint}) => {
            const details = 'Tokenizer failed: $t{missing-key}\n  Original details.';
            const message = `Unable to parse your markup. Please check for errors. ${details}`;

            configure({lang});

            expect(localizeErrorMessage(message)).toBe(`${hint} ${details}`);
        },
    );

    it('should leave unrelated technical errors unchanged', () => {
        configure({lang: 'ru'});
        const message = 'No token spec for token: $t{missing-key}';

        expect(localizeErrorMessage(message)).toBe(message);
    });
});
