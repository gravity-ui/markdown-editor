import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    BaseSchemaSpecs,
    BoldSpecs,
    LinkSpecs,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {BannerSpecs, ButtonSpecs} from '@gravity-ui/markdown-editor-banner-extension/wysiwyg/specs';
import {describe, expect, it} from 'vitest';

import {bannerCases} from './banner-cases';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BoldSpecs)
            .use(LinkSpecs)
            .use(BannerSpecs)
            .use(ButtonSpecs),
}).buildDeps();

describe('Banner', () => {
    it.each(bannerCases)('should normalize $name on the first save', ({source, saved}) => {
        expect(serializer.serialize(markupParser.parse(source))).toBe(saved);
        expect(serializer.serialize(markupParser.parse(saved))).toBe(saved);
    });
});
