import type {ReactNode} from 'react';

import type {EditorState as MarkupState} from '@gravity-ui/markdown-editor/cm/state';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorState as WysiwygState} from '@gravity-ui/markdown-editor/pm/state';

export interface GptRenderItem {
    rerender(): void;
    remove(): void;
}
export interface GptRenderer {
    createItem(id: string, render: () => ReactNode): GptRenderItem;
}
export interface WysiwygGptHost {
    getRenderer(state: WysiwygState): GptRenderer;
    parser: {parse(markup: string): Node};
    serializer: {serialize(document: Node): string};
}
export interface MarkupGptHost {
    getRenderer(state: MarkupState): GptRenderer;
}
