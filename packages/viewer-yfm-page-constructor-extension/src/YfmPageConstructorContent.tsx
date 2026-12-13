import {useMemo} from 'react';

import {PageConstructor, PageConstructorProvider, Theme} from '@gravity-ui/page-constructor';
import {useLang, useThemeType} from '@gravity-ui/uikit';
// eslint-disable-next-line import/order -- Load integration styles after Page Constructor styles.
import '@diplodoc/page-constructor-extension/styles';

export function YfmPageConstructorContent({host, theme}: {host: HTMLElement; theme?: Theme}) {
    const themeType = useThemeType();
    const {lang, fallbackLang} = useLang();
    const locale =
        [lang, fallbackLang]
            .map((value) => value?.split('-')[0].toLowerCase())
            .find((value) => value === 'en' || value === 'ru') ?? 'en';
    const encodedContent = host.getAttribute('data-content-encoded');
    const effectiveTheme = theme ?? (themeType === 'dark' ? Theme.Dark : Theme.Light);

    return useMemo(() => {
        if (!encodedContent) return null;

        const content = JSON.parse(decodeURIComponent(encodedContent));

        return (
            <PageConstructorProvider
                ssrConfig={{isServer: false}}
                locale={{lang: locale}}
                projectSettings={{disableCompress: true}}
                theme={effectiveTheme}
            >
                <PageConstructor content={content} />
            </PageConstructorProvider>
        );
    }, [encodedContent, locale, effectiveTheme]);
}
