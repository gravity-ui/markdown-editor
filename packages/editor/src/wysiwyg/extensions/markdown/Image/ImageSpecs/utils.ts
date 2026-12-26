import type {SerializerNodeToken} from '#core';

import {ImageAttr} from './const';

export function imageToMarkdown(): SerializerNodeToken {
    return (state, node) => {
        const {attrs} = node;
        let result = '![';

        if (attrs[ImageAttr.Alt]) result += state.esc(attrs[ImageAttr.Alt]);

        result += '](';

        // FIXME: In a GFM table cell, a `|` in the title ends the cell. So does a raw `|` in a URL
        // created in the editor. Parsed URLs are percent-encoded.
        // See https://github.com/gravity-ui/markdown-editor/issues/1629.
        if (attrs[ImageAttr.Src]) result += attrs[ImageAttr.Src].replace(/[\\()<]/g, '\\$&');

        if (attrs[ImageAttr.Title]) {
            result += ` "${attrs[ImageAttr.Title].replace(/[\\"]/g, '\\$&')}"`;
        }

        result += ')';

        state.write(result);
    };
}
