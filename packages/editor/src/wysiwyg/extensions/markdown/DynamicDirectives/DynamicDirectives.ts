import type {ExtensionAuto} from '#core';

import type {DirectiveRegistry} from './DirectiveRegistry';
import {DynamicDirectivesNodeView} from './DynamicDirectivesNodeView/DynamicDirectivesNodeView';
import {DynamicDirectivesSpecs} from './DynamicDirectivesSpecs/DynamicDirectivesSpecs';
import {directiveNodes} from './DynamicDirectivesSpecs/const';

export const DynamicDirectives: ExtensionAuto<DirectiveRegistry> = (builder, registry) => {
    builder.use(DynamicDirectivesSpecs);
    for (const name of Object.values(directiveNodes)) {
        builder.addNodeView(
            name,
            () => (node, view, getPos) =>
                new DynamicDirectivesNodeView(node, view, getPos, registry),
        );
    }
};
