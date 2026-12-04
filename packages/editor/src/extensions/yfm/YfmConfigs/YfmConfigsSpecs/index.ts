import attrsPlugin from 'markdown-it-attrs';

import type {ExtensionAuto} from '#core';
import {noop} from 'src/lodash';

type AttrsOptions = {
    /** @default '{' */
    leftDelimiter?: string;
    /** @default '}' */
    rightDelimiter?: string;
    /**
     * empty array = all attributes are allowed
     * @default []
     */
    allowedAttributes?: (string | RegExp)[];
};

const defaultAttrsOpts: AttrsOptions = {
    allowedAttributes: ['id'],
};

export type YfmConfigsSpecsOptions = {
    /** markdown-it-attrs options */
    attrs?: AttrsOptions;
    /** Disable markdown-it-attrs plugin */
    disableAttrs?: boolean;
};

export const YfmConfigsSpecs: ExtensionAuto<YfmConfigsSpecsOptions> = (builder, opts) => {
    const attrsOpts = {...defaultAttrsOpts, ...opts.attrs};

    // MAJOR: remove markdown-it-attrs
    if (!opts.disableAttrs) {
        builder.configureMd((md) => md.use(attrsPlugin, attrsOpts), {text: false});
    }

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
