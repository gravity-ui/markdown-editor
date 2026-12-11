import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {headingType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

import {FoldingHeadingSpecs} from './FoldingHeadingSpecs/FoldingHeadingSpecs';
import {toggleHeadingFoldingAction} from './actions';
import {
    openHeadingAndCreateParagraphAfterIfCursorAtEndOfHeading,
    removeFoldingIfCursorAtStartOfHeading,
} from './commands';
import {foldingHeadingRule} from './input-rules';
import {foldingPlugin} from './plugins/FoldingPlugin/FoldingPlugin';

import '@diplodoc/folding-headings-extension/runtime/styles.css';

const action = 'toggleHeadingFolding';

export const FoldingHeading: ExtensionAuto = (builder) => {
    builder.use(FoldingHeadingSpecs);

    builder.addAction(action, () => toggleHeadingFoldingAction);
    builder.addInputRules(({schema}) => ({rules: [foldingHeadingRule(headingType(schema), 6)]}));
    builder.addKeymap(
        () => ({
            Enter: openHeadingAndCreateParagraphAfterIfCursorAtEndOfHeading,
            Backspace: removeFoldingIfCursorAtStartOfHeading,
        }),
        builder.Priority.High,
    );
    builder.addPlugin(foldingPlugin);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [action]: Action;
        }
    }
}
