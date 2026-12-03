import type {ReactNode} from 'react';

import {useEditorHandle} from '../../../src/hooks/useEditorHandle';
import type {PlaygroundEditor} from '../../../src/utils/editor';

export function TabFocusModeLayout({
    editor,
    children,
}: {
    editor: PlaygroundEditor;
    children: ReactNode;
}) {
    useEditorHandle(editor);

    return (
        <div style={{width: 850}}>
            <button>Before editor</button>
            {children}
            <button>After editor</button>
        </div>
    );
}
