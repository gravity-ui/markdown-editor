import type {RenderPreviewParams} from '../../types';
import type {MarkupPreviewHost} from '../editor-host';

/** @internal */
export function MarkupPreviewContent({
    editor,
    mode,
}: {
    editor: MarkupPreviewHost;
    mode: RenderPreviewParams['mode'];
}) {
    return (
        editor.renderPreview?.({
            getValue: editor.getValue,
            mode,
            md: editor.mdOptions,
            directiveSyntax: editor.directiveSyntax,
        }) ?? null
    );
}
