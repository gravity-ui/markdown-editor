import type {ExtensionAuto} from '#core';

import type {DirectiveRegistry} from './DirectiveRegistry';
import {DynamicDirectivesNodeView} from './DynamicDirectivesNodeView/DynamicDirectivesNodeView';
import {DynamicDirectivesSpecs} from './DynamicDirectivesSpecs/DynamicDirectivesSpecs';
import {directiveNodeName} from './DynamicDirectivesSpecs/const';

export const DynamicDirectives: ExtensionAuto<DirectiveRegistry> = (builder, registry) => {
    builder
        .use(DynamicDirectivesSpecs)
        .addNodeView(
            directiveNodeName,
            () => (node, view, getPos) =>
                new DynamicDirectivesNodeView(node, view, getPos, registry),
        );
};
