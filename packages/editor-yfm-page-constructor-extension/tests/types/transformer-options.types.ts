import {
    type ContentTransformerProps,
    contentTransformer,
} from '@gravity-ui/page-constructor/server';

import type {YfmPageConstructorTransformerOptions} from '../../src';

export function shouldAcceptTransformerOptions(options: YfmPageConstructorTransformerOptions) {
    if (options === false) return;
    const config: ContentTransformerProps['options'] = options;
    contentTransformer({content: {}, options: config});
}
