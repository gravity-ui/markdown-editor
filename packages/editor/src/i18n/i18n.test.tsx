import {LangProvider, configure, getConfig} from '@gravity-ui/uikit';
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it, onTestFinished} from 'vitest';

import {registerKeyset} from './i18n';

describe('editor keysets', () => {
    it('should use UIKit translations in extensions and respect the provider language', () => {
        const initialConfig = getConfig();
        onTestFinished(() => configure(initialConfig));
        const labels = registerKeyset('test-extension', {
            en: {label: 'English'},
            ru: {label: 'Русский'},
        });
        addLanguageKeysets('de', {'g-md-test-extension': {label: 'Deutsch'}});
        configure({lang: 'de'});

        function Label() {
            const {t} = labels.useTranslation();
            return <span>{t('label')}</span>;
        }

        const markup = renderToStaticMarkup(
            <>
                <LangProvider lang="en">
                    <Label />
                </LangProvider>
                <LangProvider lang="ru">
                    <Label />
                </LangProvider>
            </>,
        );
        expect(markup).toContain('<span>English</span>');
        expect(markup).toContain('<span>Русский</span>');
        expect(labels('label')).toBe('Deutsch');
    });
});
