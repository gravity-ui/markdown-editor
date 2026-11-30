import {replaceOrInsertAfter} from '@gravity-ui/markdown-editor/_/markup/commands/helpers.js';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {exampleMarker} from '@gravity-ui/markdown-plugin-example';

import {i18n} from '../../i18n/example/i18n';

export const insertExample: StateCommand = ({state, dispatch}) => {
    dispatch(
        state.update(replaceOrInsertAfter(state, [exampleMarker, i18n('body'), ':::'].join('\n'))),
    );
    return true;
};
