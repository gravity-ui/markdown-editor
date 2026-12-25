import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {ExampleNodeView} from './ExampleNodeView/ExampleNodeView';
import {ExampleSpecs} from './ExampleSpecs/ExampleSpecs';
import {exampleNodeName} from './ExampleSpecs/const';
import {insertExample} from './commands/insertExample';
import {insertExampleAction} from './const';
import {exampleKeymap} from './keymap';
import {exampleSelectionPlugin} from './plugins/ExampleSelectionPlugin/ExampleSelectionPlugin';
import type {ExampleOptions} from './types';

export const Example: ExtensionAuto<ExampleOptions> = (builder, options) => {
    const key = options?.insertKey;
    if (key) builder.addKeymap(() => exampleKeymap(key));
    builder
        .use(ExampleSpecs)
        .addPlugin(exampleSelectionPlugin)
        .addNodeView(
            exampleNodeName,
            () => (node, view, _getPos, decorations) =>
                new ExampleNodeView(node, view, decorations),
        )
        .addAction(insertExampleAction, () => ({
            isEnable: insertExample,
            run: insertExample,
        }));
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [insertExampleAction]: Action;
        }
    }
}
