import yfmPlugin from '@diplodoc/transform/plugins/monospace';

import type {ExtensionAuto} from '#core';
import {markTypeFactory} from 'src/wysiwyg/utils/schema';

export const monospaceMarkName = 'monospace';
export const monospaceType = markTypeFactory(monospaceMarkName);

export const MonospaceSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd((md) => md.use(yfmPlugin))
        .addMarkSpec(monospaceMarkName, () => ({
            parseDOM: [{tag: 'samp'}],
            toDOM() {
                return ['samp'];
            },
        }))
        .addMarkdownTokenParserSpec('monospace', () => ({
            name: monospaceMarkName,
            type: 'mark',
        }))
        .addMarkSerializerSpec(monospaceMarkName, () => ({
            open: '##',
            close: '##',
            mixable: true,
            expelEnclosingWhitespace: true,
        }));
};
