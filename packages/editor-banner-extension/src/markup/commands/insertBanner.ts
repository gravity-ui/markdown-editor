import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {replaceOrInsertAfter} from '@gravity-ui/markdown-editor/markup/utils';
import {bannerDefaults} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../i18n';
import {bannerButtonStyles} from '../../wysiwyg/extensions/Banner/const';

export const insertBanner: StateCommand = ({state, dispatch}) => {
    const {view, color} = bannerButtonStyles[0];
    const banner = [
        `:::banner{height="${bannerDefaults.height}" width="${bannerDefaults.width}"}`,
        `::banner-title[${i18n('title-placeholder')}]`,
        `:::banner-content\n${i18n('content-placeholder')}\n:::`,
        `:::banner-actions\n:button[${i18n('button-placeholder')}]{view="${view}" color="${color}"}\n:::`,
        '::banner-image[]()',
        ':::',
    ].join('\n\n');
    dispatch(state.update(replaceOrInsertAfter(state, banner)));
    return true;
};
