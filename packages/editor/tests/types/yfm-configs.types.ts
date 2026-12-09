import type {ExtensionBuilder} from '../../src/core';
import {YfmConfigsSpecs, type YfmConfigsSpecsOptions} from '../../src/extensions/specs';
import type {YfmPresetOptions} from '../../src/presets/yfm';
import {YfmSpecsPreset} from '../../src/presets/yfm-specs';

export function shouldAcceptEmptyYfmConfigOptions(builder: ExtensionBuilder) {
    const options: YfmConfigsSpecsOptions = {};
    builder.use(YfmConfigsSpecs, options);
    builder.use(YfmSpecsPreset, {yfmConfigs: options});
}

export function shouldAcceptSharedYfmPresetOptions(
    builder: ExtensionBuilder,
    options: YfmPresetOptions,
) {
    builder.use(YfmSpecsPreset, options);
}
