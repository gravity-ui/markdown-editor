import {useMemo} from 'react';

import {loadPageContent} from '@diplodoc/page-constructor-extension/plugin/csr';
import {cn} from '@gravity-ui/markdown-editor/common/utils';
import {
    PageConstructor as PageConstructorContent,
    PageConstructorProvider,
    type PageContent,
    type Theme,
} from '@gravity-ui/page-constructor';
import type {ContentTransformerProps} from '@gravity-ui/page-constructor/server';
import {contentTransformer} from '@gravity-ui/page-constructor/server';
import {Flex, Text, useLang, useThemeType} from '@gravity-ui/uikit';
import {ErrorBoundary} from 'react-error-boundary';

const b = cn('yfm-page-constructor');

export type TransformerOptions = false | ContentTransformerProps['options'];

export const YfmPageConstructorPreview: React.FC<{
    text: string;
    transformerOptions: TransformerOptions;
}> = ({text = '', transformerOptions}) => {
    const theme = useThemeType();
    const {lang, fallbackLang} = useLang();
    const locale =
        [transformerOptions === false ? undefined : transformerOptions.lang, lang, fallbackLang]
            .map((value) => value?.split('-')[0].toLowerCase())
            .find((value) => value === 'en' || value === 'ru') ?? 'en';
    const loadResult = useMemo(() => loadPageContent(text), [text]);

    const pageContent = useMemo<PageContent | undefined>(() => {
        if (!loadResult.success) {
            return undefined;
        }
        if (transformerOptions === false) {
            return loadResult.content;
        }
        return {
            ...loadResult.content,
            ...contentTransformer({
                content: loadResult.content,
                options: {...transformerOptions, lang: locale},
            }),
        };
    }, [loadResult, transformerOptions, locale]);

    const preview = useMemo(
        () => (
            <PageConstructorProvider
                ssrConfig={{isServer: false}}
                projectSettings={{disableCompress: true}}
                locale={{lang: locale}}
                theme={theme as Theme}
            >
                <PageConstructorContent content={pageContent} />
            </PageConstructorProvider>
        ),
        [locale, theme, pageContent],
    );

    if (!loadResult.success) {
        return (
            <div className={b('error')}>
                <div>{String(loadResult.error)}</div>
            </div>
        );
    }

    return (
        <div className={b('preview')}>
            <ErrorBoundary
                fallbackRender={({error}) => (
                    <Flex justifyContent="center" alignItems="center" width="100%" height="100%">
                        <Text variant="body-1" color="danger">
                            {String(error?.message ?? error)}
                        </Text>
                    </Flex>
                )}
            >
                {preview}
            </ErrorBoundary>
        </div>
    );
};
