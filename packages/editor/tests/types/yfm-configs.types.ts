import type {ExtensionBuilder} from '../../src/wysiwyg/core';
import {YfmConfigsSpecs, type YfmConfigsSpecsOptions} from '../../src/wysiwyg/extensions/specs';
import type {YfmPresetOptions} from '../../src/wysiwyg/presets/yfm';
import {YfmSpecsPreset} from '../../src/wysiwyg/presets/yfm-specs';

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

export function shouldRejectRemovedYfmConfigOptions(builder: ExtensionBuilder) {
    // @ts-expect-error The specs no longer support disableAttrs.
    builder.use(YfmConfigsSpecs, {disableAttrs: true});
    // @ts-expect-error The preset no longer supports attrs.
    builder.use(YfmSpecsPreset, {yfmConfigs: {attrs: {allowedAttributes: ['class']}}});
}
