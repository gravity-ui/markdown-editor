import type {ExtensionBuilder} from '../../src/core';
import {YfmConfigsSpecs, type YfmConfigsSpecsOptions} from '../../src/extensions/specs';
import {YfmSpecsPreset} from '../../src/presets/yfm-specs';

export function shouldAcceptEmptyYfmConfigOptions(builder: ExtensionBuilder) {
    const options: YfmConfigsSpecsOptions = {};
    builder.use(YfmConfigsSpecs, options);
    builder.use(YfmSpecsPreset, {yfmConfigs: options});

    // @ts-expect-error Generic Markdown attributes are no longer supported.
    builder.use(YfmConfigsSpecs, {disableAttrs: true});
}
