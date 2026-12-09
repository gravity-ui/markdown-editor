import {afterEach, describe, expect, it} from 'vitest';

import {configure, getConfig} from 'src/configure';
import {i18n} from 'src/i18n/i18n';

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

    it('should recognize parser errors after overriding the English translation', () => {
        const initialKeyset = i18n.getLanguageData('en')?.errors;
        const hint = 'Check the Markdown input.';
        const details = 'Tokenizer failed: $t{missing-key}';
        const message = `Unable to parse your markup. Please check for errors. ${details}`;

        configure({lang: 'en'});
        i18n.registerKeyset('en', 'errors', {...initialKeyset, 'parse-markup': hint});

        try {
            expect(localizeErrorMessage(message)).toBe(`${hint} ${details}`);
        } finally {
            i18n.registerKeyset('en', 'errors', initialKeyset);
        }
    });
});
