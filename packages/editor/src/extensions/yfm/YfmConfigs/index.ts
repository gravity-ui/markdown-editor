import '@diplodoc/transform/runtime/base';
import '@diplodoc/transform/runtime/yfm-only';
import '@diplodoc/transform/dist/css/base.css';
import '@diplodoc/transform/dist/css/_yfm-only.css';
import {Plugin} from 'prosemirror-state';

import type {ExtensionAuto} from '#core';
import {type YfmMods, b} from 'src/view/components/YfmHtml/YfmStaticView';

import {YfmConfigsSpecs} from './YfmConfigsSpecs';

import './yfm.scss';

export type YfmConfigsOptions = {
    mods?: YfmMods;
    mix?: string;
};

export const YfmConfigs: ExtensionAuto<YfmConfigsOptions> = (builder, opts) => {
    builder.use(YfmConfigsSpecs, {});

    const {mix} = opts;
    const mods = {...opts.mods};
    // by default mods['no-list-reset']===true
    if (mods['no-list-reset'] !== false) mods['no-list-reset'] = true;

    builder.addPlugin(
        () =>
            new Plugin({
                props: {
                    attributes: {
                        class: `${b(mods, mix)} yfm-editor`,
                    },
                },
            }),
    );
};
