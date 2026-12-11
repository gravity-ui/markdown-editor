import {useEffect, useState} from 'react';

import type {MarkdownEditorInstance, MarkupString} from '@gravity-ui/markdown-editor';
import {useDebounce} from '@gravity-ui/markdown-editor/common/react-utils';

export function useMarkdownEditorValue(editor: MarkdownEditorInstance, delay = 500): MarkupString {
    const [value, setValue] = useState(() => editor.getValue());

    const fn = useDebounce(() => setValue(editor.getValue()), delay);

    useEffect(() => {
        editor.on('change', fn);
        return () => {
            editor.off('change', fn);
        };
    }, [editor, fn]);

    return value;
}
