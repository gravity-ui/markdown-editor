import type {ResolvedPos} from '@gravity-ui/markdown-editor/pm/model';
import {linkType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

export function allowsQuoteLinkAtCursor($cursor: ResolvedPos): boolean {
    const type = $cursor.parent.type;
    return (
        !type.spec.code &&
        (type.spec.complex !== 'leaf' || type.allowsMarkType(linkType(type.schema)))
    );
}
