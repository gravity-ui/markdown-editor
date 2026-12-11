import {linkType} from '@gravity-ui/markdown-editor/_/extensions/markdown/Link/LinkSpecs/const.js';
import type {ResolvedPos} from '@gravity-ui/markdown-editor/pm/model.js';

export function allowsQuoteLinkAtCursor($cursor: ResolvedPos): boolean {
    const type = $cursor.parent.type;
    return (
        !type.spec.code &&
        (type.spec.complex !== 'leaf' || type.allowsMarkType(linkType(type.schema)))
    );
}
