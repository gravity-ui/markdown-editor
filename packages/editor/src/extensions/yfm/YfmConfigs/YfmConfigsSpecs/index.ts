import type {ExtensionAuto} from '#core';
import {noop} from 'src/lodash';

export type YfmConfigsSpecsOptions = Record<string, never>;

export const YfmConfigsSpecs: ExtensionAuto<YfmConfigsSpecsOptions> = (builder) => {
    // ignore yfm lint token
    builder
        .addNodeSpec('__yfm_lint', () => ({}))
        .addMarkdownTokenParserSpec('__yfm_lint', () => ({
            name: '__yfm_lint',
            type: 'node',
            ignore: true,
        }))
        .addNodeSerializerSpec('__yfm_lint', () => noop);
};
