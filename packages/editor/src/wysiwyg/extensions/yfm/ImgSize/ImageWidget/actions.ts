import type {ActionSpec, ExtensionDeps} from '../../../../core';
import {canInsertImage} from '../../../markdown/Image/commands';

import {type ImageWidgetDescriptorOpts, addWidget} from './widget';

export const addImageWidget: (
    deps: ExtensionDeps,
    opts: ImageWidgetDescriptorOpts,
) => ActionSpec = (deps, opts) => ({
    isEnable: canInsertImage,
    run(state, dispatch) {
        if (canInsertImage(state)) dispatch(addWidget(state.tr, deps, opts));
    },
});
