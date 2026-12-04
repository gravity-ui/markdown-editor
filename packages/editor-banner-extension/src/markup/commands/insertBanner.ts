import {MarkupHelpers} from '@gravity-ui/markdown-editor';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state.js';
import {bannerDefaults} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../i18n';
import {newBannerButton} from '../../wysiwyg/extensions/Banner/const';

export const insertBanner: StateCommand = ({state, dispatch}) => {
    const {view, color} = newBannerButton;
    const tr = MarkupHelpers.replaceOrInsertAfter(
        state,
        [
            `:::banner{height="${bannerDefaults.height}" width="${bannerDefaults.width}"}`,
            `::banner-title[${i18n('title-placeholder')}]`,
            `:::banner-content\n\n${i18n('content-placeholder')}\n\n:::`,
            `:button[${i18n('button-placeholder')}]{view="${view}" color="${color}"}`,
            ':::',
        ].join('\n\n'),
    );
    dispatch(state.update(tr));
    return true;
};
