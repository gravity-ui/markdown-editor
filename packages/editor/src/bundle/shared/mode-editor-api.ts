import type {CommonEditor} from 'src/common';
import type {Receiver} from 'src/utils/event-emitter';

import type {MarkdownEditorInstance} from '../editor-public-types';
import type {MarkdownMarkupEditorInstance} from '../markup/public/types';
import type {MarkdownWysiwygEditorInstance} from '../wysiwyg/public/types';

import type {EditorEventMap} from './events';
import type {ModeCore} from './types';

type ModeOwner = Pick<
    MarkdownEditorInstance,
    'logger' | 'toolbarVisible' | 'tabFocusMode' | 'setTabFocusMode'
>;

/** @internal */
export function createWysiwygEditorApi(
    owner: ModeOwner,
    core: ModeCore<CommonEditor>,
    events: Receiver<EditorEventMap>,
): MarkdownWysiwygEditorInstance {
    return {
        ...createDocumentMethods(core),
        get logger() {
            return owner.logger;
        },
        get toolbarVisible() {
            return owner.toolbarVisible;
        },
        get tabFocusMode() {
            return owner.tabFocusMode;
        },
        setTabFocusMode: owner.setTabFocusMode.bind(owner),
        on: events.on.bind(events),
        off: events.off.bind(events),
    };
}

/** @internal */
export function createMarkupEditorApi(
    owner: ModeOwner &
        Pick<MarkdownMarkupEditorInstance, 'previewVisible' | 'changePreviewVisible'>,
    core: ModeCore<CommonEditor>,
    events: Receiver<EditorEventMap>,
): MarkdownMarkupEditorInstance {
    return {
        ...createDocumentMethods(core),
        get logger() {
            return owner.logger;
        },
        get toolbarVisible() {
            return owner.toolbarVisible;
        },
        get tabFocusMode() {
            return owner.tabFocusMode;
        },
        get previewVisible() {
            return owner.previewVisible;
        },
        changePreviewVisible: (visible) => owner.changePreviewVisible(visible),
        setTabFocusMode: owner.setTabFocusMode.bind(owner),
        on: events.on.bind(events),
        off: events.off.bind(events),
    };
}

function createDocumentMethods(
    core: ModeCore<CommonEditor>,
): Pick<MarkdownEditorInstance, keyof CommonEditor> {
    return {
        focus: () => core.getEditor().focus(),
        hasFocus: () => core.getEditor().hasFocus(),
        getValue: () => core.getEditor().getValue(),
        isEmpty: () => core.getEditor().isEmpty(),
        clear: () => core.getEditor().clear(),
        replace: (value) => core.getEditor().replace(value),
        prepend: (value) => core.getEditor().prepend(value),
        append: (value) => core.getEditor().append(value),
        insert: (value) => core.getEditor().insert(value),
        moveCursor: (position) => {
            if (typeof position === 'object') core.moveCursorToLine(position.line);
            else core.getEditor().moveCursor(position);
        },
    };
}
