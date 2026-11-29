import {bannerContent} from '@gravity-ui/markdown-plugin-banner';

import {blockToolbarPopup, blockTooltip} from '../../../../components/BlockToolbar';
import {bannerAlignPlacement} from '../../../../utils/placement';
import {bannerContentNodeType} from '../../BannerContentSpecs';

import {BannerContentToolbar} from './BannerContentToolbar';

export const bannerContentTooltip = () =>
    blockTooltip({
        idPrefix: 'banner-content-tooltip',
        nodeType: bannerContentNodeType,
        placement: bannerAlignPlacement,
        popupClassName: blockToolbarPopup(true),
        // The mark buttons follow the selection and the stored marks.
        watch: (state) => state,
        content: (view, {node, pos}, {actions}) => (
            <BannerContentToolbar
                view={view}
                actions={actions}
                pos={pos}
                {...bannerContent(node.attrs)}
            />
        ),
    });
