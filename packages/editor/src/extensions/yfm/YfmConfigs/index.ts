import {cn} from '@bem-react/classname';
import '@diplodoc/transform/runtime/base';
import '@diplodoc/transform/runtime/yfm-only';
import {Plugin} from 'prosemirror-state';

import type {ExtensionAuto} from '#core';

import {YfmConfigsSpecs} from './YfmConfigsSpecs';

/* eslint-disable import/order -- Load the Transform base, then YFM styles, then editor overrides. */
import '@diplodoc/transform/dist/css/base.css';
import '@diplodoc/transform/dist/css/_yfm-only.css';
import './yfm.scss';
/* eslint-enable import/order */

const cnYfm = cn('yfm');

export type YfmConfigsOptions = {
    mods?: {
        'links-visited'?: boolean;
        'no-list-reset'?: boolean;
        'no-stripe-table'?: boolean;
        [key: string]: string | number | boolean | undefined;
    };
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
                        class: `${cnYfm(mods, mix)} yfm-editor`,
                    },
                },
            }),
    );
};
