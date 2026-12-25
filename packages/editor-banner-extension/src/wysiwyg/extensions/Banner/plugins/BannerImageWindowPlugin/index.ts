import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

import {nodeWindow} from '../../../../plugins/NodeWindowPlugin';

/** The upload window of an empty image. */
export const bannerImageWindow = nodeWindow(
    'banner-image-window',
    (node) => node.type.name === bannerImageTokenName && !node.attrs.src,
);
