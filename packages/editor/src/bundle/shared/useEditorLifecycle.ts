import {useLayoutEffect} from 'react';

import type {ToolbarActionData} from 'src/bundle/events';
import type {EditorHost} from 'src/bundle/shared/editor-host';
import {globalLogger} from 'src/logger';

/** @internal */
export function useEditorLifecycle(owner: EditorHost) {
    useLayoutEffect(() => {
        const onToolbarAction = ({editorMode, id}: ToolbarActionData) => {
            globalLogger.action({mode: editorMode, source: 'toolbar', action: id});
            owner.logger.action({mode: editorMode, source: 'toolbar', action: id});
        };
        owner.on('toolbar-action', onToolbarAction);
        return () => {
            owner.off('toolbar-action', onToolbarAction);
            // TODO: Preserve the document during Suspense and StrictMode effect replay.
            owner.destroy();
        };
    }, [owner]);
}
