import {chainCommands} from 'prosemirror-commands';

import {ActionName} from 'src/common/toolbars/action-names';

import type {Action, ExtensionAuto} from '../../../core';
import {nodeInputRule} from '../../../utils/inputrules';
import {withLogAction} from '../../../utils/keymap';

import {YfmNoteSpecs, type YfmNoteSpecsOptions} from './YfmNoteSpecs';
import {createYfmNote, toYfmNote} from './actions/toYfmNote';
import {backToNoteTitle, exitFromNoteTitle, liftEmptyBlockFromNote, removeNote} from './commands';
import {yfmNoteTooltipPlugin} from './plugins/YfmNoteTooltipPlugin';
import {noteType} from './utils';

import '@diplodoc/notes-extension/runtime/styles.css';
import './index.scss'; // eslint-disable-line import/order

const noteAction = 'toYfmNote';

export {YfmNoteNode, noteType, noteTitleType} from './YfmNoteSpecs';

export type YfmNoteOptions = YfmNoteSpecsOptions & {
    yfmNoteKey?: string | null;
};

export const YfmNote: ExtensionAuto<YfmNoteOptions> = (builder, opts) => {
    builder.use(YfmNoteSpecs, opts);

    builder
        .addKeymap(() => ({
            Enter: chainCommands(exitFromNoteTitle, liftEmptyBlockFromNote),
            Backspace: chainCommands(backToNoteTitle, removeNote),
        }))
        .addAction(noteAction, () => toYfmNote)
        .addInputRules(({schema}) => ({
            rules: [nodeInputRule(/(?:^)({% note)\s$/, noteType(schema).createAndFill(), 1)],
        }));

    if (opts?.yfmNoteKey) {
        const {yfmNoteKey} = opts;
        builder.addKeymap(() => ({[yfmNoteKey]: withLogAction(ActionName.yfmNote, createYfmNote)}));
    }
    builder.addPlugin(yfmNoteTooltipPlugin);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [noteAction]: Action;
        }
    }
}
