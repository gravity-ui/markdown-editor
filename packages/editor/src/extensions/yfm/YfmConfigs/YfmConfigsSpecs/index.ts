import type {ExtensionAuto} from '#core';

export type YfmConfigsSpecsOptions = {
    [key: string]: unknown;
    attrs?: never;
    disableAttrs?: never;
};

export const YfmConfigsSpecs: ExtensionAuto<YfmConfigsSpecsOptions> = (builder) => {
    // ignore yfm lint token
    builder.addMarkdownTokenParserSpec('__yfm_lint', () => ({
        name: '__yfm_lint',
        type: 'node',
        ignore: true,
    }));
};
